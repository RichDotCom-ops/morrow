// Dashboard "Start a meeting": open a fresh canvas and start the call right away (same tap, so audio can unlock).
(function(){
  document.addEventListener('click',function(e){
    var b=e.target.closest('#d-meet');if(!b)return;
    e.preventDefault();
    if(typeof go!=='function')return;
    go('app','new');
    var t=document.getElementById('title');
    if(t&&!t.value){var d=new Date();t.value='Meeting, '+d.toLocaleDateString([],{month:'short',day:'numeric'});t.dispatchEvent(new Event('input',{bubbles:true}))}
    var H=window.AQ&&AQ.hooks;if(H&&H.callStart)H.callStart();else window.__mwCallPending=1; // the call script may still be loading: it starts the call as soon as it is ready
  });
})();
