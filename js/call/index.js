import {createCall} from './manager.js';
import {audioCtx} from './wsaudio.js';
const AQ=window.AQ;
if(AQ&&AQ.hooks){
  const btn=AQ.$('#call-btn'),call=createCall(AQ);
  if(btn){
    // always visible so people can find it; starting a call with nobody else starts a live session and copies the invite link
    // a Rec button right next to "End meeting", so recording is easy to find even when the meeting window is small
    const rb=document.createElement('button');rb.className='btn sm rec-top';rb.id='rec-btn';rb.type='button';rb.hidden=true;rb.title='Record the meeting audio (saved to your account and shared with the meeting)';
    rb.innerHTML='<i class="rec-dot" aria-hidden="true"></i><span>Record</span>';btn.insertAdjacentElement('afterend',rb);
    const recSync=()=>{const on=call.recOn();rb.hidden=!call.inCall();rb.classList.toggle('on',on);rb.querySelector('span').textContent=on?'Stop recording':'Record';rb.setAttribute('aria-pressed',on?'true':'false')};
    rb.addEventListener('click',()=>{call.toggleRec()});window.addEventListener('mw-rec',recSync);
    const sync=()=>{btn.hidden=false;btn.classList.toggle('live-on',call.inCall());const t=document.getElementById('call-t');if(t)t.textContent=call.inCall()?'End meeting':'Start meeting';recSync()};
    AQ.hooks.callActive=on=>{if(!on)call.leave(false);sync()};
    AQ.hooks.callMessage=(p,who)=>call.onMessage(p,who);
    // a call always gets a saved canvas, so it shows under "Your meetings" even if nobody presses Save
    const saveForCall=()=>{try{
      const t=document.getElementById('title');
      if(t&&!t.value.trim()){t.value='Meeting, '+new Date().toLocaleDateString([],{month:'short',day:'numeric'});t.dispatchEvent(new Event('input',{bubbles:true}))}
      if(typeof window.save==='function')window.save();
      if(typeof window.saveDoc==='function')window.saveDoc();
    }catch{}};
    let starting=false;
    const busy=on=>{starting=on;btn.disabled=on;btn.classList.toggle('busy',on);btn.setAttribute('aria-busy',on?'true':'false');const t=document.getElementById('call-t');if(t&&on)t.textContent='Starting…';if(!on)sync()};
    // the live session can still be loading on the very first tap: wait for it instead of giving up
    const waitApi=ms=>new Promise(res=>{const t0=Date.now();const k=()=>{const api=AQ.hooks.liveApi;if(api||Date.now()-t0>ms)return res(api||null);setTimeout(k,100)};k()});
    const start=async()=>{
      if(starting)return;
      if(call.inCall()){call.leave(true);sync();return}
      busy(true);audioCtx(); // unlock sound while the tap still counts (iPhone)
      try{
        saveForCall();
        const live=AQ.hooks.liveActive&&AQ.hooks.liveActive();
        if(!live){
          const api=await waitApi(6000);
          if(!api){AQ.toast('Calls are not available right now. Try again in a moment.');return}
          api.start();
          await new Promise(r=>setTimeout(r,700));
        }
        await call.join();
      }catch(e){AQ.toast('Could not start the meeting. Try again.')}
      finally{busy(false)}
    };
    btn.addEventListener('click',start);
    AQ.hooks.callStart=start;
    // a tap that came in before this script loaded (e.g. "Start a meeting" on the dashboard) still starts the call
    if(window.__mwCallPending){window.__mwCallPending=0;start()}
    sync();
  }
}
