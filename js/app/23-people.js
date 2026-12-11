"use strict";
/* ---------- usernames + find people (settings) ---------- */
(function(){
  var cur='',timer=0,seq=0;
  function hint(t,bad){var h=$('#s-user-hint');if(!h)return;h.textContent=t;h.style.color=bad?'#b32525':''}
  function loadName(){
    var u=$('#s-user');if(!u||!sb||!me)return;
    sb.from('morrow_profiles').select('username').maybeSingle().then(function(r){cur=(r&&r.data&&r.data.username)||'';u.value=cur}).catch(function(){});
  }
  // saving the username rides on the existing Save button
  var save=$('#s-save');
  if(save){var prev=save.onclick;save.onclick=async function(){
    var u=$('#s-user'),v=u?u.value.trim().toLowerCase().replace(/^@/,''):'';
    if(sb&&me&&u&&v!==cur&&v){
      if(!/^[a-z0-9_]{3,20}$/.test(v)){hint('Usernames are 3 to 20 letters, numbers or underscores.',1);toast('Check your username');return}
      var r=await sb.rpc('morrow_set_username',{p_username:v});
      var code=r&&r.data;
      if(r.error||code!=='ok'){hint(code==='taken'?'That username is taken. Try another.':'Could not save that username.',1);toast(code==='taken'?'Username taken':'Could not save username');return}
      cur=v;hint('Saved. People can find you as @'+v+'.');
    }
    return prev.call(this);
  }}
  var find=$('#s-find'),out=$('#s-finds');
  function show(list,q){
    out.textContent='';
    if(!list.length){var p=document.createElement('p');p.className='ico-hint';p.textContent=q.length<2?'Type at least 2 letters.':'No one found with @'+q+'.';out.appendChild(p);return}
    list.forEach(function(x){
      var d=document.createElement('div');d.className='find-row';
      var a=document.createElement('span');a.className='find-av';a.textContent=(x.name||x.username).charAt(0).toUpperCase();
      var t=document.createElement('div');var b=document.createElement('b');b.textContent='@'+x.username;var s=document.createElement('span');s.textContent=x.name||'';
      t.appendChild(b);t.appendChild(s);d.appendChild(a);d.appendChild(t);out.appendChild(d);
    });
  }
  function search(q){
    var my=++seq;q=q.trim().toLowerCase().replace(/^@/,'');
    if(!sb||!me){out.textContent='';return}
    if(q.length<2){out.textContent='';return}
    sb.rpc('morrow_find_users',{p_q:q}).then(function(r){if(my!==seq)return;show((r&&r.data)||[],q)}).catch(function(){});
  }
  if(find)find.addEventListener('input',function(){clearTimeout(timer);var v=find.value;timer=setTimeout(function(){search(v)},250)});
  window.mwFindUsers=function(q){return sb?sb.rpc('morrow_find_users',{p_q:q}).then(function(r){return (r&&r.data)||[]}):Promise.resolve([])};
  window.mwShareRec=function(id,u){return sb?sb.rpc('morrow_rec_share',{p_rec:id,p_username:u}).then(function(r){return r&&r.data}):Promise.resolve('auth')};
  var g0=go;go=function(v,a){g0(v,a);if(v==='set'){loadName();if(find){find.value='';out.textContent=''}}};
  // settings side nav: smooth scroll inside the single-page app
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.snav a[href^="#"]');if(!a)return;e.preventDefault();var t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
})();
