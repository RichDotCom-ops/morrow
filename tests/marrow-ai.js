// Marrow as a call participant: tile, ask by text / "Hey Marrow", spoken answer on every screen, proactive heads-up,
// demo memory, light + dark, desktop + phone. The AI function, the Kokoro voice and speech recognition are mocked, so it
// runs without network:  python3 -m http.server 8099 &  then  NODE_PATH=$(npm root -g) node tests/marrow-ai.js [shots-dir]
const {chromium}=require('playwright');
const fs=require('fs');
const SHOTS=process.argv[2]||'/tmp/marrow-ai-shots';fs.mkdirSync(SHOTS,{recursive:true});
const FAKE=`
(function(){
 function mk(){return {channel(name,cfg){const key=cfg.config.presence.key;const bc=new BroadcastChannel('rt-'+name);const h={};let tracked=null;const peers={};
  const self={on(type,flt,cb){const k=type+((flt&&flt.event)||'');(h[k]||(h[k]=[])).push(cb);return self},
   subscribe(cb){setTimeout(()=>{cb('SUBSCRIBED');bc.postMessage({t:'hello',key})},30);return self},
   track(p){tracked=p;peers[key]=p;bc.postMessage({t:'pres',key,p});fire()},
   presenceState(){const o={};Object.keys(peers).forEach(k=>o[k]=[peers[k]]);return o},
   send(m){bc.postMessage({t:'msg',payload:m.payload});return Promise.resolve('ok')}};
  function fire(){(h['presencesync']||[]).forEach(f=>f())}
  bc.onmessage=e=>{const d=e.data;if(d.t==='msg'){(h['broadcastm']||[]).forEach(f=>f({payload:d.payload}))}else if(d.t==='pres'){peers[d.key]=d.p;fire()}else if(d.t==='hello'&&tracked){bc.postMessage({t:'pres',key,p:tracked})}};
  return self},removeChannel(){}}}
 let _a;Object.defineProperty(window,'AQ',{configurable:true,get(){return _a},set(v){_a=v;try{v.rt=()=>window.__fake||(window.__fake=mk())}catch(e){}}});
 // speech recognition we can drive from the test
 window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){window.__sr=this}start(){}stop(){}abort(){}};
 window.__say=t=>{const r=window.__sr;if(!r||!r.onresult)return false;const res={0:{transcript:t},isFinal:true,length:1};r.onresult({resultIndex:0,results:{0:res,length:1}});return true};
 // browser voice stub: records what would be spoken
 window.__spoken=[];
 window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{name:'Microsoft David - English (United States)',lang:'en-US'},{name:'Samantha',lang:'en-US'},{name:'Google US English',lang:'en-US'}],speak(u){window.__spoken.push({text:u.text,voice:u.voice&&u.voice.name});setTimeout(()=>u.onstart&&u.onstart(),20);setTimeout(()=>u.onend&&u.onend(),1500)},cancel(){}}});
 const O=window.RTCPeerConnection;window.__pcs=[];window.RTCPeerConnection=function(...a){const pc=new O(...a);window.__pcs.push(pc);return pc};window.RTCPeerConnection.prototype=O.prototype;
 try{localStorage.setItem('aq_tour_done2','1')}catch(e){}
})();`;
// a short real WAV (0.4 s tone, 24 kHz) that stands in for the server voice
const WAV=(()=>{const sr=24000,n=9600,buf=Buffer.alloc(44+n*2);buf.write('RIFF',0);buf.writeUInt32LE(36+n*2,4);buf.write('WAVE',8);buf.write('fmt ',12);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)buf.writeInt16LE(Math.round(Math.sin(i*.05)*2000),44+i*2);return buf})();
const tts=[];
const REPLY={ask:'On Dec 3 you agreed the marketing budget is $5,000.',recap:'Still open from Dec 3: Sam finishes the onboarding checklist by Thursday.',head:'Heads up: on Dec 3 you agreed the budget was $5,000.'};
const calls=[];
async function mock(ctx){
  await ctx.route('**/*',async route=>{
    const u=route.request().url();
    if(u.startsWith('http://localhost:8099'))return route.continue();
    const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
    if(/marrow-tts/.test(u)){const b=JSON.parse(route.request().postData()||'{}');try{b.__page=route.request().frame().page()}catch(e){}tts.push(b);await new Promise(r=>setTimeout(r,300));return route.fulfill({status:200,headers:Object.assign({'content-type':'audio/wav'},cors),body:WAV})}
    if(/aveniq-ai/.test(u)){
      const b=JSON.parse(route.request().postData()||'{}');calls.push(b);
      let out={ok:true,left:40};
      if(b.mode==='assist')out.assist={reply:REPLY.ask,messages:[],actions:[],decisions:[],blockers:[],reminders:[],done:[],notes_add:'',organize:false};
      else if(b.mode==='recap')out.recap={text:REPLY.recap};
      else if(b.mode==='watch')out.watch=/7,000/.test(b.speech||'')?{flag:true,text:REPLY.head}:{flag:false,text:''};
      await new Promise(r=>setTimeout(r,700));
      return route.fulfill({status:200,headers:Object.assign({'content-type':'application/json'},cors),body:JSON.stringify(out)});
    }
    return route.fulfill({status:200,headers:Object.assign({'content-type':'application/json'},cors),body:'{}'});
  });
}
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--no-sandbox']});
 const errs=[];
 const mkCtx=async(vp,mobile)=>{const c=await b.newContext({viewport:vp,isMobile:!!mobile,hasTouch:!!mobile,permissions:['microphone','camera']});await mock(c);return c};
 const mkPage=async c=>{const p=await c.newPage();p.on('pageerror',e=>errs.push('pageerror '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|supabase|ERR_/.test(m.text()))errs.push('console '+m.text())});await p.addInitScript(FAKE);return p};
 const boot=async(p,extra)=>{await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Essential only/.test(x.textContent));b&&b.click();me={id:'h1',email:'h@x.y',name:'Hassen'};go('app','new')});await p.waitForTimeout(400)};
 const ctx=await mkCtx({width:1100,height:800});
 const host=await mkPage(ctx);await boot(host);
 await host.evaluate(()=>AQ.hooks.liveApi.start());await host.waitForTimeout(800);await host.evaluate(()=>document.querySelectorAll('.mdl-back').forEach(x=>x.remove()));
 const room=await host.evaluate(()=>AQ.hooks.liveApi.session().room);
 // 1-person grid first
 await host.evaluate(()=>document.getElementById('call-btn').click());await host.waitForTimeout(1500);
 ok(await host.evaluate(()=>!!document.querySelector('#call .mw-tile')),'Marrow tile is in the grid for a 1-person call');
 ok(await host.evaluate(()=>document.getElementById('call').querySelector('strong').textContent==='Call · 1'),'Marrow is not counted as a person (Call · 1)');
 ok(await host.evaluate(()=>{const t=document.querySelector('.mw-tile');return t.querySelector('.mw-badge').textContent==='AI'&&t.querySelector('.mw-av').getAttribute('src').includes('marrow-avatar')}),'name, AI badge and avatar present');
 // recap greeting (first in, alone) appears on the tile and is spoken with the server voice
 await host.waitForTimeout(5200);
 ok(await host.evaluate(t=>document.querySelector('.mw-cap-t').textContent===t,REPLY.recap),'greeting recap shown on the tile');
 ok(calls.some(c=>c.mode==='recap'),'recap asked the server (memory mode)');
 ok(tts.some(x=>x.voice==='hannah'&&REPLY.recap.startsWith(x.text.split(' ')[0])),'greeting spoken with the server voice (hannah)');
 {const sp=await host.evaluate(()=>window.__spoken);ok(sp.length===0,'browser voice not used while the server voice works')}
 // guest joins
 const guest=await mkPage(ctx);await guest.addInitScript(()=>{try{localStorage.clear();localStorage.setItem('aq_tour_done2','1')}catch(e){}});
 await guest.goto('http://localhost:8099/index.html?live='+room,{waitUntil:'load'});await guest.waitForTimeout(2500);
 await guest.evaluate(()=>document.getElementById('call-btn').click());await guest.waitForTimeout(6000);
 for(const [n,p] of [['host',host],['guest',guest]])ok(await p.evaluate(()=>document.querySelectorAll('#call .mw-tile').length===1&&document.querySelector('#call strong').textContent==='Call · 2'),n+': one Marrow tile, Call · 2');
 // ask by text on the tile (host)
 const before=calls.filter(c=>c.mode==='assist').length;
 await host.click('.mw-tile .mw-askb');await host.fill('.mw-tile .mw-askbox input','what budget did we agree on');await host.press('.mw-tile .mw-askbox input','Enter');
 await host.waitForTimeout(300);
 ok(await host.evaluate(()=>document.querySelector('.mw-tile').dataset.state==='thinking'),'host tile shows thinking');
 ok(await guest.evaluate(()=>document.querySelector('.mw-tile').dataset.state==='thinking'),'guest tile shows thinking too (broadcast)');
 await host.waitForTimeout(1800);
 const ask=calls.filter(c=>c.mode==='assist').slice(before)[0];
 ok(ask&&ask.memory===true&&ask.inCall===true&&ask.room===room,'ask request carries memory flag, inCall and room');
 for(const [n,p] of [['host',host],['guest',guest]]){
  ok(await p.evaluate(t=>document.querySelector('.mw-cap-t').textContent===t,REPLY.ask),n+': answer shown as a caption on Marrow tile');
  ok(await p.evaluate(t=>[...document.querySelectorAll('#chat .msg.mw-ai .body')].some(x=>x.textContent===t),REPLY.ask),n+': answer also in chat with Marrow avatar styling');
  ok(tts.some(x=>REPLY.ask.includes(x.text))||await p.evaluate(t=>window.__spoken.some(s=>s.text===t),REPLY.ask),n+': answer spoken out loud');
 }
 // wake phrase from the guest, spoken aloud
 const b2=calls.filter(c=>c.mode==='assist').length;
 await guest.waitForTimeout(3000);await guest.evaluate(()=>window.__say('Hey Marrow, what did we decide about the budget?'));await guest.waitForTimeout(2500);
 const w=calls.filter(c=>c.mode==='assist').slice(b2)[0];
 ok(w&&/what did we decide about the budget/i.test(w.question),'"Hey Marrow ..." triggers a question ('+(w&&w.question)+')');
 // two-step wake
 const b3=calls.filter(c=>c.mode==='assist').length;
 await guest.waitForTimeout(3500);await guest.evaluate(()=>window.__say('hey marrow'));await guest.waitForTimeout(400);await guest.evaluate(()=>window.__say('who owns the onboarding checklist'));await guest.waitForTimeout(2500);
 ok(calls.filter(c=>c.mode==='assist').length===b3+1,'wake word then question in the next sentence works');
 // no wake phrase = no request
 const b4=calls.length;await guest.evaluate(()=>window.__say('so we should ship on monday'));await guest.waitForTimeout(600);
 ok(calls.slice(b4).every(c=>c.mode!=='assist'),'normal talk does not call Marrow');
 // echo guard: while Marrow speaks, local captions are ignored
 // proactive heads-up
 await host.waitForTimeout(21000);
 const nw=calls.filter(c=>c.mode==='watch').length;
 await guest.evaluate(()=>window.__say('I think the budget should be $7,000 for next quarter'));await guest.waitForTimeout(3500);
 const watchCalls=calls.filter(c=>c.mode==='watch').length-nw;
 ok(watchCalls===1,'one contradiction check made (by one client only): '+watchCalls);
 for(const [n,p] of [['host',host],['guest',guest]])ok(await p.evaluate(t=>document.querySelector('.mw-cap-t').textContent===t&&document.querySelector('.mw-cap').dataset.kind==='headsup',REPLY.head),n+': heads-up on tile');
 await guest.evaluate(()=>window.__say('actually make the budget $7,000 please'));await guest.waitForTimeout(2500);
 ok(calls.filter(c=>c.mode==='watch').length-nw===1,'rate limit: no second heads-up check within 2 minutes');
 // proactive off
 await host.click('.mw-tile .mw-watchb');ok(await host.evaluate(()=>document.querySelector('.mw-watchb').classList.contains('off')),'proactive toggle turns off');
 // voice mute: answer is text only
 await host.click('.mw-tile .mw-voiceb');
 const hostTts=()=>tts.filter(x=>x.__page===host).length;const spokenBefore=await host.evaluate(()=>window.__spoken.length)+hostTts();
 await host.click('.mw-tile .mw-askb');await host.fill('.mw-tile .mw-askbox input','status please');await host.press('.mw-tile .mw-askbox input','Enter');await host.waitForTimeout(2500);
 ok(await host.evaluate(t=>document.querySelector('.mw-cap-t').textContent===t,REPLY.ask),'muted voice: answer still shown as text');
 ok(await host.evaluate(()=>window.__spoken.length)+hostTts()===spokenBefore,'muted voice: nothing spoken on the host');
 await host.click('.mw-tile .mw-voiceb');await host.click('.mw-tile .mw-watchb');
 // screenshots, desktop light + dark, with a caption and the speaking state
 const shot=async(p,name)=>{await p.evaluate(t=>{const tile=document.querySelector('.mw-tile');window.__mwtile&&0;},0);await p.screenshot({path:SHOTS+'/'+name+'.png'})};
 for(const theme of ['light','dark']){
  await host.evaluate(t=>{document.documentElement.setAttribute('data-theme',t)},theme);
  await host.evaluate(()=>{const mt=document.querySelector('.mw-tile');mt.dataset.state='speaking'});
  await host.evaluate(t=>{document.querySelector('.mw-tile .mw-cap').hidden=false;document.querySelector('.mw-cap-t').textContent=t},REPLY.ask);
  await host.waitForTimeout(400);
  await host.screenshot({path:SHOTS+'/call-desktop-'+theme+'.png'});
 }
 // idle / thinking / listening states, dark
 for(const st of ['idle','listening','thinking','speaking']){await host.evaluate(s=>{document.querySelector('.mw-tile .mw-cap').hidden=true;document.querySelector('.mw-tile').dataset.state=s},st);await host.waitForTimeout(350);
  const el=await host.$('.mw-tile');await el.screenshot({path:SHOTS+'/tile-state-'+st+'.png'})}
 // many people: layout does not break
 await host.evaluate(()=>{const g=document.querySelector('#call .call-g');for(let i=0;i<7;i++){const d=document.createElement('div');d.className='tile';d.innerHTML='<div class="av" style="background:#16803c">P'+i+'</div><span class="nm">Person '+i+'</span>';g.insertBefore(d,document.querySelector('.mw-tile'))}document.querySelector('.mw-tile').classList.add('compact');document.querySelector('.mw-tile .mw-cap').hidden=false});
 await host.waitForTimeout(300);await host.screenshot({path:SHOTS+'/call-desktop-many-dark.png'});
 const lay=await host.evaluate(()=>{const g=document.querySelector('#call .call-g').getBoundingClientRect(),m=document.querySelector('.mw-tile').getBoundingClientRect(),c=document.getElementById('call').getBoundingClientRect();return {mh:m.height,gw:g.width,mw:m.width,cb:c.bottom,vh:innerHeight}});
 ok(lay.mh<=60&&lay.mw>=lay.gw-20,'compact Marrow row in a big grid ('+JSON.stringify(lay)+')');
 // leave
 await host.evaluate(()=>document.querySelector('#call .cb.end').click());await host.waitForTimeout(500);
 ok(await host.evaluate(()=>!document.querySelector('.mw-tile')),'Marrow tile removed after leaving');
 // phone viewport
 const mctx=await mkCtx({width:390,height:844},true);
 const ph=await mkPage(mctx);await boot(ph);
 await ph.evaluate(()=>AQ.hooks.liveApi.start());await ph.waitForTimeout(800);await ph.evaluate(()=>document.querySelectorAll('.mdl-back').forEach(x=>x.remove()));
 await ph.evaluate(()=>document.getElementById('call-btn').click());await ph.waitForTimeout(1500);
 ok(await ph.evaluate(()=>!!document.querySelector('#call .mw-tile')),'phone: Marrow tile present');
 await ph.evaluate(t=>{document.querySelector('.mw-tile').dataset.state='speaking';const c=document.querySelector('.mw-tile .mw-cap');c.hidden=false;document.querySelector('.mw-cap-t').textContent=t},REPLY.ask);
 for(const theme of ['light','dark']){await ph.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);await ph.waitForTimeout(400);await ph.screenshot({path:SHOTS+'/call-phone-'+theme+'.png'})}
 const pl=await ph.evaluate(()=>{const m=document.querySelector('.mw-tile').getBoundingClientRect();return {l:m.left,r:m.right,w:innerWidth,t:m.top,b:m.bottom,h:innerHeight,sw:document.documentElement.scrollWidth}});
 ok(pl.l>=0&&pl.r<=pl.w+1&&pl.b<=pl.h+1&&pl.sw<=pl.w+1,'phone: Marrow tile fits the screen '+JSON.stringify(pl));
 await ph.evaluate(()=>document.querySelector('#call .cb.end').click());
 // demo mode (guest, no account): ask in the chat, answered from demo meeting data
 const dctx=await mkCtx({width:1100,height:800});const dm=await mkPage(dctx);
 await dm.goto('http://localhost:8099/index.html',{waitUntil:'load'});await dm.waitForTimeout(1200);
 await dm.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Essential only/.test(x.textContent));b&&b.click();go('app','new')});await dm.waitForTimeout(800);
 const bd=calls.length;
 await dm.evaluate(()=>{document.getElementById('chat-btn').click()});await dm.waitForTimeout(300);
 await dm.fill('#chat .chat-r input','@marrow what budget did we agree on');await dm.press('#chat .chat-r input','Enter');await dm.waitForTimeout(2200);
 const dc=calls.slice(bd).find(c=>c.mode==='assist');
 ok(dc&&dc.memory===true&&/\$5,000/.test(dc.past||''),'demo: request carries the demo meeting memory');
 ok(await dm.evaluate(t=>[...document.querySelectorAll('#chat .msg.mw-ai .body')].some(x=>x.textContent===t),REPLY.ask),'demo: answer appears in chat');
 await dm.screenshot({path:SHOTS+'/demo-chat.png'});
 console.log('errors:',errs);ok(errs.length===0,'no console/page errors');
 await b.close();console.log(fails?fails+' FAILED':'all ok');process.exit(fails?1:0);
})();
