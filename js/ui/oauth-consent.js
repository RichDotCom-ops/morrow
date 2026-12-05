// Consent page for "Sign in with Marrow" (Supabase Auth OAuth 2.1 server), used when
// Claude or another MCP client connects to the Marrow connector.
(function(){
  'use strict';
  var SB_URL='https://lgqqfnxpvefjwcqyvmxw.supabase.co',
      SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxncXFmbnhwdmVmandjcXl2bXh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNjE2MDAsImV4cCI6MjExMTgzNzYwMH0.zGf01C-BU1qDnUVNrArGkNNe87Gqshq-MJepZTR-Tsw';
  var $=function(id){return document.getElementById(id)};
  var views=['v-load','v-login','v-consent','v-msg'];
  function show(v){views.forEach(function(x){$(x).hidden=x!==v})}
  function msg(h,p){$('m-h').textContent=h;$('m-p').textContent=p||'';show('v-msg')}
  var aid=new URLSearchParams(location.search).get('authorization_id');
  if(!aid||!/^[A-Za-z0-9_-]{8,128}$/.test(aid)){msg('Nothing to approve','Open this page from the app you are connecting to Marrow (for example Claude → Connectors → Marrow → Connect).');return}
  var sb;try{sb=window.supabase.createClient(SB_URL,SB_KEY)}catch(e){msg('Could not load','Please refresh the page.');return}
  function api(method,path,token,body){
    return fetch(SB_URL+'/auth/v1'+path,{method:method,headers:{apikey:SB_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.msg||j.error_description||j.message||('Error '+r.status));return j})});
  }
  function session(){return sb.auth.getSession().then(function(r){return r.data&&r.data.session})}
  function go(url){if(/^https?:\/\//i.test(url))location.assign(url);else msg('Could not finish','The app sent back an invalid address.')}
  function load(){
    show('v-load');
    session().then(function(s){
      if(!s){show('v-login');$('em').focus();return}
      return api('GET','/oauth/authorizations/'+encodeURIComponent(aid),s.access_token).then(function(d){
        if(d.redirect_url&&!d.authorization_id){go(d.redirect_url);return}
        var c=d.client||{},name=c.name||c.client_name||'An app';
        $('c-name').textContent=name;$('c-name2').textContent=name;$('c-email').textContent=(d.user&&d.user.email)||s.user.email||'';
        $('c-uri').textContent=d.redirect_uri||'';
        var lg=$('c-logo');lg.textContent=name.charAt(0).toUpperCase();
        if(c.logo_uri&&/^https:\/\//.test(c.logo_uri)){var im=new Image();im.alt='';im.onload=function(){lg.textContent='';lg.appendChild(im)};im.src=c.logo_uri}
        show('v-consent');
      });
    }).catch(function(e){msg('This link has expired','Go back to the app and try connecting again. ('+e.message+')')});
  }
  $('login-btn').onclick=function(){
    var b=this,em=$('em').value.trim(),pw=$('pw').value;$('login-err').hidden=true;
    if(!em||!pw){$('login-err').textContent='Enter your email and password.';$('login-err').hidden=false;return}
    b.disabled=true;b.textContent='Logging in…';
    sb.auth.signInWithPassword({email:em,password:pw}).then(function(r){
      b.disabled=false;b.textContent='Log in';
      if(r.error){$('login-err').textContent=r.error.message||'Could not log in.';$('login-err').hidden=false;return}
      load();
    });
  };
  $('pw').addEventListener('keydown',function(e){if(e.key==='Enter')$('login-btn').click()});
  $('switch').onclick=function(e){e.preventDefault();sb.auth.signOut().then(function(){$('login-why').textContent='Log in with the Marrow account you want to connect.';show('v-login')})};
  function decide(action){
    var a=$('allow'),d=$('deny');a.disabled=d.disabled=true;$('c-err').hidden=true;
    session().then(function(s){
      if(!s){show('v-login');a.disabled=d.disabled=false;return}
      return api('POST','/oauth/authorizations/'+encodeURIComponent(aid)+'/consent',s.access_token,{action:action}).then(function(r){
        if(r.redirect_url)go(r.redirect_url);else msg(action==='approve'?'Connected':'Cancelled','You can close this tab.');
      });
    }).catch(function(e){a.disabled=d.disabled=false;$('c-err').textContent=e.message;$('c-err').hidden=false});
  }
  $('allow').onclick=function(){decide('approve')};
  $('deny').onclick=function(){decide('deny')};
  load();
})();
