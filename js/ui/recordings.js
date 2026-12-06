// Dashboard list of meeting recordings saved in this browser (IndexedDB "marrow-rec"). Play, download or delete.
(function(){
  var DB='marrow-rec',ST='recs',urls=[];
  function open(){return new Promise(function(res,rej){if(!window.indexedDB){rej();return}var r=indexedDB.open(DB,1);r.onupgradeneeded=function(){r.result.createObjectStore(ST,{keyPath:'id'})};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
  function all(){return open().then(function(d){return new Promise(function(res){var out=[],t=d.transaction(ST,'readonly'),c=t.objectStore(ST).openCursor();c.onsuccess=function(){var k=c.result;if(k){out.push(k.value);k.continue()}else res(out)};c.onerror=function(){res(out)}})}).catch(function(){return[]})}
  function del(id){return open().then(function(d){return new Promise(function(res){var t=d.transaction(ST,'readwrite');t.objectStore(ST).delete(id);t.oncomplete=res;t.onerror=res})})}
  function fmtDur(s){var m=Math.floor(s/60),h=Math.floor(m/60);return h?h+'h '+(m%60)+'m':m?m+' min '+(s%60)+'s':s+'s'}
  function fmtSize(b){return b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function render(){
    var box=document.getElementById('d-recs'),list=document.getElementById('rec-list');if(!box||!list)return;
    all().then(function(rs){
      urls.forEach(function(u){URL.revokeObjectURL(u)});urls=[];
      rs.sort(function(a,b){return b.at-a.at});box.hidden=!rs.length;list.textContent='';
      var lastDay='';
      rs.forEach(function(r){
        var d=new Date(r.at),day=d.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
        if(day!==lastDay){var h=document.createElement('div');h.className='rec-day';h.textContent=day;list.appendChild(h);lastDay=day}
        var u=URL.createObjectURL(r.blob);urls.push(u);
        var row=document.createElement('div');row.className='rec-row';
        var ext=/mp4/.test(r.type)?'m4a':/ogg/.test(r.type)?'ogg':'webm';
        row.innerHTML='<div class="rec-meta"><b>'+esc(r.title)+'</b><span>'+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+fmtDur(r.dur)+' · '+fmtSize(r.size)+'</span></div>'+
          '<audio controls preload="none" src="'+u+'"></audio>'+
          '<div class="rec-act"><a class="btn ghost sm" download="'+esc(r.title.replace(/[^\w .-]+/g,'').trim()||'Meeting')+' '+d.toISOString().slice(0,10)+'.'+ext+'" href="'+u+'" title="Download">Download</a><button class="btn ghost sm rec-del" type="button" title="Delete this recording">Delete</button></div>';
        var b=row.querySelector('.rec-del');b.onclick=function(){if(b.dataset.arm){del(r.id).then(render)}else{b.dataset.arm='1';b.textContent='Tap again to delete';setTimeout(function(){if(b.isConnected){delete b.dataset.arm;b.textContent='Delete'}},3000)}};
        list.appendChild(row);
      });
    });
  }
  window.mwRecsChanged=render;
  if(typeof go==='function'){var g0=go;go=function(v,a){g0(v,a);if(v==='dash')render()}}
  render();
})();
