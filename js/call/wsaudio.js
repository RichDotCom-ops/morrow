// Call audio through the live room (WebSocket), used when a direct connection between two people is blocked.
// Best route: Opus (the codec Zoom and Discord use) at 24 kbps through the browser's built-in encoder: clear voice, ~3 KB/s.
// Fallback for browsers without it: 16 kHz phone-quality mu-law (16 KB/s).
// Voice goes out in 200 ms pieces (5 messages a second) and nothing is sent while you're quiet, to stay far under the room's limits.
const RATE=16000,CHUNK=RATE/5,OR=48000,WIN=0.2,HOLD=800,FLOOR=0.004;
function mulaw(s){const B=0x84,C=32635;let x=Math.max(-1,Math.min(1,s))*32767|0;const sign=x<0?0x80:0;if(sign)x=-x;if(x>C)x=C;x+=B;let e=7;for(let m=0x4000;!(x&m)&&e>0;m>>=1)e--;const man=(x>>(e+3))&0x0f;return ~(sign|(e<<4)|man)&0xff}
const UNMU=new Float32Array(256);for(let i=0;i<256;i++){const u=~i&0xff,sign=u&0x80,e=(u>>4)&7,m=u&0x0f;let x=((m<<3)+0x84)<<e;x-=0x84;UNMU[i]=(sign?-x:x)/32768}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};

// ---- can this browser send and play Opus? (checked once; everyone tells the others in the call)
const ENC={codec:'opus',sampleRate:OR,numberOfChannels:1,bitrate:24000};
const DEC={codec:'opus',sampleRate:OR,numberOfChannels:1};
let opus=false;
try{if(typeof AudioEncoder!=='undefined'&&typeof AudioDecoder!=='undefined')
  Promise.all([AudioEncoder.isConfigSupported(ENC),AudioDecoder.isConfigSupported(DEC)]).then(r=>{opus=!!(r[0].supported&&r[1].supported)}).catch(()=>{})}catch{}
export const canOpus=()=>opus;

let ctx=null;
export function audioCtx(){
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  if(!ctx)try{ctx=new C()}catch{return null}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(!ctx._wake){ctx._wake=1;
    // phones (iPhone most of all) pause sound when the mic starts or the app is switched; wake it on the next tap or when back
    const wake=()=>{if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})};
    ['pointerdown','touchend','keydown'].forEach(e=>document.addEventListener(e,wake,{passive:true}));
    document.addEventListener('visibilitychange',wake);
    try{ctx.addEventListener('statechange',()=>{if(ctx.state==='interrupted'||ctx.state==='suspended')setTimeout(wake,300)})}catch{}
  }
  return ctx;
}

// pack Opus packets into one message: [2-byte length][bytes] ...
function pack(list){let n=0;list.forEach(p=>n+=2+p.length);const u=new Uint8Array(n);let o=0;list.forEach(p=>{u[o]=p.length>>8;u[o+1]=p.length&255;u.set(p,o+2);o+=2+p.length});return u}
function unpack(u){const out=[];let o=0;while(o+2<=u.length){const n=(u[o]<<8)|u[o+1];o+=2;if(n<=0||o+n>u.length)break;out.push(u.subarray(o,o+n));o+=n}return out}

// Sender: reads the mic and calls send(base64, codec) every 200 ms while you talk.
// useOpus() says whether everyone listening on this route can play Opus; if not, it sends mu-law.
export function createSender(stream,send,enabled,useOpus){
  const c=audioCtx();if(!c)return {stop(){}};
  const sr=c.sampleRate,src=c.createMediaStreamSource(stream),proc=c.createScriptProcessor(2048,1,1),mute=c.createGain();mute.gain.value=0;
  let talkUntil=0,wasTalking=false;
  // --- mu-law path (16 kHz)
  const step=sr/RATE;let pos=0,acc=0,n=0;const buf=new Uint8Array(CHUNK);let bi=0,prevMu=null;
  // --- Opus path (48 kHz)
  let enc=null,ts=0,rpos=0,packets=[],prevOp=[],winIn=0;
  const makeEnc=()=>{
    try{enc=new AudioEncoder({output:ch=>{const u=new Uint8Array(ch.byteLength);ch.copyTo(u);packets.push(u)},error:()=>{enc=null;opus=false}});enc.configure(ENC)}catch{enc=null}
  };
  const toOR=d=>{ // resample to 48 kHz when the device runs at another rate (44.1 kHz on many Macs and phones)
    if(sr===OR)return Float32Array.from(d);
    const r=sr/OR,out=[];
    while(rpos<d.length-1){const i=rpos|0,f=rpos-i;out.push(d[i]+(d[i+1]-d[i])*f);rpos+=r}
    rpos-=d.length;return Float32Array.from(out);
  };
  const flushOpus=talking=>{ // one message per 200 ms window, plus the window before speech starts so first words aren't cut
    const cur=packets;packets=[];
    if(talking){const list=wasTalking?cur:prevOp.concat(cur);if(list.length)send(b64(pack(list)),'o')}
    prevOp=cur;wasTalking=talking;
  };
  proc.onaudioprocess=e=>{
    const d=e.inputBuffer.getChannelData(0),on=enabled();
    let sum=0;for(let i=0;i<d.length;i+=4)sum+=d[i]*d[i];
    const now=performance.now();if(on&&Math.sqrt(sum/(d.length/4))>FLOOR)talkUntil=now+HOLD;
    const talking=on&&now<talkUntil;
    if(useOpus&&useOpus()&&opus){
      if(!enc||enc.state==='closed')makeEnc();
      if(enc){
        const x=toOR(on?d:new Float32Array(d.length));
        try{enc.encode(new AudioData({format:'f32-planar',sampleRate:OR,numberOfFrames:x.length,numberOfChannels:1,timestamp:ts,data:x}))}catch{}
        ts+=Math.round(x.length/OR*1e6);winIn+=d.length/sr;
        if(winIn>=WIN){winIn-=WIN;flushOpus(talking)}
        return;
      }
    }
    for(let i=0;i<d.length;i++){
      acc+=d[i];n++;pos+=1;
      if(pos>=step){pos-=step;buf[bi++]=mulaw(on?acc/n:0);acc=0;n=0;
        if(bi===CHUNK){bi=0;const cur=b64(buf);if(talking){if(!wasTalking&&prevMu)send(prevMu,'m');send(cur,'m')}prevMu=cur;wasTalking=talking}}
    }
  };
  src.connect(proc);proc.connect(mute);mute.connect(c.destination); // must reach the output or browsers stop calling it
  return {stop(){try{proc.disconnect();src.disconnect();mute.disconnect()}catch{}proc.onaudioprocess=null;try{enc&&enc.state!=='closed'&&enc.close()}catch{}enc=null}};
}

