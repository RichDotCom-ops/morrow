"use strict";
/* ---------- draw the plan on the sketch: decisions, actions (with owners and dates) and blockers as boxes and arrows ----------
   The drawing is normal sketch shapes, so people can move, edit or delete any part. Shapes made here carry pl:1 so a redraw replaces only them. */
function planShapes(){
  var P=cur&&cur.plan;if(!P)return null;
  var sec=[['Decisions',P.d||[]],['Action items',P.a||[]],['Blockers',P.b||[]]].filter(function(s){return s[1].length});
  if(!sec.length)return null;
  var bw=document.querySelector('.bw'),W=(bw&&bw.clientWidth||900)/(vscale||1),gx=26,cols=W>=720?sec.length:1;
  var w=cols>1?Math.min(230,(W-gx*(cols+1))/cols):Math.min(300,W-gx*2),h=60,gy=22,o=[];
  var lab=function(it){var s=toStr(it.t).slice(0,70);if(it.o&&it.o.length)s+=' · '+it.o.map(function(x){return '@'+x}).join(' ');if(it.due)s+=' · '+toStr(it.due);return s};
  var ox=-(vx||0)/(vscale||1),oy=-(vy||0)/(vscale||1);
  var topW=Math.min(cols>1?W-gx*2:w,420),topX=ox+(cols>1?(W-topW)/2:gx),topY=oy+24;
  o.push({t:'box',x:topX,y:topY,w:topW,h:h,l:toStr(P.sum||cur.title||'Meeting plan').slice(0,90),pl:1});
  var y0=topY+h+56,colBottom=y0;
  sec.forEach(function(s,i){
    var x=ox+(cols>1?gx+i*(w+gx):gx),y=cols>1?y0:colBottom+(i?30:0);
    o.push({t:'arrow',x:topX+topW/2,y:topY+h,x2:x+w/2,y2:y,pl:1});
    o.push({t:'circ',x:x,y:y,w:w,h:46,l:s[0]+' ('+s[1].length+')',pl:1});
    var py=y+46,items=s[1].slice(0,8);
    items.forEach(function(it){var by=py+gy;o.push({t:'arrow',x:x+w/2,y:py,x2:x+w/2,y2:by,pl:1});o.push({t:'box',x:x,y:by,w:w,h:h,l:lab(it),pl:1});py=by+h});
    if(s[1].length>8){o.push({t:'box',x:x,y:py+gy,w:w,h:40,l:'+'+(s[1].length-8)+' more in the plan',pl:1});py+=gy+40}
    colBottom=Math.max(colBottom,py);
  });
  return o;
}
function drawPlanSketch(quiet){
  var shapes=planShapes();
  if(!shapes){if(!quiet)toast('Make a plan first, then Marrow can draw it.');return false}
  if(typeof canEditNow==='function'&&!canEditNow()){if(!quiet)toast('You have view-only access.');return false}
  objs=objs.filter(function(x){return !(x&&x.pl)});shapes.forEach(function(s){objs.push(s)});cur.objs=objs;
  draw();persist();
  if(!quiet&&typeof setTab==='function'&&tab!=='sketch'&&!document.querySelector('#v-app .ws.all,#v-app .ws.three')){try{setTab('sketch',true)}catch(e){}}
  if(!quiet)toast('Marrow drew the plan on the sketch. Move or edit anything you like.');
  return true;
}
// after an AI plan: draw it automatically only if the sketch is empty; otherwise offer it, so nothing anyone drew or edited is replaced
window.planSketchAuto=function(){
  if(!objs.length){if(drawPlanSketch(true))toast('Marrow drew your plan on the sketch too. Edit it any way you like.')}
  else toast('Plan ready. Want Marrow to draw it on the sketch?','Draw it',function(){drawPlanSketch(false)});
};
(function(){
  var org=$('#org');if(!org)return;
  var b=document.createElement('button');b.className='btn ghost sm';b.id='plan-draw';b.type='button';b.title='Draw the plan on the sketch (you can edit it after)';
  b.innerHTML='<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/><path d="M6.5 9v4.5a2 2 0 002 2H14"/></svg> Draw it';
  b.onclick=function(){drawPlanSketch(false)};
  org.parentNode.insertBefore(b,org);
})();
