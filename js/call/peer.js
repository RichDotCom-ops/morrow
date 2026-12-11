// One direct audio/video connection to one other person (WebRTC). The live room only carries the handshake.
const STUN={urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']};
// No relay (TURN) servers until the server hands out keys. Without them, people on different networks
// fall back to the live room route (wsaudio.js) instead of waiting on a dead shared relay.
let ICE={iceServers:[STUN]};
// Relay (TURN) servers help people on phone data or strict office Wi-Fi connect. They come from the server when configured.
export const hasRelays=()=>ICE.iceServers.length>1;
export function setRelays(list){
  const ok=(Array.isArray(list)?list:[]).filter(s=>s&&(typeof s.urls==='string'||Array.isArray(s.urls))).slice(0,8)
    .map(s=>({urls:s.urls,username:s.username,credential:s.credential}));
  ICE={iceServers:[STUN].concat(ok)};
}
// Screen shares are mostly still text, so a modest frame rate and bitrate looks sharp and does not lag.
function tuneScreen(sender){
  try{
    const p=sender.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
    p.encodings[0].maxFramerate=15;p.encodings[0].maxBitrate=2500000;
    try{p.degradationPreference='maintain-resolution'}catch{}
    return sender.setParameters(p).catch(()=>{});
  }catch{}
}
export function createPeer({send,onStream,onScreen,onClose,onFail,onUp,onState,audio,video,screen,offerer}){
  const pc=new RTCPeerConnection(ICE);
  // The caller makes the audio and video lines. The person who answers must NOT make their own first:
  // browsers do not reuse them, so the answerer would send nothing. They use the lines from the offer instead.
  // Lines: audio, camera, screen (camera and screen are separate so people can see both at once).
  let a=null,v=null,sc=null;
  if(offerer){
    a=pc.addTransceiver('audio',{direction:'sendrecv'});v=pc.addTransceiver('video',{direction:'sendrecv'});sc=pc.addTransceiver('video',{direction:'sendrecv'});
    if(audio)a.sender.replaceTrack(audio);
    if(video)v.sender.replaceTrack(video);
    if(screen)sc.sender.replaceTrack(screen).then(()=>tuneScreen(sc.sender)).catch(()=>{});
  }
  let vt=video||null,at=audio||null,st=screen||null,failT=0;
  const adopt=()=>{ // answerer: take the lines from the offer and send our tracks on them
    pc.getTransceivers().forEach(t=>{
      const k=t.receiver&&t.receiver.track&&t.receiver.track.kind;
      if(k==='audio'&&!a){a=t;t.direction='sendrecv';if(at)t.sender.replaceTrack(at).catch(()=>{})}
      else if(k==='video'&&!v){v=t;t.direction='sendrecv';if(vt)t.sender.replaceTrack(vt).catch(()=>{})}
      else if(k==='video'&&!sc){sc=t;t.direction='sendrecv';if(st)t.sender.replaceTrack(st).catch(()=>{})}
    });
  };
  const stream=new MediaStream(),queue=[];let ready=false;
  // Send ONE message with all connection routes inside it (a burst of tiny messages can be throttled or lost).
  // Routes found after that are still sent one by one.
  let sent=false;
  const gathered=()=>new Promise(res=>{
    if(pc.iceGatheringState==='complete')return res();
    let t=0;const done=()=>{clearTimeout(t);pc.removeEventListener('icegatheringstatechange',ch);res()};
    const ch=()=>{if(pc.iceGatheringState==='complete')done()};
    t=setTimeout(done,2500);pc.addEventListener('icegatheringstatechange',ch);
  });
  const sendLocal=async type=>{await gathered();sent=true;send({t:type,sdp:pc.localDescription.sdp})};
  pc.onicecandidate=e=>{if(e.candidate&&sent)send({t:'ice',c:{candidate:e.candidate.candidate,sdpMid:e.candidate.sdpMid,sdpMLineIndex:e.candidate.sdpMLineIndex}})};
  pc.ontrack=e=>{
    // the second video line is the screen; lines keep the same order on both sides
    const vids=pc.getTransceivers().filter(t=>t.receiver&&t.receiver.track&&t.receiver.track.kind==='video');
    if(e.track.kind==='video'&&vids.indexOf(e.transceiver)===1){if(onScreen)onScreen(new MediaStream([e.track]));return}
    if(!stream.getTracks().includes(e.track))stream.addTrack(e.track);onStream(stream)};
  // A short network hiccup must not drop the person: try to reconnect first, give up only if it stays broken.
  pc.onconnectionstatechange=()=>{
    const s=pc.connectionState;clearTimeout(failT);if(onState)onState(s);
    if(s==='connected'&&onUp)onUp();
    if(s==='closed')onClose();
    else if(s==='disconnected')failT=setTimeout(()=>{if(pc.connectionState!=='connected'&&offerer){try{pc.restartIce()}catch{}}},2500);
    else if(s==='failed'){if(offerer){try{pc.restartIce();(()=>{try{pc.setConfiguration(ICE)}catch(e){}})(),pc.createOffer({iceRestart:true}).then(o=>pc.setLocalDescription(o)).then(()=>sendLocal('offer')).catch(()=>{})}catch{}failT=setTimeout(()=>{if(pc.connectionState!=='connected')(onFail||onClose)()},4000)}else failT=setTimeout(()=>{if(pc.connectionState!=='connected')(onFail||onClose)()},5000)}
  };
  const flush=async()=>{ready=true;while(queue.length)await pc.addIceCandidate(queue.shift()).catch(()=>{})};
  return {
    async offer(){const o=await pc.createOffer();await pc.setLocalDescription(o);await sendLocal('offer')},
    async onSignal(d){
      if(d.t==='offer'){await pc.setRemoteDescription({type:'offer',sdp:d.sdp});adopt();await flush();const an=await pc.createAnswer();await pc.setLocalDescription(an);await sendLocal('answer')}
      else if(d.t==='answer'){await pc.setRemoteDescription({type:'answer',sdp:d.sdp});await flush()}
      else if(d.t==='ice'){if(ready)await pc.addIceCandidate(d.c).catch(()=>{});else queue.push(d.c)}
    },
    setTrack(kind,track){if(kind==='audio')at=track;else if(kind==='screen')st=track;else vt=track;const t=kind==='audio'?a:kind==='screen'?sc:v;
      if(!t)return Promise.resolve();
      const done=t.sender.replaceTrack(track);
      // screen share: cap frame rate and bitrate so slow connections stay smooth instead of piling up lag
      if(kind==='screen'&&track)done.then(()=>tuneScreen(t.sender)).catch(()=>{});
      return done},
    close(){clearTimeout(failT);pc.onconnectionstatechange=null;try{pc.close()}catch{}}
  };
}
