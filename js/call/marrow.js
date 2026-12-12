// Marrow as a participant in the call: it listens, answers "Hey Marrow ..." out loud for everyone, shows what it says on its
// own tile, greets with what is still open, and (rarely) speaks up when something contradicts an earlier decision.
// It reuses the existing pieces: call captions (speech to text), the live room channel (broadcast), the Marrow AI chat and
// the aveniq-ai function (which holds the team's meeting memory). Nothing here needs a camera or a microphone of its own.
import {createVoice} from './marrow-voice.js';
import {signedIn,roomOf} from './cloudrec.js';
const clip=(s,n)=>String(s==null?'':s).slice(0,n);
// "hey marrow", "ok morrow", "hi maro" ... speech recognition spells it a few ways
export const WAKE_RE=/\b(?:hey|hi|ok|okay|yo|hello)[\s,]+m[aeou]r{1,2}(?:o|ow|oh|owe)?\b[\s,:;.!?\-]*/i;
// worth a contradiction check only if the line states a number, amount, date, deadline or owner
const FACT_RE=/\d|\$|\b(?:budget|deadline|due|price|cost|owner|owns|assign\w*|launch|ship|release|date|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|january|february|march|april|may|june|july|august|september|october|november|december|thousand|hundred|million|percent)\b/i;
const LS_VOICE='aq_mw_voice',LS_WATCH='aq_mw_watch';
const ls=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v==='1'}catch{return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v?'1':'0')}catch{}};
// what to say out loud: the first two or three sentences, short
export function spoken(text){
  let t=String(text||'').replace(/@(\w+)/g,'$1').replace(/[*_`#>]+/g,'').replace(/\s+/g,' ').trim();
  const parts=t.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)||[t];
  let out='';for(const p of parts){if((out+p).length>330&&out)break;out+=p}
  return out.trim().slice(0,380);
}
// Marrow joining calls is switched off for now (Dec 11). Set to true to bring the tile, Hey Marrow and spoken answers back.
export const MARROW_IN_CALL=false;
// a do-nothing stand-in used while the feature is off
export function createMarrowOff(){const f=()=>{};return {start:f,stop:f,unlock:f,greet:f,hear:f,echo:()=>false,onOwnSpeech:()=>false,onLine:f,onRemote:f,ask:f,say:f,thinking:f,setVoice:f,setWatch:f}}
export function createMarrow(AQ,o){
  const H=AQ.hooks,tile=o.tile,voice=createVoice();
  let active=false,voiceOn=ls(LS_VOICE,true),watchOn=ls(LS_WATCH,true);
  let armed=0,thinkT=0,echoUntil=0,lastBeat=0,lastCheck=0,lastHeads=0,lastHeadsText='',checking=false,seen=new Set(),lines=[];
  const HEADS_EVERY=120000,CHECK_EVERY=20000;
  tile.setVoice(voiceOn);tile.setWatch(watchOn);
  const idle=()=>{if(active&&!voice.speaking())tile.setState('idle')};
  async function token(){
    try{const sb=AQ.sb(),st=AQ.state();if(sb&&st.me){const r=await sb.auth.getSession();if(r.data&&r.data.session)return r.data.session.access_token}}catch{}
    return AQ.cfg.key;
  }
  const nowLocal=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())};
  // one quiet AI call; returns null on any problem (the call is never affected)
  async function callAI(payload){
    try{
      const url=AQ.cfg.stt.replace('aveniq-stt','aveniq-ai'),tok=await token();
      const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
      try{
        const r=await fetch(url,{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json',apikey:AQ.cfg.key,Authorization:'Bearer '+tok},body:JSON.stringify(Object.assign({now:nowLocal(),room:roomOf(AQ)},payload))});
        const j=await r.json().catch(()=>null);return j&&j.ok?j:null;
      }finally{clearTimeout(tm)}
    }catch{return null}
  }
  // ---- showing and speaking an answer (on every participant's screen)
  function present(text,kind,withVoice){
    text=clip(text,600).trim();if(!text||!active)return;
    clearTimeout(thinkT);
    tile.caption(text,kind);
    if(withVoice&&voiceOn&&voice.available()){
      tile.setState('speaking');
      voice.speak(spoken(text),{
        onStart:()=>tile.setState('speaking'),
        onEnd:ok=>{echoUntil=Date.now()+1400;if(ok)idle()}
      }).catch(()=>{idle()});
    }else tile.setState('idle');
  }
  // Marrow says something: here and on everyone else's tile. voice=false shows it without speaking.
  function say(text,opt={}){
    text=clip(text,600).trim();if(!text||!active)return;
    const kind=opt.kind||'answer',v=opt.voice!==false;
    present(text,kind,v);
    const id=AQ.rid(8);seen.add(id);
    o.send('mrw',{id,ph:'say',t:text,kd:kind,v:v?1:0});
  }
  function thinking(on){
    if(!active)return;
    clearTimeout(thinkT);
    if(on){tile.setState('thinking');thinkT=setTimeout(idle,30000);o.send('mrw',{ph:'think'})}
    else{if(!voice.speaking())tile.setState('idle');o.send('mrw',{ph:'idle'})}
  }
  function onRemote(p){
    if(!active||!p||typeof p!=='object')return;
    if(p.ph==='think'){tile.setState('thinking');clearTimeout(thinkT);thinkT=setTimeout(idle,30000);return}
    if(p.ph==='idle'){clearTimeout(thinkT);idle();return}
    if(p.ph==='say'){
      const id=clip(p.id,16),t=clip(p.t,600).trim();
      if(!t||(id&&seen.has(id)))return;
      if(id){seen.add(id);if(seen.size>60)seen=new Set([...seen].slice(-30))}
      present(t,p.kd==='headsup'||p.kd==='recap'?p.kd:'answer',p.v===1);
    }
  }
  // ---- asking: tile click, typing, or "Hey Marrow ..." out loud
  function ask(q){
    q=clip(q,400).trim();if(!q||!active)return;
    if(H.askMarrow)H.askMarrow(q);else AQ.toast('Marrow is not available right now.');
  }
  // The person's own speech (their captions). Returns true when it was handled as a request to Marrow.
  function onOwnSpeech(text,fin){
    if(!active||!fin)return false;
    const m=WAKE_RE.exec(text);
    if(m){
      const q=text.slice(m.index+m[0].length).trim();
      if(q.replace(/[^\p{L}\p{N}]/gu,'').length>=3){armed=0;ask(q);return true}
      armed=Date.now();tile.hear();tile.caption('Listening…','answer');setTimeout(()=>{if(armed&&Date.now()-armed>=9500){armed=0;tile.caption('')}},10000);return true;
    }
    if(armed&&Date.now()-armed<10000&&text.trim().length>2){armed=0;tile.caption('');ask(text);return true}
    return false;
  }
  // every final line anyone says (also feeds the contradiction watch)
  function onLine(name,text,mine){
    if(!active||WAKE_RE.test(text))return; // requests to Marrow are not meeting facts
    lines.push(name+': '+clip(text,240));if(lines.length>8)lines.shift();
    maybeWatch(text);
  }
  const hear=()=>{if(active)tile.hear()};
  // ---- speaking up on its own: very rarely, only for a clear contradiction of something recorded earlier
  async function maybeWatch(text){
    if(!watchOn||checking||!signedIn(AQ)||!o.isLeader())return;
    const t=Date.now();
    if(t-lastHeads<HEADS_EVERY||t-lastCheck<CHECK_EVERY||voice.speaking()||t<echoUntil)return;
    if(text.length<18||/\?\s*$/.test(text)||!FACT_RE.test(text))return;
    checking=true;lastCheck=t;
    try{
      const j=await callAI({mode:'watch',speech:lines.join('\n'),plan:o.plan()});
      const w=j&&j.watch;
      if(w&&w.flag&&w.text&&watchOn&&active&&Date.now()-lastHeads>=HEADS_EVERY&&w.text!==lastHeadsText){
        lastHeads=Date.now();lastHeadsText=w.text;
        say(w.text,{kind:'headsup',voice:true});
        if(o.post)o.post(w.text);
      }
    }finally{checking=false}
  }
  // ---- greeting: one line about what is still open from earlier meetings (the first person in only)
  async function greet(){
    if(!active||!signedIn(AQ))return;
    const j=await callAI({mode:'recap'});
    const t=j&&j.recap&&j.recap.text;
    if(t&&active)say(t,{kind:'recap',voice:true});
  }
  return {
    start(){active=true;armed=0;lastHeads=0;lastCheck=0;lines=[];seen=new Set();tile.setState('idle')},
    stop(){active=false;clearTimeout(thinkT);voice.stop();tile.setState('idle');tile.caption('')},
    say,thinking,onRemote,ask,onOwnSpeech,onLine,hear,greet,
    unlock:()=>voice.unlock(),
    echo:()=>voice.speaking()||Date.now()<echoUntil,
    setVoice(on){voiceOn=!!on;lsSet(LS_VOICE,voiceOn);tile.setVoice(voiceOn);if(!voiceOn)voice.stop(),idle();else voice.unlock()},
    setWatch(on){watchOn=!!on;lsSet(LS_WATCH,watchOn);tile.setWatch(watchOn)}
  };
}
