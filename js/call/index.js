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
    btn.addEventListener('click',()=>{
      if(call.inCall()){call.leave(true);sync();return}
      const live=AQ.hooks.liveActive&&AQ.hooks.liveActive(),api=AQ.hooks.liveApi;
      if(!live){
        if(!api){AQ.toast('Calls are not available right now.');return}
        audioCtx(); // unlock sound while the tap still counts (iPhone)
        api.start();
        setTimeout(()=>{call.join().then(sync)},700);return;
      }
      call.join().then(sync);sync()});
    sync();
  }
}
