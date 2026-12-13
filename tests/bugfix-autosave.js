// Autosave, canvas URL, calls saved, due-date weekday, dashboard counts, Summarize on an empty call, Start meeting feedback.
// Uses a fake signed-in Supabase client (in-memory table kept in localStorage) so it runs offline.
// NODE_PATH=$(npm root -g) node tests/bugfix-autosave.js (needs local server on :8099)
const {chromium}=require('playwright');
const FAKE_SB=`(function(){
 const U={id:'11111111-1111-4111-8111-111111111111',email:'t@example.com',user_metadata:{name:'Tess'}};
 const S={access_token:'x',user:U,expires_at:9e9};
 const load=()=>{try{return JSON.parse(localStorage.getItem('__fake_rows')||'[]')}catch(e){return[]}},store=r=>localStorage.setItem('__fake_rows',JSON.stringify(r));
 window.__sbCalls=[];
 function q(table){let op='select',payload=null,filt=[],single=false;const b={
  select(){return b},order(){return b},limit(){return b},eq(k,v){filt.push([k,v]);return b},single(){single=true;return b},
  insert(r){op='insert';payload=r;return b},update(r){op='update';payload=r;return b},delete(){op='delete';return b},upsert(r){op='insert';payload=r;return b},
  then(res,rej){return Promise.resolve().then(()=>{window.__sbCalls.push(op+':'+table);
   if(table!=='aveniq_cv_canvases')return{data:single?null:[],error:null};
   let rows=load();const m=x=>filt.every(([k,v])=>x[k]===v);
   if(op==='insert'){const r=Object.assign({},payload,{id:crypto.randomUUID(),updated_at:new Date().toISOString()});rows.push(r);store(rows);return{data:single?{id:r.id}:[r],error:null}}
   if(op==='update'){let hit=null;rows=rows.map(x=>m(x)?(hit=Object.assign({},x,payload,{updated_at:new Date().toISOString()})):x);store(rows);return hit?{data:{id:hit.id},error:null}:{data:null,error:{code:'PGRST116',message:'none'}}}
   if(op==='delete'){store(rows.filter(x=>!m(x)));return{data:null,error:null}}
   const out=rows.filter(m);return single?(out[0]?{data:out[0],error:null}:{data:null,error:{code:'PGRST116',message:'none'}}):{data:out,error:null}}).then(res,rej)}};return b}
 const ch=()=>{const self={on(){return self},subscribe(cb){setTimeout(()=>cb&&cb('SUBSCRIBED'),20);return self},track(){return Promise.resolve()},untrack(){},presenceState(){return{}},send(){return Promise.resolve('ok')},unsubscribe(){}};return self};
 const client=()=>({auth:{getSession:()=>Promise.resolve({data:{session:S}}),getUser:()=>Promise.resolve({data:{user:U}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:()=>Promise.resolve({}),updateUser:()=>Promise.resolve({data:{},error:null})},
   from:q,rpc:()=>Promise.resolve({data:null,error:null}),channel:ch,removeChannel(){},storage:{from:()=>({upload:()=>Promise.resolve({}),createSignedUrl:()=>Promise.resolve({data:{}})})},functions:{invoke:()=>Promise.resolve({data:{}})}});
 window.supabase={createClient:client};
})();`;
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:1200,height:800},permissions:['microphone','camera']});
 let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(x?' '+x:''))};
 await ctx.route('**/vendor/supabase.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:FAKE_SB}));
 await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
 let aiBody=null,aiReply={ok:true,plan:{title:'T',summary:'s',decisions:[],actions:[{task:'Send the deck',owners:['@Sam'],due:'2026-12-20',priority:'',done:false}],blockers:[],flowSummary:[]}};
 await ctx.route('**/functions/v1/**',r=>{const u=r.request().url();if(/aveniq-ai/.test(u)){aiBody=r.request().postData();return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(aiReply)})}return r.fulfill({status:200,contentType:'application/json',body:'{"ok":false}'})});
 const errs=[];const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('aq_tour_done2','1');localStorage.setItem('aq_consent','1')}catch(e){}});
 await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
 // 1. autosave + URL + reload
 await p.evaluate(()=>go('app','new'));await p.waitForTimeout(300);
 await p.fill('#title','Autosave test');await p.type('#notes','Decision: blue logo\nAction: Sam sends deck');
 await p.waitForTimeout(400);const st1=await p.textContent('#st');
 await p.waitForTimeout(2500);const st2=await p.textContent('#st');const url=p.url();
 ok('shows Saving… while typing',/Saving/.test(st1),st1);ok('shows Saved after debounce',st2==='Saved',st2);
 ok('URL has ?canvas=<id>',/[?&]canvas=[0-9a-f-]{36}/.test(url),url);
 await p.reload();await p.waitForTimeout(2000);
 ok('reload opens the same canvas',await p.evaluate(()=>view==='app'&&$('#notes').value.includes('blue logo')&&$('#title').value==='Autosave test'));
 // 3. due date weekday
 await p.evaluate(()=>organize());await p.waitForTimeout(1500);
 ok('organize sent NOW with the real weekday',!!aiBody&&/\(\w+day\)/.test(JSON.parse(aiBody).now),aiBody&&JSON.parse(aiBody).now);
 const due=await p.evaluate(()=>{const m=[...document.querySelectorAll('.meta')].map(x=>x.textContent).join(' ');return m});
 ok('due shows real weekday (Sun, Dec 20)',/Sun,? Dec 20/.test(due),due);
 ok('old-style "Tue Dec 20" is corrected',await p.evaluate(()=>/^Sun/.test(fmtDue('Tue Dec 20'))));
 // 4. counts match after save
 await p.waitForTimeout(2500);await p.evaluate(()=>go('dash'));await p.waitForTimeout(800);
 const s2=await p.textContent('#s2');const card=await p.evaluate(()=>[...document.querySelectorAll('#docs .dchips span')].filter(x=>/open/.test(x.textContent)).map(x=>parseInt(x.textContent)).reduce((a,b)=>a+b,0));
 ok('dashboard open total matches cards',String(card)===s2.trim()&&card>0,'total '+s2+' cards '+card);
 // 2+5. Start meeting from dashboard on a fresh canvas -> saved, shows in Your meetings
 const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('__fake_rows')).length);
 await p.click('#d-meet');await p.waitForTimeout(300);
 const busy=await p.evaluate(()=>{const c=$('#call-btn');return c.disabled||c.classList.contains('busy')||/Starting|End/.test(c.textContent)});
 ok('Start meeting shows a loading state',busy);
 await p.waitForTimeout(4000);
 ok('call started on first click',await p.evaluate(()=>/End meeting/.test($('#call-btn').textContent)),await p.textContent('#call-btn'));
 const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('__fake_rows')).length);
 ok('meeting canvas saved right away',after===before+1,before+'->'+after);
 // 5. summarize on an empty call
 const toasts=[];await p.exposeFunction('__t',t=>toasts.push(t));await p.evaluate(()=>{const o=AQ.toast;AQ.toast=function(t){window.__t(t);return o.apply(this,arguments)}});
 await p.evaluate(()=>{const s=[...document.querySelectorAll('.cm.sm2')].find(x=>/Summar/.test(x.textContent));s&&s.click()});await p.waitForTimeout(400);
 ok('empty Summarize says "Nothing to summarize yet."',toasts.some(t=>/Nothing to summarize yet/.test(t)),JSON.stringify(toasts));
 await p.keyboard.press('Escape');await p.evaluate(()=>$('#call-btn').click());await p.waitForTimeout(800);
 await p.evaluate(()=>go('dash'));await p.waitForTimeout(800);
 ok('meeting shows under Your meetings',await p.evaluate(()=>[...document.querySelectorAll('#docs h3')].some(h=>/^Meeting,/.test(h.textContent))));
 ok('no page errors',!errs.length,errs.join(' | '));
 await b.close();process.exit(fail?1:0);
})();