// Browsers only cancel echo for sound that arrives through a real call connection. Sound we play ourselves (Web Audio)
// leaks from the speaker back into the mic and the other person hears themselves. So the room-route voice is passed
// through a tiny call connection inside this same browser; then echo cancelling sees it like any normal call.
async function loopback(stream){
  const a=new RTCPeerConnection(),b=new RTCPeerConnection();
  a.onicecandidate=e=>{if(e.candidate)b.addIceCandidate(e.candidate).catch(()=>{})};
  b.onicecandidate=e=>{if(e.candidate)a.addIceCandidate(e.candidate).catch(()=>{})};
  const got=new Promise(r=>{b.ontrack=e=>r(e.streams[0]||new MediaStream([e.track]))});
  stream.getAudioTracks().forEach(t=>a.addTrack(t,stream));
  const o=await a.createOffer();await a.setLocalDescription(o);await b.setRemoteDescription(o);
  const an=await b.createAnswer();await b.setLocalDescription(an);await a.setRemoteDescription(an);
  const out=await Promise.race([got,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
  return {stream:out,close(){try{a.close()}catch{}try{b.close()}catch{}}};
}

// Receiver: plays pieces from one person in order, keeping ~250 ms buffered to hide network jitter.
export function createPlayer(){
  const c=audioCtx();let at=0,dec=null,dts=0;const out=c&&c.createGain();
  // send through an <audio> element too, so phones use the call speaker volume and echo cancelling sees it
  let el=null,lb=null,gone=false;
  if(c&&c.createMediaStreamDestination){const dst=c.createMediaStreamDestination();out.connect(dst);el=new Audio();el.autoplay=true;el.playsInline=true;el.srcObject=dst.stream;el.play().catch(()=>{out.connect(c.destination)});
    if(typeof RTCPeerConnection!=='undefined')loopback(dst.stream).then(l=>{if(gone||!el){l.close();return}lb=l;el.srcObject=l.stream;el.play().catch(()=>{})}).catch(()=>{});}
  else if(out)out.connect(c.destination);
  const play=(f32,rate)=>{
    const ab=c.createBuffer(1,f32.length,rate);ab.getChannelData(0).set(f32);
    const now=c.currentTime;
    if(at<now+0.03||at>now+1.0)at=now+0.25; // start, or resync after a pause / too much delay
    const n=c.createBufferSource();n.buffer=ab;n.connect(out);n.start(at);at+=ab.duration;
  };
  const makeDec=()=>{
    try{dec=new AudioDecoder({output:ad=>{try{const f=new Float32Array(ad.numberOfFrames);ad.copyTo(f,{planeIndex:0,format:'f32-planar'});play(f,ad.sampleRate)}catch{}ad.close()},error:()=>{dec=null}});dec.configure(DEC)}catch{dec=null}
  };
  return {
    push(s,codec){
      if(!c||typeof s!=='string'||s.length>20000)return;
      if(c.state!=='running')c.resume().catch(()=>{});
      let u;try{u=unb64(s)}catch{return}
      if(codec==='o'){
        if(!dec||dec.state==='closed')makeDec();if(!dec)return;
        unpack(u).forEach(p=>{try{dec.decode(new EncodedAudioChunk({type:'key',timestamp:dts,data:p}));dts+=20000}catch{}});
        return;
      }
      const f=new Float32Array(u.length);for(let i=0;i<u.length;i++)f[i]=UNMU[u[i]];
      play(f,RATE);
    },
    node:out,
    stop(){gone=true;try{out.disconnect()}catch{}if(lb){lb.close();lb=null}if(el){el.srcObject=null;el=null}try{dec&&dec.state!=='closed'&&dec.close()}catch{}dec=null}
  };
}
