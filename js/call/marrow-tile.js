// Marrow's own tile in the call grid: the avatar, an "AI" badge and a quiet animated state.
// idle = soft breathing glow, listening = lime ring pulse when people talk, thinking = dots, speaking = voice bars.
// It is not a person: it has no camera or mic and is not counted in "Call · N".
const I=(d)=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON={
  ask:I('<path d="M4 5h16v11H9l-5 4z"/>'),
  voice:I('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
  voiceoff:I('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  watch:I('<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4"/>'),
  watchoff:I('<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4M3 3l18 18"/>')
};
export function createMarrowTile(AQ,h){
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const root=el('div','tile mw-tile');root.dataset.state='idle';root.dataset.mw='1';
  root.setAttribute('role','group');root.setAttribute('aria-label','Marrow, the AI in this meeting');
  const aura=el('div','mw-aura'),ring=el('div','mw-ring'),ring2=el('div','mw-ring r2');
  const face=el('div','mw-face'),img=document.createElement('img');img.className='mw-av';img.src='img/marrow-avatar.svg';img.alt='';img.width=96;img.height=96;img.decoding='async';
  const bars=el('div','mw-bars');bars.setAttribute('aria-hidden','true');for(let i=0;i<5;i++)bars.append(el('i'));
  const dots=el('div','mw-dots');dots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)dots.append(el('i'));
  face.append(ring,ring2,img);
  const nm=el('span','nm mw-nm'),nmT=el('span','','Marrow'),badge=el('b','mw-badge','AI');nm.append(nmT,badge);
  const status=el('span','mw-status');status.setAttribute('aria-live','polite');
  const tools=el('div','mw-tools');
  const mkb=(cls,label)=>{const b=el('button','mw-b '+cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);return b};
  const askB=mkb('mw-askb','Ask Marrow'),voiceB=mkb('mw-voiceb','Marrow speaks answers out loud'),watchB=mkb('mw-watchb','Marrow speaks up on its own');
  askB.innerHTML=ICON.ask;
  tools.append(askB,voiceB,watchB);
  const cap=el('div','mw-cap');cap.hidden=true;
  const capT=el('div','mw-cap-t');cap.append(capT);
  const form=el('form','mw-askbox');form.hidden=true;form.setAttribute('autocomplete','off');
  const inp=el('input','');inp.type='text';inp.maxLength=300;inp.placeholder='Ask Marrow…';inp.setAttribute('aria-label','Ask Marrow');
  const go=el('button','mw-go','Ask');go.type='submit';
  form.append(inp,go);
  root.append(aura,face,bars,dots,status,nm,tools,cap,form);

  let base='idle',hearT=0,capT0=0,voice=true,watch=true;
  const paint=s=>{root.dataset.state=s};
  const setState=s=>{base=s;clearTimeout(hearT);paint(s);
    status.textContent=s==='thinking'?'Thinking':s==='speaking'?'Speaking':'';};
  // people are talking: a gentle ring, only while Marrow is otherwise idle
  function hear(){
    if(base!=='idle')return;
    paint('listening');clearTimeout(hearT);
    hearT=setTimeout(()=>{if(base==='idle')paint('idle')},1800);
  }
  function caption(text,kind){
    text=String(text||'').trim();clearTimeout(capT0);
    if(!text){cap.hidden=true;return}
    capT.textContent=text;cap.hidden=false;cap.dataset.kind=kind||'answer';
    cap.classList.remove('mw-in');void cap.offsetWidth;cap.classList.add('mw-in');
    capT0=setTimeout(()=>{cap.hidden=true},Math.min(30000,Math.max(8000,text.length*85)));
  }
  function setVoice(on){voice=!!on;voiceB.innerHTML=on?ICON.voice:ICON.voiceoff;voiceB.setAttribute('aria-pressed',on?'true':'false');voiceB.classList.toggle('off',!on);
    voiceB.title=on?'Marrow speaks answers out loud. Tap to mute its voice (text only).':'Marrow\'s voice is muted. Answers show as text. Tap to turn voice on.'}
  function setWatch(on){watch=!!on;watchB.innerHTML=on?ICON.watch:ICON.watchoff;watchB.setAttribute('aria-pressed',on?'true':'false');watchB.classList.toggle('off',!on);
    watchB.title=on?'Marrow may speak up when something contradicts an earlier decision. Tap to turn off.':'Marrow will only answer when asked. Tap to let it speak up again.'}
  function openAsk(on){
    form.hidden=on===false?true:!form.hidden;
    root.classList.toggle('asking',!form.hidden);
    if(!form.hidden)setTimeout(()=>{try{inp.focus()}catch{}},30);
  }
  askB.onclick=e=>{e.stopPropagation();openAsk()};
  voiceB.onclick=e=>{e.stopPropagation();h.onVoice&&h.onVoice(!voice)};
  watchB.onclick=e=>{e.stopPropagation();h.onWatch&&h.onWatch(!watch)};
  form.onclick=e=>e.stopPropagation();
  form.onsubmit=e=>{e.preventDefault();const q=inp.value.trim();if(!q)return;inp.value='';openAsk(false);h.onAsk&&h.onAsk(q)};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')openAsk(false)});
  // a click on the tile itself opens the ask box (the other tiles spotlight, Marrow answers questions)
  root.title='Click to ask Marrow';
  root.onclick=()=>openAsk();
  setVoice(true);setWatch(true);
  return {
    el:root,setState,hear,caption,setVoice,setWatch,openAsk,
    mount(grid){if(!root.isConnected||root.parentNode!==grid)grid.appendChild(root)},
    unmount(){clearTimeout(hearT);clearTimeout(capT0);cap.hidden=true;form.hidden=true;root.classList.remove('asking');setState('idle');root.remove()},
    compact(on){root.classList.toggle('compact',!!on)}
  };
}
