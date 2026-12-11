// Dashboard list of meeting recordings: the ones in your account (shared with everyone signed in who was in the meeting)
// plus any still only on this device (IndexedDB "marrow-rec"). Play, download or delete.
(function(){
  var DB='marrow-rec',ST='recs',urls=[],busy=false,again=false,tried={};
  var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  function open(){return new Promise(function(res,rej){if(!window.indexedDB){rej();return}var r=indexedDB.open(DB,1);r.onupgradeneeded=function(){r.result.createObjectStore(ST,{keyPath:'id'})};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
  function all(){return open().then(function(d){return new Promise(function(res){var out=[],t=d.transaction(ST,'readonly'),c=t.objectStore(ST).openCursor();c.onsuccess=function(){var k=c.result;if(k){out.push(k.value);k.continue()}else res(out)};c.onerror=function(){res(out)}})}).catch(function(){return[]})}
  function delLocal(id){return open().then(function(d){return new Promise(function(res){var t=d.transaction(ST,'readwrite');t.objectStore(ST).delete(id);t.oncomplete=res;t.onerror=res})}).catch(function(){})}
  function client(){try{return (typeof me!=='undefined'&&me&&typeof sb!=='undefined'&&sb)?sb:null}catch(e){return null}}
  // recordings in my account (RLS only returns the ones I was in)
  function cloud(){
    var c=client();if(!c)return Promise.resolve({uid:'',rows:[]});
    return c.auth.getSession().then(function(s){
      var uid=s&&s.data&&s.data.session&&s.data.session.user&&s.data.session.user.id||'';if(!uid)return {uid:'',rows:[]};
      return c.from('morrow_recordings').select('id,room,title,at,dur,size,mime,path,created_by,private').order('at',{ascending:false}).limit(100)
        .then(function(r){return {uid:uid,rows:(r&&r.data)||[]}});
    }).catch(function(){return {uid:'',rows:[]}});
  }
  function fmtDur(s){var m=Math.floor(s/60),h=Math.floor(m/60);return h?h+'h '+(m%60)+'m':m?m+' min '+(s%60)+'s':s+'s'}
  function fmtSize(b){return b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function fileName(r,d){var ext=/mp4/.test(r.type)?'m4a':/ogg/.test(r.type)?'ogg':'webm';return (String(r.title||'').replace(/[^\w .-]+/g,'').trim()||'Meeting')+' '+d.toISOString().slice(0,10)+'.'+ext}
  function arm(b,label,fn){b.onclick=function(){if(b.dataset.arm){fn()}else{b.dataset.arm='1';b.textContent='Tap again to '+label.toLowerCase();setTimeout(function(){if(b.isConnected){delete b.dataset.arm;b.textContent=label}},3000)}}}
  function render(){
    if(busy){again=true;return}busy=true;
    var box=document.getElementById('d-recs'),list=document.getElementById('rec-list');if(!box||!list){busy=false;return}
    Promise.all([all(),cloud()]).then(function(x){
      var local=x[0],uid=x[1].uid,rows=x[1].rows,byId={},c=client();
      local.forEach(function(r){byId[r.id]=r});
      // a recording that never made it to the account (tab closed, offline): try uploading it again once
      if(uid&&window.mwUploadRec)local.forEach(function(r){if(UUID.test(r.id)&&r.room&&!tried[r.id]&&!rows.some(function(k){return k.id===r.id})){tried[r.id]=1;window.mwUploadRec(r).then(function(ok){if(ok)render()})}});
      var items=rows.map(function(k){return {id:k.id,at:Date.parse(k.at),title:k.title,dur:k.dur,size:k.size,type:k.mime,path:k.path,mine:k.created_by===uid,priv:!!k.private,cloud:true,blob:byId[k.id]&&byId[k.id].blob}});
      local.forEach(function(r){if(!rows.some(function(k){return k.id===r.id}))items.push({id:r.id,at:r.at,title:r.title,dur:r.dur,size:r.size,type:r.type,blob:r.blob,cloud:false,mine:true})});
      items.sort(function(a,b){return b.at-a.at});
      var paths=items.filter(function(i){return i.cloud}).map(function(i){return i.path}); // iPhone Safari often can't play the stored copy, so cloud recordings play from their online file
      return (paths.length&&c?c.storage.from('recordings').createSignedUrls(paths,3600).then(function(r){var m={};((r&&r.data)||[]).forEach(function(s){if(s&&s.signedUrl)m[s.path]=s.signedUrl});return m}).catch(function(){return {}}):Promise.resolve({})).then(function(signed){
        urls.forEach(function(u){URL.revokeObjectURL(u)});urls=[];
        box.hidden=!items.length;list.textContent='';var lastDay='';
        items.forEach(function(r){
          var d=new Date(r.at),day=d.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
          if(day!==lastDay){var h=document.createElement('div');h.className='rec-day';h.textContent=day;list.appendChild(h);lastDay=day}
          var lu='';if(r.blob){lu=URL.createObjectURL(r.blob);urls.push(lu)}var cu=r.cloud&&signed[r.path]||'',u=cu||lu,alt=cu&&lu?lu:'';
          var tag=r.cloud?(r.mine?(r.priv?'In your account · private, only you':'In your account · shared with the meeting'):'Shared with you'):'Only on this device';
          var row=document.createElement('div');row.className='rec-row';
          row.innerHTML='<div class="rec-meta"><b>'+esc(r.title)+'</b><span>'+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+fmtDur(r.dur)+' · '+fmtSize(r.size)+'</span><span class="rec-tag'+(r.cloud?' on':'')+'">'+esc(tag)+'</span></div>'+
            (u?'<audio controls playsinline preload="metadata" src="'+esc(u)+'"></audio>':'<span class="rec-tag">Could not load. Refresh to try again.</span>')+
            '<div class="rec-act">'+(r.cloud&&r.mine&&!r.priv?'<button class="btn sm rec-send" type="button">Send to...</button>':'')+(r.cloud&&r.mine?'<button class="btn ghost sm rec-pv" type="button">'+(r.priv?'Share with meeting':'Make private')+'</button>':'')+(u?'<a class="btn ghost sm" download="'+esc(fileName(r,d))+'" href="'+esc(u)+'" title="Download">Download</a>':'')+
            '<button class="btn ghost sm rec-del" type="button">'+(r.cloud&&!r.mine?'Remove':'Delete')+'</button></div>';
          var pv=row.querySelector('.rec-pv');
          if(pv){pv.title=r.priv?'Let everyone signed in to this meeting play it again':'Only you will be able to play it';pv.onclick=function(){pv.disabled=true;(window.mwSetRecPrivate?window.mwSetRecPrivate(r.id,!r.priv):Promise.resolve(false)).then(function(ok){if(typeof toast==='function')toast(ok?(r.priv?'Shared with everyone who was in the meeting.':'Made private. Only you can play it now.'):'Could not change it. Try again.');render()})}}
          var sd=row.querySelector('.rec-send');
          if(sd)sd.onclick=function(){
            var ex=row.querySelector('.rec-sendbox');if(ex){ex.remove();return}
            var bx=document.createElement('div');bx.className='rec-sendbox';
            bx.innerHTML='<label>Send this recording to someone by username</label><div class="uname"><span aria-hidden="true">@</span><input class="in" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="username" aria-label="Username"></div><div class="finds"></div>';
            row.appendChild(bx);var inp=bx.querySelector('input'),res=bx.querySelector('.finds'),tm=0,n=0;inp.focus();
            function say(t){res.textContent='';var p=document.createElement('p');p.className='ico-hint';p.textContent=t;res.appendChild(p)}
            inp.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){
              var q=inp.value.trim().replace(/^@/,''),my=++n;res.textContent='';if(q.length<2||!window.mwFindUsers)return;
              window.mwFindUsers(q).then(function(list){if(my!==n)return;res.textContent='';if(!list.length){say('No one found with @'+q+'.');return}
                list.forEach(function(x){var b=document.createElement('button');b.type='button';b.className='find-row pick';
                  b.innerHTML='<span class="find-av">'+esc((x.name||x.username).charAt(0).toUpperCase())+'</span><div><b>@'+esc(x.username)+'</b><span>'+esc(x.name||'')+'</span></div><em>Send</em>';
                  b.onclick=function(){b.disabled=true;window.mwShareRec(r.id,x.username).then(function(code){
                    var m={ok:'Sent to @'+x.username+'. It is now in their account.',full:'This recording is already shared with the maximum number of people.',private:'Make it shared first. Private recordings stay with you.'};
                    if(typeof toast==='function')toast(m[code]||'Could not send it. Try again.');if(code==='ok'){bx.remove()}else b.disabled=false})};
                  res.appendChild(b)})})},250)});
          };
          var au=row.querySelector('audio');if(au)au.addEventListener('error',function(){if(alt&&au.src!==alt){au.src=alt;alt='';au.load()}});
          var b=row.querySelector('.rec-del');
          if(r.cloud&&!r.mine){b.title='Remove it from your account (others keep it)';arm(b,'Remove',function(){c.from('morrow_recording_access').delete().eq('rec_id',r.id).eq('user_id',uid).then(function(){return delLocal(r.id)}).then(render)})}
          else if(r.cloud){b.title='Delete it for everyone in the meeting';arm(b,'Delete',function(){c.storage.from('recordings').remove([r.path]).then(function(){return c.from('morrow_recordings').delete().eq('id',r.id)}).then(function(){return delLocal(r.id)}).then(render)})}
          else{b.title='Delete this recording';arm(b,'Delete',function(){delLocal(r.id).then(render)})}
          list.appendChild(row);
        });
      });
    }).catch(function(){}).then(function(){busy=false;if(again){again=false;render()}});
  }
  window.mwRecsChanged=render;
  if(typeof go==='function'){var g0=go;go=function(v,a){g0(v,a);if(v==='dash')render()}}
  render();
})();
