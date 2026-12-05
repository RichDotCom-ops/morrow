// "Use Marrow in Claude" cards (dashboard + settings): show the connector link and copy it.
(function(){
  'use strict';
  var URL_MCP='https://lgqqfnxpvefjwcqyvmxw.supabase.co/functions/v1/marrow-mcp';
  document.querySelectorAll('.cc-url').forEach(function(i){i.value=URL_MCP;i.addEventListener('focus',function(){i.select()})});
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-cc-copy]');if(!b)return;
    var done=function(){var t=b.textContent;b.textContent='Copied';b.classList.add('ok');setTimeout(function(){b.textContent=t;b.classList.remove('ok')},1600)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(URL_MCP).then(done,function(){fallback();done()});else{fallback();done()}
    function fallback(){var i=document.getElementById(b.getAttribute('data-cc-copy'));if(i){i.select();try{document.execCommand('copy')}catch(x){}}}
  });
})();
