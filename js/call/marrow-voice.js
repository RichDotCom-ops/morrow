// Marrow's spoken voice. Natural female voice: Kokoro TTS ("af_heart", American English, a bit faster than normal),
// running in the browser. The model is only fetched the first time Marrow needs to speak and the browser caches it.
// While it loads (or if it fails, or the device is too slow) Marrow uses the best female English voice the browser has.
// No effects, no reverb: the audio goes straight to the speakers.
const KOKORO_URL='https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';
const MODEL='onnx-community/Kokoro-82M-v1.0-ONNX';
const VOICE='af_heart',SPEED=1.08;
// q8 on wasm is the smallest download (about 90 MB). WebGPU would need the 326 MB fp32 model, so it is off by default.
const DTYPE='q8',USE_WEBGPU=false;

let tts=null,loading=null,failed=false,tooSlow=false,loadStart=0;
let ctx=null,gain=null,token=0,sources=[],speaking=false;

function getCtx(){
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  if(!ctx){try{ctx=new C();gain=ctx.createGain();gain.gain.value=1;gain.connect(ctx.destination)}catch{ctx=null;return null}}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  return ctx;
}
async function loadKokoro(onProgress){
  if(tts)return tts;
  if(failed)throw new Error('failed');
  if(loading)return loading;
  loadStart=performance.now();
  loading=(async()=>{
    const mod=await import(KOKORO_URL);
    let device='wasm';
    if(USE_WEBGPU&&navigator.gpu){try{if(await navigator.gpu.requestAdapter())device='webgpu'}catch{}}
    tts=await mod.KokoroTTS.from_pretrained(MODEL,{dtype:DTYPE,device,progress_callback:p=>{try{onProgress&&onProgress(p)}catch{}}});
    return tts;
  })().catch(e=>{failed=true;loading=null;throw e});
  return loading;
}

// ---- fallback: the best female English voice the browser offers
function scoreVoice(v){
  const n=v.name||'',l=(v.lang||'').replace('_','-');
  if(!/^en(-|$)/i.test(l))return -999;
  let s=0;
  if(/natural|neural/i.test(n))s+=50;
  if(/\b(aria|jenny|samantha|ava|allison|zoe|serena|karen|susan|zira|libby|sonia|michelle|emma|jessa)\b/i.test(n))s+=40;
  if(/google us english|google uk english female/i.test(n))s+=35;
  if(/female|woman/i.test(n))s+=30;
  if(/en-US/i.test(l))s+=10;
  if(/\b(male|david|mark|guy|daniel|alex|fred|ralph|tom|george|james|rishi|ryan|eric|christopher|roger|steffan|brian|junior|albert)\b/i.test(n)&&!/female/i.test(n))s-=70;
  if(/espeak|zarvox|trinoids|bad news|good news|bells|boing|bubbles|cellos|deranged|hysterical|organ|superstar|whisper|wobble|compact/i.test(n))s-=90;
  return s;
}
export function pickFallbackVoice(){
  try{
    const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];
    let best=null,bs=-1e9;
    vs.forEach(v=>{const s=scoreVoice(v);if(s>bs){bs=s;best=v}});
    return bs>-500?best:null;
  }catch{return null}
}
function speakFallback(text,tok,onStart){
  return new Promise(res=>{
    const ss=window.speechSynthesis;
    if(!ss||typeof SpeechSynthesisUtterance==='undefined'){res(false);return}
    try{
      ss.cancel();
      const u=new SpeechSynthesisUtterance(text),v=pickFallbackVoice();
      if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';
      u.rate=1;u.pitch=1;u.volume=1;
      let done=false;const end=ok=>{if(done)return;done=true;clearTimeout(guard);res(ok)};
      const guard=setTimeout(()=>end(true),Math.min(60000,4000+text.length*90));
      u.onstart=()=>{if(tok===token)onStart&&onStart()};
      u.onend=()=>end(true);u.onerror=()=>end(false);
      ss.speak(u);
    }catch{res(false)}
  });
}

// ---- Kokoro: generate sentence by sentence and play each as soon as it is ready
async function speakKokoro(text,tok,onStart){
  const c=getCtx();if(!c)throw new Error('no audio');
  let at=0,first=true,last=null;
  const t0=performance.now();
  for await(const part of tts.stream(text,{voice:VOICE,speed:SPEED})){
    if(tok!==token)return true;
    const a=part.audio,data=a&&a.audio,sr=a&&a.sampling_rate;
    if(!data||!sr)continue;
    const dur=data.length/sr,gen=(performance.now()-t0)/1000;
    if(first){first=false;if(gen>9)tooSlow=true;onStart&&onStart()}
    else if(gen/Math.max(.1,at)>1.6&&tok===token){/* generating slower than it plays: next answers use the browser voice */tooSlow=true}
    const buf=c.createBuffer(1,data.length,sr);buf.copyToChannel(data,0);
    const src=c.createBufferSource();src.buffer=buf;src.connect(gain);
    const when=Math.max(c.currentTime+.03,last||0);src.start(when);last=when+dur;at+=dur;
    sources.push(src);src.onended=()=>{sources=sources.filter(s=>s!==src)};
  }
  if(tok!==token)return true;
  if(last){await new Promise(r=>{const w=()=>{if(tok!==token||!ctx||ctx.currentTime>=last-.02)r();else setTimeout(w,60)};w()})}
  return true;
}

export function createVoice(){
  const api={
    // speaks text; resolves when finished. cb.onStart fires when sound begins.
    async speak(text,cb={}){
      text=String(text||'').replace(/\s+/g,' ').trim().slice(0,420);
      if(!text)return;
      api.stop();
      const tok=++token;speaking=true;
      const start=()=>{if(tok===token)cb.onStart&&cb.onStart()};
      try{
        if(tts&&!tooSlow){
          try{await speakKokoro(text,tok,start)}catch(e){tooSlow=true;if(tok===token)await speakFallback(text,tok,start)}
        }else{
          // not loaded yet (first answer) or too slow: browser voice now; the model loads in the background for next time
          if(!tts&&!failed&&!loading&&!tooSlow)loadKokoro(cb.onProgress).catch(()=>{});
          await speakFallback(text,tok,start);
        }
      }finally{if(tok===token){speaking=false}cb.onEnd&&cb.onEnd(tok===token)}
    },
    stop(){
      token++;speaking=false;
      sources.forEach(s=>{try{s.stop()}catch{}});sources=[];
      try{window.speechSynthesis&&speechSynthesis.cancel()}catch{}
    },
    speaking:()=>speaking,
    unlock(){getCtx()},
    ready:()=>!!tts,
    // true once a voice is usable at all (Kokoro, or any browser voice)
    available:()=>!!tts||(typeof SpeechSynthesisUtterance!=='undefined'&&!!window.speechSynthesis)
  };
  return api;
}
