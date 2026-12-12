import {createMarrowTile} from './marrow-tile.js';
import {MARROW_IN_CALL} from './marrow.js';
// The floating call window: one tile per person, plus mic / camera / share / leave buttons.
const P={
  mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  micoff:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3M3 3l18 18"/>',
  cam:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  camoff:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3zM3 3l18 18"/>',
  screen:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  cc:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 10.5a2 2 0 100 3M17 10.5a2 2 0 100 3"/>',
  sum:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h5"/>',
  float:'<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="12" width="7" height="6" rx="1"/>',
  split:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M13 4v16"/>',
  full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  end:'<path d="M3 12c5-4 13-4 18 0l-2 3-4-1.5v-2.5a10 10 0 00-6 0v2.5L5 15z"/>',
  min:'<path d="M6 15l6-6 6 6"/>',
  max:'<path d="M6 9l6 6 6-6"/>'
};
const ico=n=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="#"/>${P[n]}</svg>`.replace('<use href="#"/>','');
export function createUI(AQ,api){
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const box=el('div','');box.id='call';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Call');
  const head=el('div','call-h'),title=el('strong','','Meeting');
  const modes=el('div','call-m');
  const MODE_KEY='aq_callmode';let mode='float';
  try{const m=sessionStorage.getItem(MODE_KEY);if(m==='split'||m==='full')mode=m}catch{}
  const mbtn={};
  [['float','Floating window'],['split','Side by side with your canvas'],['full','Full screen']].forEach(([m,tip])=>{
    const b=el('button','cm');b.type='button';b.title=tip;b.setAttribute('aria-label',tip);b.innerHTML=ico(m);b.onclick=()=>setMode(m);mbtn[m]=b;modes.append(b);
  });
  const tools=el('div','call-m');
  const ccb=el('button','cm cc');ccb.type='button';ccb.title='Captions (CC)';ccb.setAttribute('aria-label','Captions');ccb.setAttribute('aria-pressed','false');ccb.innerHTML=ico('cc')+'<span>CC</span>';ccb.onclick=()=>api.toggleCaptions();
  const sumb=el('button','cm sm2');sumb.type='button';sumb.title='Summarize the call with AI and post it to the chat';sumb.setAttribute('aria-label','Summarize call');sumb.innerHTML=ico('sum')+'<span>Summarize</span>';sumb.onclick=()=>api.summarize();
  const chb=el('button','cm');chb.type='button';chb.title='Open the chat';chb.setAttribute('aria-label','Chat');chb.innerHTML='<svg class="i"><use href="#i-chat"/></svg><span>Chat</span>';
  chb.onclick=()=>{const b=document.getElementById('chat-btn');if(b)b.click()};
  const aib=el('button','cm ai-l');aib.type='button';aib.title='Marrow AI listens to the meeting so it can write the plan. Tap to pause.';aib.setAttribute('aria-label','Marrow AI listening');aib.setAttribute('aria-pressed','false');aib.innerHTML='<i class="ai-dot" aria-hidden="true"></i><span>AI</span>';aib.onclick=()=>api.toggleListen();
  const recb=el('button','cm rec-b');recb.type='button';recb.title='Record the meeting audio (saved in this browser)';recb.setAttribute('aria-label','Record meeting');recb.setAttribute('aria-pressed','false');recb.innerHTML='<i class="rec-dot" aria-hidden="true"></i><span>Rec</span>';recb.onclick=()=>api.toggleRec();
  const recOthers=new Set();
  tools.append(aib,recb,ccb,sumb,chb);
  // collapse: shrink the meeting to a small bar so the document gets the whole screen (the call keeps going)
  let mini=false;try{mini=sessionStorage.getItem('aq_callmini')==='1'}catch{}
  const minb=el('button','cm cmin');minb.type='button';
  const setMini=on=>{mini=on;try{sessionStorage.setItem('aq_callmini',on?'1':'0')}catch{}
apply()};
  minb.onclick=e=>{e.stopPropagation();setMini(!mini)};
  modes.append(minb);
  head.append(title,tools,modes);
  // tap the collapsed bar's title to open it again (but not right after dragging it)
  let dragMoved=false;
  title.style.cursor='pointer';title.onclick=()=>{if(dragMoved){dragMoved=false;return}if(mini)setMini(false)};
  // the collapsed bar can be dragged anywhere on screen; its spot is remembered for this tab
  const POS_KEY='aq_callpos';
  const placeMini=()=>{
    const st=box.style;let pos=null;try{pos=JSON.parse(sessionStorage.getItem(POS_KEY)||'null')}catch{}
    if(!mini||!pos){['inset','left','top','right','bottom'].forEach(k=>st.removeProperty(k));return}
    const w=box.offsetWidth||220,h=box.offsetHeight||56;
    const x=Math.max(6,Math.min(pos.x,window.innerWidth-w-6)),y=Math.max(6,Math.min(pos.y,window.innerHeight-h-6));
    st.setProperty('inset','auto','important');st.setProperty('right','auto','important');st.setProperty('bottom','auto','important');
    st.setProperty('left',x+'px','important');st.setProperty('top',y+'px','important');
  };
  box.addEventListener('pointerdown',e=>{
    if(!mini||e.button>0||e.target.closest('button'))return;
    const r=box.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top,sx=e.clientX,sy=e.clientY;let moving=false;
    const move=ev=>{
      if(!moving&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<6)return;
      moving=true;dragMoved=true;box.classList.add('dragging');
      try{sessionStorage.setItem(POS_KEY,JSON.stringify({x:ev.clientX-ox,y:ev.clientY-oy}))}catch{}placeMini();
    };
    const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);box.classList.remove('dragging');if(!moving)dragMoved=false;else setTimeout(()=>{dragMoved=false},250)};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  });
  window.addEventListener('resize',()=>{if(mini)placeMini()});
  // resize: drag the panel's edge (side-by-side: left edge sets its width; floating: right edge)
  const grip=el('div','call-grip');grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');grip.setAttribute('aria-label','Resize the meeting panel');grip.tabIndex=0;grip.title='Drag to resize';
  const W_KEY='aq_callw',FW_KEY='aq_callfw';
  const clampW=w=>Math.round(Math.max(300,Math.min(w,window.innerWidth*.7)));
  const clampF=w=>Math.round(Math.max(280,Math.min(w,window.innerWidth-24)));
  function setW(w,save){
    if(mode==='split'){w=clampW(w);document.body.style.setProperty('--callw',w+'px');if(save)try{localStorage.setItem(W_KEY,w)}catch{}}
    else if(mode==='float'){w=clampF(w);box.style.setProperty('--callfw',w+'px');if(save)try{localStorage.setItem(FW_KEY,w)}catch{}}
  }
  function loadW(){
    let w=0,f=0;try{w=+localStorage.getItem(W_KEY)||0;f=+localStorage.getItem(FW_KEY)||0}catch{}
    if(w)document.body.style.setProperty('--callw',clampW(w)+'px');else document.body.style.removeProperty('--callw');
    if(f)box.style.setProperty('--callfw',clampF(f)+'px');
  }
  grip.addEventListener('pointerdown',e=>{
    if(mode==='full'||mini)return;e.preventDefault();grip.setPointerCapture(e.pointerId);box.classList.add('resizing');
    const r=box.getBoundingClientRect();
    const move=ev=>setW(mode==='split'?window.innerWidth-ev.clientX:ev.clientX-r.left,false);
    const up=ev=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',up);grip.removeEventListener('pointercancel',up);box.classList.remove('resizing');setW(box.getBoundingClientRect().width,true);window.dispatchEvent(new Event('resize'))};
    grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',up);grip.addEventListener('pointercancel',up);
  });
  grip.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const w=box.getBoundingClientRect().width,d=e.key==='ArrowLeft'?40:-40;setW(mode==='split'?w+d:w-d,true)});
  grip.addEventListener('dblclick',()=>{try{localStorage.removeItem(mode==='split'?W_KEY:FW_KEY)}catch{}if(mode==='split')document.body.style.removeProperty('--callw');else box.style.removeProperty('--callfw')});
  const wide=()=>window.matchMedia('(min-width:901px)').matches;
  function setMode(m,fromFs){
    if(m==='split'&&!wide())m='full'; // phones have no room for two columns
    const wasFull=mode==='full';
    mode=m;try{sessionStorage.setItem(MODE_KEY,m)}catch{}
    if(mini&&!fromFs){mini=false;try{sessionStorage.setItem('aq_callmini','0')}catch{}}
    apply();
    if(!fromFs){
      if(m==='full'&&box.requestFullscreen&&!document.fullscreenElement)box.requestFullscreen().catch(()=>{});
      else if(wasFull&&m!=='full'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    }
  }
  function apply(){
    const on=!box.hidden;
    box.classList.remove('m-float','m-split','m-full');box.classList.add('m-'+mode);
    box.classList.toggle('mini',mini);
    {minb.innerHTML=ico(mini?'max':'min');const tip=mini?'Expand the meeting panel':'Collapse the meeting panel';minb.title=tip;minb.setAttribute('aria-label',tip);minb.setAttribute('aria-expanded',mini?'false':'true')}
    document.body.classList.toggle('call-split',on&&mode==='split'&&!mini);
    document.body.classList.toggle('call-full',on&&mode==='full'&&!mini);
    document.body.classList.toggle('call-mini',on&&mini);
    placeMini();
    if(on&&mini&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    Object.keys(mbtn).forEach(k=>{mbtn[k].classList.toggle('on',k===mode);mbtn[k].setAttribute('aria-pressed',k===mode?'true':'false')});
    mbtn.split.hidden=!wide();
  }
  let scrFsOwn=false; // true while a shared screen (not the whole call) is in the browser's full screen
  document.addEventListener('fullscreenchange',()=>{if(scrFsOwn||document.body.classList.contains('scr-max-open'))return;if(!document.fullscreenElement&&mode==='full'&&!box.hidden)setMode('float',true)});
  document.addEventListener('keydown',e=>{if(document.body.classList.contains('scr-max-open'))return;if(e.key==='Escape'&&!box.hidden&&mode==='full'&&!document.fullscreenElement)setMode('float',true)});
  window.addEventListener('resize',()=>{if(!box.hidden){if(mode==='split'&&!wide())setMode('full');else apply()}});
  const grid=el('div','call-g');
  const bar=el('div','call-b');
  const mk=(n,tip,fn)=>{const b=el('button','cb');b.title=tip;b.innerHTML=ico(n);b.onclick=fn;return b};
  const mic=mk('mic','Mute / unmute',()=>api.toggleMic()),cam=mk('cam','Camera on / off',()=>api.toggleCam());
  const share=mk('screen','Share your screen',()=>api.toggleShare()),end=mk('end','Leave the call',()=>api.leave());
  end.classList.add('end');
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia))share.hidden=true; // phones can't share their screen
  bar.append(mic,cam,share,end);const ccBox=el('div','call-cc');ccBox.setAttribute('aria-live','polite');ccBox.hidden=true;
  box.append(grip,head,grid,ccBox,bar);document.body.appendChild(box);
  loadW();
  const tiles=new Map();
  // Marrow's own tile: always the last one in the grid, never counted as a person
  const mt=createMarrowTile(AQ,{onAsk:q=>api.marrowAsk&&api.marrowAsk(q),onVoice:on=>api.marrowVoice&&api.marrowVoice(on),onWatch:on=>api.marrowWatch&&api.marrowWatch(on)});
  // captions: one line per speaker, fading after a few seconds of quiet
  const capLines=new Map();let ccShow=false;
  function setCaption(id,name,color,text,fin){
    if(!ccShow)return;
    let c=capLines.get(id);
    if(!c){const row=el('div','cl'),nm=el('b','',name),tx=el('span');nm.style.color=color||'#9be3b0';row.append(nm,tx);ccBox.appendChild(row);c={row,tx,t:0};capLines.set(id,c);
      while(capLines.size>3){const k=capLines.keys().next().value,o=capLines.get(k);o.row.remove();capLines.delete(k)}}
    c.tx.textContent=text;c.row.classList.toggle('int',!fin);ccBox.hidden=false;
    clearTimeout(c.t);c.t=setTimeout(()=>{c.row.remove();capLines.delete(id);if(!capLines.size)ccBox.hidden=true},fin?5500:9000);
  }
  function clearCaptions(){capLines.forEach(c=>{clearTimeout(c.t);c.row.remove()});capLines.clear();ccBox.hidden=true}
  function setRec(on){recb.classList.toggle('on',on);recb.setAttribute('aria-pressed',on?'true':'false');recb.querySelector('span').textContent=on?'Stop':'Rec';recb.title=on?'Stop and save the recording':'Record the meeting audio (saved in this browser)';box.classList.toggle('recording',on||recOthers.size>0)}
  function setRemoteRec(id,on){if(on)recOthers.add(id);else recOthers.delete(id);box.classList.toggle('recording',recb.classList.contains('on')||recOthers.size>0)}
  function setListen(on){aib.classList.toggle('on',on);aib.setAttribute('aria-pressed',on?'true':'false');aib.title=on?'Marrow AI is listening. Tap to pause.':'Marrow AI is paused. Tap to let it listen.'}
  function setCC(on){ccShow=on;ccb.classList.toggle('on',on);ccb.setAttribute('aria-pressed',on?'true':'false');if(!on)clearCaptions()}
  function summaryBusy(b){sumb.disabled=b;sumb.classList.toggle('busy',b);sumb.querySelector('span').textContent=b?'Summarizing…':'Summarize'}
  let offerEl=null;
  function offerSummary(yes,no){
    if(offerEl)offerEl.remove();
    const d=el('div','call-offer');d.setAttribute('role','alertdialog');
    d.append(el('p','','Call ended. Post an AI summary of it to the chat?'));
    const a=el('div','acts'),y=el('button','btn sm','Summarize'),n=el('button','btn ghost sm','No thanks');
    const done=f=>{d.remove();offerEl=null;f()};
    y.onclick=()=>done(yes);n.onclick=()=>done(no);a.append(y,n);d.append(a);document.body.appendChild(d);offerEl=d;
    setTimeout(()=>{if(offerEl===d)done(no)},45000);
  }
  function tile(id,name,color,muted){
    let t=tiles.get(id);if(t)return t;
    const root=el('div','tile'),v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.muted=true;
    const av=el('div','av',(name||'?').trim().charAt(0).toUpperCase());av.style.background=color||'#16803c';
    try{const w=AQ.hooks.liveWho&&AQ.hooks.liveWho(),p=w&&w.people.find(x=>x.id===id);if(p&&p.icon&&window.mwPaintAvatar)window.mwPaintAvatar(av,p.icon,name,color)}catch{}
    const nm=el('span','nm',name||'Guest'),flag=el('span','fl'),conn=el('span','cn');conn.style.cssText='position:absolute;left:8px;top:8px;font:600 11px Geist,Inter,sans-serif;background:rgba(0,0,0,.6);color:#fff;border-radius:99px;padding:3px 8px;z-index:2';conn.hidden=true;
    const au=document.createElement('audio');au.autoplay=true;if(muted)au.muted=true;
    root.append(v,au,av,nm,flag,conn);if(mt.el.parentNode===grid)grid.insertBefore(root,mt.el);else grid.appendChild(root);
    root.title='Click to spotlight';root.onclick=()=>{if(!root.classList.contains('scr-max'))root.classList.toggle('spot')};
    t={root,v,au,av,nm,flag,conn};tiles.set(id,t);count();return t;
  }
  const pending=new Set();
  const unlock=el('button','tap','Tap to turn on sound');unlock.type='button';unlock.hidden=true;
  unlock.style.cssText='position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:5;background:#16803c;color:#fff;border:0;border-radius:999px;padding:8px 16px;font:600 13px Geist,Inter,sans-serif;cursor:pointer';
  unlock.onclick=()=>{[...pending].forEach(playAudio)};
  box.appendChild(unlock);
  function playAudio(t){
    const p=t.au.play&&t.au.play();
    if(p&&p.then)p.then(()=>{pending.delete(t);unlock.hidden=!pending.size},()=>{pending.add(t);unlock.hidden=false});
  }
  function count(){const n=[...tiles.keys()].filter(k=>!String(k).endsWith('#s')).length;title.textContent='Call · '+n;mt.compact(tiles.size>=6)}
  return {
    open(){box.hidden=false;if(MARROW_IN_CALL)mt.mount(grid);loadW();apply();if(mode==='full'&&!mini&&box.requestFullscreen&&!document.fullscreenElement)box.requestFullscreen().catch(()=>{})},
    close(){mt.unmount();recOthers.clear();box.classList.remove('recording');recb.classList.remove('on');recb.querySelector('span').textContent='Rec';box.hidden=true;grid.textContent='';tiles.clear();count();apply();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})},
    isOpen:()=>!box.hidden,marrow:mt,
    setCaption,clearCaptions,setCC,setListen,setRec,setRemoteRec,summaryBusy,offerSummary,
    setLocal(id,name,color,stream){const t=tile(id,name+' (you)',color,true);if(stream&&t.v.srcObject!==stream)t.v.srcObject=stream},
    setStream(id,name,color,stream){const t=tile(id,name,color,false);if(t.v.srcObject!==stream)t.v.srcObject=stream;t.v.play&&t.v.play().catch(()=>{});
      const at=stream.getAudioTracks(),key=at.map(x=>x.id).join();
      if(at.length&&t.akey!==key){t.akey=key;t.au.srcObject=new MediaStream(at);t.au.volume=1;t.au.muted=false}
      if(at.length)playAudio(t)},
    setState(id,s){const t=tiles.get(id);if(!t)return;t.root.classList.toggle('vid',!!s.cam);t.root.classList.remove('big');t.flag.textContent=s.mic===false?'Muted':''},
    // a separate tile for someone's shared screen, so their camera stays visible next to it
    setScreen(id,name,color,stream){const k=id+'#s';if(!stream){const t=tiles.get(k);if(t){t.closeMax&&t.closeMax();t.root.remove();tiles.delete(k);count()}return}
      const t=tile(k,name+' · screen',color,true);t.root.classList.add('vid','big','scr');t.flag.textContent='Sharing screen';
      if(!t.root.querySelector('.scr-fs')){
        const fsb=el('button','scr-fs');fsb.type='button';fsb.title='Full screen';fsb.setAttribute('aria-label','View screen share full screen');
        const enterIcon=ico('full'),exitIcon='<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        fsb.innerHTML=enterIcon;
        // Full screen = our own overlay (works on every phone, iPhone included) plus the browser's
        // real full screen where it is allowed. Pinch or wheel to zoom, drag to move around.
        const r=t.root,v=t.v;let z=1,px=0,py=0;const pts=new Map();let pinch=null,lastTap=0;
        const paint=()=>{v.style.transform=z>1?`translate(${px}px,${py}px) scale(${z})`:''};
        const clampP=()=>{const w=r.clientWidth,h=r.clientHeight,mx=w*(z-1)/2,my=h*(z-1)/2;px=Math.max(-mx,Math.min(mx,px));py=Math.max(-my,Math.min(my,py))};
        const zoomTo=(nz)=>{z=Math.max(1,Math.min(5,nz));if(z===1){px=0;py=0}clampP();paint()};
        const nativeEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
        const setUi=on=>{fsb.innerHTML=on?exitIcon:enterIcon;fsb.title=on?'Exit full screen':'Full screen';fsb.setAttribute('aria-label',on?'Exit full screen':'View screen share full screen')};
        const open=()=>{if(r.classList.contains('scr-max'))return;r.classList.remove('spot');r.classList.add('scr-max');document.body.classList.add('scr-max-open');setUi(true);
          try{const req=r.requestFullscreen||r.webkitRequestFullscreen;if(req&&!nativeEl()){scrFsOwn=true;const p=req.call(r);if(p&&p.catch)p.catch(()=>{scrFsOwn=false})}}catch{scrFsOwn=false}};
        const close=()=>{if(!r.classList.contains('scr-max'))return;r.classList.remove('scr-max');document.body.classList.remove('scr-max-open');zoomTo(1);setUi(false);
          if(nativeEl()===r){try{const ex=document.exitFullscreen||document.webkitExitFullscreen;const p=ex&&ex.call(document);if(p&&p.catch)p.catch(()=>{})}catch{}}};
        t.closeMax=close;
        fsb.onclick=e=>{e.stopPropagation();r.classList.contains('scr-max')?close():open()};
        v.addEventListener('dblclick',e=>{e.stopPropagation();if(!r.classList.contains('scr-max'))open();else zoomTo(z>1?1:2)});
        const onFs=()=>{if(nativeEl())return;const was=r.classList.contains('scr-max');scrFsOwn=false;if(was)close()};
        document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);
        document.addEventListener('keydown',e=>{if(e.key==='Escape'&&r.classList.contains('scr-max'))close()});
        r.addEventListener('wheel',e=>{if(!r.classList.contains('scr-max'))return;e.preventDefault();zoomTo(z*(e.deltaY<0?1.12:1/1.12))},{passive:false});
        r.addEventListener('pointerdown',e=>{if(!r.classList.contains('scr-max')||e.target.closest('button'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{r.setPointerCapture(e.pointerId)}catch{}
          if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z}}
          if(e.pointerType==='touch'&&pts.size===1){const now=Date.now();if(now-lastTap<300)zoomTo(z>1?1:2);lastTap=now}});
        r.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
          if(pts.size===2&&pinch){const [a,b]=[...pts.values()];zoomTo(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.d))}
          else if(pts.size===1&&z>1){px+=dx;py+=dy;clampP();paint()}});
        const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null};
        r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);
        r.appendChild(fsb);
      }
      if(t.v.srcObject!==stream){t.v.srcObject=stream;t.v.play&&t.v.play().catch(()=>{})}},
    setConn(id,st){const t=tiles.get(id);if(!t)return;const m={new:'Connecting…',connecting:'Connecting…',connected:'',disconnected:'Reconnecting…',failed:'Reconnecting…',relay:'Via Marrow'}[st]||'';t.conn.textContent=m;t.conn.hidden=!m},
    drop(id){[id,id+'#s'].forEach(k=>{const t=tiles.get(k);if(t){t.root.remove();tiles.delete(k)}});count()},
    buttons(s){mic.innerHTML=ico(s.mic?'mic':'micoff');cam.innerHTML=ico(s.cam?'cam':'camoff');mic.classList.toggle('off',!s.mic);cam.classList.toggle('on',s.cam);share.classList.toggle('on',s.share)}
  };
}
