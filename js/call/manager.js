// Mesh call: everyone connects directly to everyone else. Signals travel over the live room channel.
import {createPeer,setRelays,hasRelays} from './peer.js';
import {createUI} from './ui.js';
import {createSender,createPlayer,audioCtx,canOpus} from './wsaudio.js';
import {createFrameSender,createFrameView} from './wsvideo.js';
import {createCaptions,createServerCaptions,captionsSupported} from './captions.js';
import {createRecorder} from './recorder.js';
import {createMarrow,createMarrowOff,MARROW_IN_CALL} from './marrow.js';
import {newRecId,isRecId,joinRec,uploadRec,signedIn,roomOf,setRecPrivate} from './cloudrec.js';
const clip=(s,n)=>String(s==null?'':s).slice(0,n);
export function createCall(AQ){
  const H=AQ.hooks,peers=new Map(),names=new Map();
  let local=null,screenTrack=null,camTrack=null,inCall=false,ui;
  window.mwUploadRec=r=>uploadRec(AQ,r,r&&r.room);
  window.mwSetRecPrivate=(id,v)=>setRecPrivate(AQ,id,v);
  const rec=createRecorder(),peerStreams=new Map();let recAuto=0,recId='',recRoom='',recPrivate=false;
  // captions + transcript (kept only in memory, for the summary)
  let relaysAt=0,ccOn=false,listenOn=false,caps=null,lastInterim=0,transcript=[],summarized=false,summarizing=false;
  const MAX_LINES=2000;
  const remoteSigned=new Map();
  // only one signed-in person's browser watches for contradictions (guests have no saved meetings to compare with)
  const leaderKey=()=>[String(myKey()),...[...peers.keys(),...relay].map(String).filter(k=>remoteSigned.get(k))].sort()[0];
  let mw;const mwOpts={send:(k,d)=>raw(k,d),isLeader:()=>signedIn(AQ)&&String(myKey())===leaderKey(),plan:()=>{try{const P=AQ.state().cur&&AQ.state().cur.plan;return P?[['Decisions',P.d],['Actions',P.a],['Blockers',P.b]].map(([t,l])=>l&&l.length?t+': '+l.map(x=>x.t).join('; '):'').filter(Boolean).join('\n'):''}catch{return ''}},post:t=>{if(H.liveSummary)H.liveSummary(t)}};
  const words=()=>transcript.reduce((n,l)=>n+l.t.split(/\s+/).length,0);
  function addLine(id,name,color,t){
    transcript.push({id,n:name,c:color,t,at:Date.now()});
    if(transcript.length>MAX_LINES)transcript.shift();
  }
  function startCaps(){
    const m0=()=>({m:me(),k:myKey()});
    const onText=(t,fin)=>{
      const m=me(),k=myKey();
      t=t.slice(0,300);
      if(mw.echo())return; // that is Marrow's own voice coming out of the speakers, not a person
      mw.hear();
      if(ccOn)ui.setCaption(k,m.name,m.color,t,fin);
      if(fin){addLine(k,m.name,m.color,t);raw('cap',{t,fin:1});if(!mw.onOwnSpeech(t,true))mw.onLine(m.name,t,true)}
      else if(Date.now()-lastInterim>350){lastInterim=Date.now();raw('cap',{t,fin:0})}
    };
    const useServer=()=>{
      if(!(local&&local.stream)||!window.MediaRecorder){AQ.toast('This browser cannot caption your voice. You will still see everyone else\'s captions.');return false}
      if(caps)caps.stop();
      caps=createServerCaptions(AQ,{stream:local.stream,onText,onError:()=>{listenOn=false;ui.setListen(false);if(ccOn){ccOn=false;ui.setCC(false)}AQ.toast('Marrow AI could not reach the speech service. Tap AI to try again.')}});
      return caps.start();
    };
    if(!captionsSupported())return useServer();
    if(!caps)caps=createCaptions({
      onText,
      onError:why=>{
        if(why==='network'&&listenOn){useServer();return}  // browser speech service unreachable: transcribe on our server instead
        listenOn=false;ui.setListen(false);if(ccOn){ccOn=false;ui.setCC(false)}AQ.toast(why==='blocked'?'Microphone access for Marrow AI was blocked.':'Marrow AI lost its connection to the speech service. Tap AI to try again.');
      }
    });
    return caps.start();
  }
  async function summarize(auto,detail){
    if(summarizing)return;
    if(!words()){AQ.toast('Nothing to summarize yet.');return}
    if(words()<20){AQ.toast(listenOn||transcript.length?'Marrow has not heard enough yet. Keep talking, then try again.':'Turn on AI so Marrow can hear the meeting.');return}
    if(!(H.liveSummary)){AQ.toast('Summaries need a live session.');return}
    summarizing=true;ui.summaryBusy(true);
    try{
      const text=transcript.map(l=>l.n+': '+l.t).join('\n').slice(detail?-20000:-14000);
      let tok=AQ.cfg.key;
      try{const sb=AQ.sb(),st=AQ.state();if(sb&&st.me){const r=await sb.auth.getSession();if(r.data&&r.data.session)tok=r.data.session.access_token}}catch{}
      const r=await fetch(AQ.cfg.stt.replace('aveniq-stt','aveniq-ai'),{method:'POST',headers:{'Content-Type':'application/json',apikey:AQ.cfg.key,Authorization:'Bearer '+tok},body:JSON.stringify({mode:'summary',detail:!!detail,transcript:text})});
      const j=await r.json().catch(()=>({}));
      if(!j.ok||!j.summary){AQ.toast(j&&j.error==='limit'&&j.msg?j.msg:'Could not summarize the call. Please try again.');return}
      const S=j.summary,b=x=>'• '+x;
      const own=a=>a.task+(a.owners.length?' ('+a.owners.map(o=>'@'+o.replace(/^@/,'')).join(', ')+')':'');
      // who was there: everyone who spoke, plus everyone in the room
      const names=[];const addN=n=>{n=String(n||'').trim();if(n&&!names.includes(n))names.push(n)};
      transcript.forEach(l=>addN(l.n));try{const w=H.liveWho&&H.liveWho();(w&&w.people||[]).forEach(p=>addN(p.name))}catch{}
      const d=new Date();
      const notesOut=['Meeting notes · '+d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+', '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),
        'People: '+(names.length?names.join(', '):'Just you'),'','Summary',S.summary||'Not much was said.'];
      if((S.points||[]).length)notesOut.push('','What we talked about',...S.points.map(b));
      (S.topics||[]).forEach((t,i)=>{if(i===0)notesOut.push('','In detail');notesOut.push('','▸ '+t.title,t.text)});
      if(S.decisions.length)notesOut.push('','Decisions',...S.decisions.map(b));
      if(S.actions.length)notesOut.push('','Action items',...S.actions.map(a=>b(own(a))));
      if(S.open.length)notesOut.push('','Still open',...S.open.map(b));
      let wrote=false;
      const ta=AQ.$('#notes');const canWrite=!(H.liveCanEdit&&!H.liveCanEdit());
      if(ta&&canWrite&&!ta.readOnly&&!ta.disabled){wrote=window.mwPutSummary?window.mwPutSummary(notesOut.join('\n')):false}
      const out=['Meeting summary',S.summary||'Not much was said.'];
      if(S.actions.length)out.push('','Action items',...S.actions.map(a=>b(own(a))));
      out.push('',wrote?(wrote==='updated'?'I updated the meeting notes in the notes, with everyone who was there.':'I wrote the full meeting notes into the notes, with everyone who was there.'):'Made from the meeting captions, so check the details.');
      H.liveSummary(out.join('\n'));summarized=true;
      AQ.toast(wrote==='updated'?'Meeting notes updated.':wrote?'Meeting notes written into your notes.':'Summary posted to the chat.');
    }catch{AQ.toast('Could not summarize the call: the AI did not respond. Try again in a moment.')}
    finally{summarizing=false;ui.summaryBusy(false)}
  }
  H.callSumSeen=()=>{summarized=true};
  // 'none' = Marrow has not heard the meeting, so the assistant must say so instead of guessing a summary
  H.callSummarize=detail=>{if(!words())return 'none';summarize(false,!!detail);return true};
  H.callTranscript=()=>transcript.map(l=>l.n+': '+l.t).join('\n').slice(-5000);
  const state=()=>({mic:!!(local&&local.audio&&local.audio.enabled),cam:!!camTrack,share:!!screenTrack});
  const myKey=()=>H.liveKey&&H.liveKey();
  const raw=(k,d)=>H.liveSend&&H.liveSend(k,d);
  const me=()=>H.liveMe?H.liveMe():{name:'You',color:'#16803c'};
  function announce(to){raw('cstate',Object.assign({to},state(),{op:canOpus()?1:0,si:signedIn(AQ)?1:0}));ui.buttons(state());ui.setState(myKey(),state())}
  function videoTrack(){return camTrack||null}
  const remoteScreens=new Map(),remoteState=new Map(),remoteOpus=new Map();
  const joinedSound=new Set(),slow=new Map();
  // When a direct connection is blocked (different networks), audio goes through the live room instead.
  const relay=new Set(),players=new Map(),views=new Map();let sender=null,relayNote=false,fsCam=null,fsScr=null;
  function ensureSender(){
    if(!sender&&relay.size&&local)sender=createSender(local.stream,(d,c)=>raw('aud',c==='o'?{d,c}:{d}),()=>!!(local&&local.audio&&local.audio.enabled),()=>canOpus()&&[...relay].every(id=>remoteOpus.get(id)===true));
    // camera / screen snapshots only while someone is on the room route
    const want=relay.size>0;
    if(want&&camTrack&&!fsCam)fsCam=createFrameSender(camTrack,'cam',d=>raw('vf',{s:0,d}));
    if((!want||!camTrack)&&fsCam){fsCam.stop();fsCam=null}
    if(want&&screenTrack&&!fsScr)fsScr=createFrameSender(screenTrack,'screen',d=>raw('vf',{s:1,d}));
    if((!want||!screenTrack)&&fsScr){fsScr.stop();fsScr=null}
  }
  function view(id,s){const k=id+':'+s;let v=views.get(k);if(!v){v=createFrameView();views.set(k,v);const w=names.get(id)||{};if(s===0)ui.setStream(id,w.name,w.color,v.stream);else remoteScreens.set(id,v.stream)}return v}
  function stopViews(id){[0,1].forEach(s=>{const k=id+':'+s,v=views.get(k);if(v){v.stop();views.delete(k)}})}
  function goRelay(id,tell){
    if(!inCall||relay.has(id))return;
    relay.add(id);const t=slow.get(id);if(t){clearTimeout(t);slow.delete(id)}
    const p=peers.get(id);if(p){p.close();peers.delete(id)}
    remoteScreens.delete(id);ui.setScreen(id,'','',null);
    if(tell)raw('crelay',{to:id});
    announce(id); // tell them again whether we can play Opus, so both sides pick the best sound
    if(!players.has(id)){const pl=createPlayer();players.set(id,pl);if(rec.on())rec.addNode(pl.node)}
    audioCtx();ensureSender();ui.setConn(id,'relay');
    if(!joinedSound.has(id)){joinedSound.add(id);if(AQ.sound)AQ.sound('join')}
    if(!relayNote){relayNote=true;AQ.toast('Connected through Marrow. Video and screen share are lower quality on this route.')}
  }
  function connectTo(who,offerer){
    if(peers.has(who.id))return peers.get(who.id);
    names.set(who.id,who);
    const peer=createPeer({
      send:d=>raw('sig',{to:who.id,d}),
      onScreen:s=>{remoteScreens.set(who.id,s);const st=remoteState.get(who.id);if(st&&st.share)ui.setScreen(who.id,who.name,who.color,s)},
      onStream:s=>{if(!joinedSound.has(who.id)){joinedSound.add(who.id);if(AQ.sound)AQ.sound('join')}peerStreams.set(who.id,s);if(rec.on())rec.add(s);ui.setStream(who.id,who.name,who.color,s)},
      onClose:()=>drop(who.id),
      onFail:()=>goRelay(who.id,true),
      onState:st=>ui.setConn(who.id,st),
      onUp:()=>{const t=slow.get(who.id);if(t){clearTimeout(t);slow.delete(who.id)}},
      audio:local&&local.audio,video:videoTrack(),screen:screenTrack,offerer:!!offerer
    });
    peers.set(who.id,peer);ui.setStream(who.id,who.name,who.color,new MediaStream());
    slow.set(who.id,setTimeout(()=>{slow.delete(who.id);if(peers.get(who.id)===peer)goRelay(who.id,true)},hasRelays()?12000:6000));
    return peer;
  }
  function drop(id){peerStreams.delete(id);if(ui&&ui.setRemoteRec)ui.setRemoteRec(id,false);const sl=slow.get(id);if(sl){clearTimeout(sl);slow.delete(id)}relay.delete(id);const pl=players.get(id);if(pl){pl.stop();players.delete(id)}stopViews(id);remoteScreens.delete(id);remoteState.delete(id);remoteOpus.delete(id);remoteSigned.delete(id);if(!relay.size&&sender){sender.stop();sender=null}ensureSender();joinedSound.delete(id);if(AQ.sound)AQ.sound('leave');const p=peers.get(id);if(p){p.close();peers.delete(id)}ui.drop(id)}
  function maybeOffer(who){
    if(!inCall||peers.has(who.id)||relay.has(who.id))return;
    if(String(myKey())<String(who.id)){const p=connectTo(who,true);p.offer().catch(()=>drop(who.id));announce(who.id)} // lower key starts, so two people never both offer
  }
  function cleanSig(d){
    if(!d||typeof d!=='object')return null;
    if((d.t==='offer'||d.t==='answer')&&typeof d.sdp==='string'&&d.sdp.length<30000)return {t:d.t,sdp:d.sdp};
    if(d.t==='ice'&&d.c&&typeof d.c.candidate==='string'&&d.c.candidate.length<2000)return {t:'ice',c:{candidate:d.c.candidate,sdpMid:clip(d.c.sdpMid,20),sdpMLineIndex:Number(d.c.sdpMLineIndex)||0}};
    return null;
  }
  async function join(){
    if(inCall)return;
    window.mtrack&&window.mtrack('call_start');
    audioCtx(); // unlock sound now, while the tap still counts (iPhone)
    try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1,sampleRate:48000}});local={stream:s,audio:s.getAudioTracks()[0]}}
    catch(e){AQ.toast(e&&e.name==='NotAllowedError'?'Microphone blocked. Allow it in your browser settings.':'Could not start the microphone.');return}
    // get relay servers first (4s max) so the connection can cross any network; calls still start without them
    if(!relaysAt||Date.now()-relaysAt>3e6){relaysAt=Date.now();await fetch(AQ.cfg.stt.replace('aveniq-stt','aveniq-turn'),{method:'POST',headers:{'Content-Type':'application/json',apikey:AQ.cfg.key,Authorization:'Bearer '+AQ.cfg.key},body:'{}',signal:AbortSignal.timeout?AbortSignal.timeout(4000):undefined}).then(r=>r.json()).then(j=>{if(j&&j.ok&&Array.isArray(j.iceServers))setRelays(j.iceServers)}).catch(()=>{relaysAt=0})}
    inCall=true;transcript=[];summarized=false;ui.open();mw.start();mw.unlock(); // unlock Marrow's sound while the tap still counts
    const m=me();ui.setLocal(myKey(),m.name,m.color,local.stream);announce();
    // Marrow AI listens from the start, so nobody has to turn captions on first. CC only shows the words on screen.
    listenOn=true;ui.setListen(true);startCaps();
    let seenAi=false;try{seenAi=sessionStorage.getItem('aq_ai_note')==='1'}catch{}
    if(!seenAi){AQ.toast('Marrow AI is listening so it can write your plan. Tap AI to pause it.');try{sessionStorage.setItem('aq_ai_note','1')}catch{}}
    raw('chi',{});if(H.liveEvent)H.liveEvent('joined the call');
    // first one in: Marrow says hi in the chat so everyone knows it is listening
    setTimeout(()=>{if(inCall&&!peers.size&&!relay.size)mw.greet()},3200); // first one in: a one-line recap of what is still open
    setTimeout(()=>{if(inCall&&listenOn&&!peers.size&&!relay.size&&H.liveSummary)H.liveSummary('Meeting started. I\'m listening.\nWhen you\'re done, I\'ll turn it into a plan. Need something during the meeting? Type @marrow, like "@marrow summarize what we decided so far".')},2500);
  }
  function leave(tell=true){
    if(!inCall)return;
    if(rec.on())stopRec(true);
    inCall=false;mw.stop();
    // guests: invite them to keep this meeting (notes, plan, recording) in a free account
    if(tell&&!signedIn(AQ))setTimeout(()=>{try{AQ.toast('Keep this meeting? Sign up free to save the notes, plan and recording to your account.','Save it',()=>{try{window.mtrack&&mtrack('signup_click')}catch{}if(typeof window.go==='function')window.go('auth','signup')})}catch{}},1200);
    if(caps){caps.stop();caps=null}ccOn=false;listenOn=false;ui.setCC(false);ui.setListen(false);ui.clearCaptions();
    const offer=tell&&!summarized&&words()>=40&&H.liveSummary;
    if(tell)raw('cbye',{});
    peers.forEach(p=>p.close());peers.clear();
    relay.clear();players.forEach(p=>p.stop());players.clear();if(sender){sender.stop();sender=null}relayNote=false;ensureSender();views.forEach(v=>v.stop());views.clear();remoteScreens.clear();remoteState.clear();
    [local&&local.stream,screenTrack&&{getTracks:()=>[screenTrack]},camTrack&&{getTracks:()=>[camTrack]}].forEach(s=>{if(s)s.getTracks().forEach(t=>t.stop())});
    local=null;screenTrack=null;camTrack=null;ui.close();
    if(offer)ui.offerSummary(()=>summarize(true),()=>{transcript=[]});else transcript=[];
  }
  function recTitle(){try{const st=AQ.state();return (st.cur&&st.cur.title)||'Meeting'}catch{return 'Meeting'}}
  function startRec(){
    if(!inCall||rec.on())return;
    if(!rec.supported()){AQ.toast('This browser cannot record meetings. Try Chrome, Edge or Safari.');return}
    const streams=[local&&local.stream,...peerStreams.values()],nodes=[...players.values()].map(p=>p.node);
    if(!rec.start(streams,nodes)){AQ.toast('Could not start recording.');return}
    recId=newRecId();recRoom=roomOf(AQ);joinRec(AQ,recId,recRoom);
    recPrivate=false;
    ui.setRec(true);window.dispatchEvent(new CustomEvent('mw-rec',{detail:true}));raw('crec',{on:1,id:recId});if(H.liveEvent)H.liveEvent('started recording the meeting');
    if(signedIn(AQ))AQ.toast('Recording. It will be shared with everyone signed in to this meeting.','Keep it private',()=>{
      if(!rec.on())return;recPrivate=true;raw('crec',{on:1,id:recId,pv:1});AQ.toast('This recording will be private. Only you can play it. You can share it later from your dashboard.');
    });
    else AQ.toast('Recording the meeting audio. Sign in to save it to your account.');
    clearTimeout(recAuto);recAuto=setTimeout(()=>{if(rec.on()){stopRec(false);AQ.toast('Recording stopped after 2 hours.')}},rec.maxMs);
  }
  async function stopRec(quiet){
    if(!rec.on())return;clearTimeout(recAuto);ui.setRec(false);window.dispatchEvent(new CustomEvent('mw-rec',{detail:false}));raw('crec',{on:0});
    const priv=recPrivate,r=await rec.stop(recTitle(),recId,recRoom,priv),room=recRoom;recId='';recRoom='';recPrivate=false;
    if(r){
      if(H.liveEvent)H.liveEvent('saved a meeting recording');
      if(signedIn(AQ)&&room){
        AQ.toast(priv?'Saving the private recording to your account…':'Saving the recording to everyone\'s account…');
        const ok=await uploadRec(AQ,r,room);
        AQ.toast(ok?(priv?'Private recording saved to your account. Only you can play it.':'Recording saved to your account and shared with everyone signed in who was in the meeting.'):'Saved on this device. Could not upload it to your account right now.');
      }else AQ.toast('Recording saved on this device. Sign in to keep recordings in your account.');
      if(window.mwRecsChanged)window.mwRecsChanged();
    }
    else if(!quiet)AQ.toast('The recording was too short to save.');
  }
  const setVideo=()=>{peers.forEach(p=>{p.setTrack('video',camTrack).catch(()=>{});p.setTrack('screen',screenTrack).catch(()=>{})});ensureSender()};
  const api={
    toggleMic(){if(!local)return;local.audio.enabled=!local.audio.enabled;announce()},
    async toggleCam(){
      if(!inCall)return;
      if(camTrack){camTrack.stop();camTrack=null}
      else{try{const s=await navigator.mediaDevices.getUserMedia({video:{width:640,height:360}});camTrack=s.getVideoTracks()[0]}catch{AQ.toast('Could not start the camera.');return}}
      setVideo();showLocal();announce();
    },
    async toggleShare(){
      if(!inCall)return;
      if(screenTrack){screenTrack.stop();screenTrack=null;setVideo();showLocal();announce();return}
      try{const s=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15,max:20},width:{max:1920},height:{max:1080}},audio:false});screenTrack=s.getVideoTracks()[0];try{screenTrack.contentHint='detail'}catch{}}catch(e){if(!(e&&(e.name==='NotAllowedError'||e.name==='AbortError')))AQ.toast('Your browser could not share the screen.');return}
      screenTrack.onended=()=>{if(screenTrack){screenTrack=null;setVideo();showLocal();announce()}};
      setVideo();showLocal();announce();if(H.liveEvent)H.liveEvent('shared their screen');
    },
    toggleCaptions(){
      if(!inCall)return;
      ccOn=!ccOn;ui.setCC(ccOn);
      if(ccOn){if(!listenOn){listenOn=true;ui.setListen(true);startCaps()}}
      else ui.clearCaptions();
    },
    toggleListen(){
      if(!inCall)return;
      if(listenOn){listenOn=false;ui.setListen(false);if(caps){caps.stop();caps=null}AQ.toast('Marrow AI paused. It is not hearing you now.')}
      else{listenOn=true;ui.setListen(true);startCaps();AQ.toast('Marrow AI is listening again.')}
    },
    toggleRec(){if(rec.on())stopRec(false);else startRec()},
    marrowAsk:q=>mw.ask(q),marrowVoice:on=>mw.setVoice(on),marrowWatch:on=>mw.setWatch(on),
    summarize:()=>summarize(false),
    leave:()=>leave(true)
  };
  function showLocal(){const m=me(),v=camTrack;ui.setLocal(myKey(),m.name,m.color,v?new MediaStream([v]):local.stream);ui.setState(myKey(),state());ui.setScreen(myKey(),m.name+' (you)',m.color,screenTrack?new MediaStream([screenTrack]):null)}
  ui=createUI(AQ,api);
  mw=MARROW_IN_CALL?createMarrow(AQ,Object.assign({tile:ui.marrow},mwOpts)):createMarrowOff();
  // the assistant (chat / @marrow) tells the call what Marrow said and when it is thinking, so every tile shows it and speaks it
  H.callActiveNow=()=>inCall;
  H.marrowSay=(t,opt)=>{if(inCall)mw.say(t,opt)};H.marrowThinking=on=>{if(inCall)mw.thinking(on)};
  return {
    join,leave,inCall:()=>inCall,recOn:()=>rec.on(),toggleRec:()=>api.toggleRec(),
    onMessage(p,who){
      const k=p.k;
      if(k==='chi'){if(inCall){raw('chere',{to:who.id});maybeOffer(who);if(rec.on())setTimeout(()=>raw('crec',recPrivate?{on:1,id:recId,pv:1}:{on:1,id:recId}),800)}}
      else if(k==='chere'){if(p.to===myKey())maybeOffer(who)}
      else if(k==='sig'){
        if(p.to!==myKey()||!inCall||relay.has(who.id))return;
        const d=cleanSig(p.d);if(!d)return;
        const peer=connectTo(who);peer.onSignal(d).catch(()=>{});
        if(d.t==='offer')announce(who.id);
      }
      else if(k==='cstate'){if(p.to&&p.to!==myKey())return;remoteSigned.set(who.id,p.si===1);if(inCall&&(p.op===1||p.op===0))remoteOpus.set(who.id,p.op===1);if(inCall&&(peers.has(who.id)||relay.has(who.id))){const st={mic:p.mic!==false,cam:!!p.cam,share:!!p.share};remoteState.set(who.id,st);ui.setState(who.id,st);ui.setScreen(who.id,who.name,who.color,st.share?remoteScreens.get(who.id)||null:null)}}
      else if(k==='cap'){
        if(!inCall||typeof p.t!=='string')return;
        const t=clip(p.t,300).trim();if(!t)return;
        if(ccOn)ui.setCaption(who.id,who.name,who.color,t,p.fin===1);
        mw.hear();
        if(p.fin===1){addLine(who.id,who.name,who.color,t);mw.onLine(who.name,t,false)}
      }
      else if(k==='mrw'){mw.onRemote(p)}
      else if(k==='crelay'){if(p.to===myKey())goRelay(who.id,false)}
      else if(k==='vf'){if(inCall&&relay.has(who.id)&&(p.s===0||p.s===1)){view(who.id,p.s).push(p.d);if(p.s===1){const st=remoteState.get(who.id);if(st&&st.share)ui.setScreen(who.id,who.name,who.color,remoteScreens.get(who.id))}}}
      else if(k==='aud'){if(inCall&&relay.has(who.id)){const pl=players.get(who.id);if(pl)pl.push(p.d,p.c==='o'?'o':'m')}}
      else if(k==='crec'){if(inCall){ui.setRemoteRec(who.id,p.on===1);if(p.on===1&&isRecId(p.id))joinRec(AQ,p.id,roomOf(AQ));if(p.on!==1&&window.mwRecsChanged)setTimeout(window.mwRecsChanged,8000);AQ.toast(who.name+(p.on===1?(p.pv===1?' is recording this meeting privately. Only they can play it.':' started recording this meeting.'+(signedIn(AQ)?' You\'ll get a copy in your account.':' Sign in to get a copy in your account.')):' stopped recording.'))}}
      else if(k==='cbye')drop(who.id);
    }
  };
}
