// Marrow's spoken voice. A natural female voice made on the server (Groq, Canopy Labs Orpheus "hannah"),
// so it sounds the same on every device and never stutters on slow phones or laptops.
// Long answers are split into sentences: the first plays as soon as it's ready while the rest are made in parallel.
// If the server voice fails (offline, limit reached), Marrow uses the best female English voice the browser has.
// No effects, no reverb: the audio goes straight to the speakers.
const FN='marrow-tts',VOICE='hannah';

let ctx=null,gain=null,token=0,sources=[],speaking=false,serverDown=0;

function getCtx(){
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  if(!ctx){try{ctx=new C();gain=ctx.createGain();gain.gain.value=1;gain.connect(ctx.destination)}catch{ctx=null;return null}}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  return ctx;
}
function client(){try{return window.sb||null}catch{return null}}

// ---- server voice
function sentences(text){
  const parts=text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g)||[text];
  const out=[];let cur='';
  for(const p of parts.map(s=>s.trim()).filter(Boolean)){
    if((cur+' '+p).trim().length<60)cur=(cur+' '+p).trim();
    else{if(cur)out.push(cur);cur=p}
  }
  if(cur)out.push(cur);
  return out.slice(0,6);
}
async function token_(){
  const sb=client();
  try{const r=sb&&await sb.auth.getSession();const t=r&&r.data&&r.data.session&&r.data.session.access_token;if(t)return t}catch{}
  return window.SB_KEY;
}
async function fetchAudio(text){
  if(!window.SB_URL||!window.SB_KEY)throw new Error('no server');
  const r=await fetch(window.SB_URL+'/functions/v1/'+FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:window.SB_KEY,Authorization:'Bearer '+await token_()},body:JSON.stringify({text,voice:VOICE})});
  if(!r.ok||!/audio/.test(r.headers.get('content-type')||''))throw new Error('tts '+r.status);
  const blob=await r.blob();if(blob.size<1000)throw new Error('no audio');
  const c=getCtx();if(!c)throw new Error('no audio ctx');
  return await c.decodeAudioData(await blob.arrayBuffer());
}
async function speakServer(text,tok,onStart){
  const c=getCtx();if(!c)throw new Error('no audio');
  const parts=sentences(text);
  const jobs=parts.map((p,i)=>i===0?fetchAudio(p):null);
  // start the rest a moment later so the first sentence gets priority
  setTimeout(()=>{parts.forEach((p,i)=>{if(i>0&&!jobs[i])jobs[i]=fetchAudio(p)})},150);
  let last=0,first=true;
  for(let i=0;i<parts.length;i++){
    while(!jobs[i])await new Promise(r=>setTimeout(r,30));
    let buf;
    try{buf=await jobs[i]}catch(e){if(i===0)throw e;continue}
    if(tok!==token)return true;
    const src=c.createBufferSource();src.buffer=buf;src.connect(gain);
    const when=Math.max(c.currentTime+.04,last);src.start(when);last=when+buf.duration+.12;
    sources.push(src);src.onended=()=>{sources=sources.filter(s=>s!==src)};
    if(first){first=false;onStart&&onStart()}
  }
  if(last){await new Promise(r=>{const w=()=>{if(tok!==token||!ctx||ctx.currentTime>=last-.1)r();else setTimeout(w,60)};w()})}
  return true;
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
        let ok=false;
        if(Date.now()>serverDown){
          try{ok=await speakServer(text,tok,start)}catch(e){serverDown=Date.now()+60000;ok=false}
        }
        if(!ok&&tok===token)await speakFallback(text,tok,start);
      }finally{if(tok===token){speaking=false}cb.onEnd&&cb.onEnd(tok===token)}
    },
    stop(){
      token++;speaking=false;
      sources.forEach(s=>{try{s.stop()}catch{}});sources=[];
      try{window.speechSynthesis&&speechSynthesis.cancel()}catch{}
    },
    speaking:()=>speaking,
    unlock(){getCtx()},
    ready:()=>true,
    available:()=>!!getCtx()||(typeof SpeechSynthesisUtterance!=='undefined'&&!!window.speechSynthesis)
  };
  return api;
}
