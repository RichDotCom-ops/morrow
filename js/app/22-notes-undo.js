"use strict";
/* ---------- Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y in the notes ----------
   The browser's own undo breaks as soon as the page changes the notes itself (an AI summary, loading a canvas),
   so the notes keep their own history. In a live room, the live session's undo is used instead: it only takes back
   your own typing, never a teammate's. */
(function(){
  var ta=document.getElementById('notes');if(!ta)return;
  var stack=[],idx=-1,lastAt=0,applying=false,MAX=200;
  function snap(){return {v:ta.value,s:ta.selectionStart,e:ta.selectionEnd}}
  function reset(){stack=[snap()];idx=0;lastAt=0}
  function record(merge){
    if(idx<0){reset();return}
    if(stack[idx].v===ta.value)return;
    stack.length=idx+1;
    if(merge&&idx>0&&Date.now()-lastAt<800){stack[idx]=snap()}
    else{stack.push(snap());if(stack.length>MAX)stack.shift();idx=stack.length-1}
    lastAt=Date.now();
  }
  function apply(st){
    applying=true;ta.value=st.v;
    try{ta.setSelectionRange(Math.min(st.s,st.v.length),Math.min(st.e,st.v.length))}catch(e){}
    ta.dispatchEvent(new Event('input',{bubbles:true}));applying=false;
  }
  function liveUndo(redo){try{var H=window.AQ&&AQ.hooks;return !!(H&&H.notesUndo&&H.notesUndo(redo))}catch(e){return false}}
  function undo(){if(liveUndo(false))return;sync();if(idx>0){idx--;apply(stack[idx])}}
  function redo(){if(liveUndo(true))return;if(idx>=0&&idx<stack.length-1){idx++;apply(stack[idx])}}
  // text that changed without us seeing it (a canvas or demo loaded, a teammate's live edit) becomes the new starting point,
  // so undo never wipes something you didn't type
  function sync(){if(idx<0||stack[idx].v!==ta.value)reset()}
  ta.addEventListener('focus',sync);
  ta.addEventListener('input',function(){if(!applying)record(true)});
  ta.addEventListener('keydown',function(e){
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    var k=(e.key||'').toLowerCase();
    if(k==='z'&&!e.shiftKey){e.preventDefault();e.stopPropagation();undo()}
    else if((k==='z'&&e.shiftKey)||k==='y'){e.preventDefault();e.stopPropagation();redo()}
  });
  // an AI summary written into the notes can be undone like typing
  if(typeof window.mwPutSummary==='function'){var p0=window.mwPutSummary;window.mwPutSummary=function(){sync();applying=true;var r;try{r=p0.apply(this,arguments)}finally{applying=false}record(false);return r}}
  // a different canvas loaded: start a fresh history so undo never brings back another canvas's notes
  if(typeof fill==='function'){var f0=fill;fill=function(){var r=f0.apply(this,arguments);reset();return r}}
})();
