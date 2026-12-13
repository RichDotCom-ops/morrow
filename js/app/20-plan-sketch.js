"use strict";
/* ---------- draw the plan on the sketch: decisions, actions (with owners and dates) and blockers as boxes and arrows ----------
   The drawing is normal sketch shapes, so people can move, edit or delete any part. Shapes made here carry pl:1 so a redraw replaces only them. */
function planShapes(){
  var P=cur&&cur.plan;if(!P)return null;
  var sec=[['Decisions',P.d||[]],['Action items',P.a||[]],['Blockers',P.b||[]]].filter(function(s){return s[1].length});
  if(!sec.length)return null;
  // a real diagram: the summary on top, each section fans out to the side, items sit in a grid (2 across) under their section
  var bw=document.querySelector('.bw'),VW=bw&&bw.clientWidth||1000,VH=bw&&bw.clientHeight||640,wide=VW>=560;
  var bwid=200,bh=62,gx=24,gy=26,secGap=56,o=[];
  var lab=function(it){var s=toStr(it.t).slice(0,64);if(it.o&&it.o.length)s+=' · '+it.o.map(function(x){return '@'+x}).join(' ');if(it.due)s+=' · '+fmtDue(it.due);return s};
  // each section block: header + items in a grid of up to 2 columns
  var blocks=sec.map(function(s){var items=s[1].slice(0,8),cols=wide&&items.length>2?2:1;var w=cols*bwid+(cols-1)*gx;var rows=Math.ceil(items.length/cols);return{name:s[0],all:s[1],items:items,cols:cols,w:w,h:52+gy+rows*(bh+gy)+(s[1].length>8?44:0)}});
  var x=0,y0=130,positions=[];
  if(wide){blocks.forEach(function(B){positions.push([x,y0]);x+=B.w+secGap});}
  else{var yy=y0;blocks.forEach(function(B){positions.push([0,yy]);yy+=B.h+40;x=Math.max(x,B.w+secGap)})}
  var totalW=x-secGap;
  var rootW=Math.min(Math.max(280,totalW*.55),520),rootX=(totalW-rootW)/2;
  o.push({t:'box',x:rootX,y:0,w:rootW,h:72,l:toStr(P.sum||cur.title||'Meeting plan').slice(0,110),pl:1});
  blocks.forEach(function(B,i){
    var bx=positions[i][0],by=positions[i][1],cxm=bx+B.w/2;
    // root -> section (curving out to the side on wide screens)
    o.push({t:'arrow',x:rootX+rootW/2+(wide?(i-(blocks.length-1)/2)*Math.min(140,rootW/3):0),y:72,x2:cxm,y2:by,pl:1});
    o.push({t:'circ',x:bx+B.w/2-110,y:by,w:220,h:52,l:B.name+' ('+B.all.length+')',pl:1});
    B.items.forEach(function(it,k){
      var c=k%B.cols,r=Math.floor(k/B.cols),ix=bx+c*(bwid+gx),iy=by+52+gy+r*(bh+gy);
      if(r===0)o.push({t:'arrow',x:cxm,y:by+52,x2:ix+bwid/2,y2:iy,pl:1});
      else o.push({t:'arrow',x:ix+bwid/2,y:iy-gy,x2:ix+bwid/2,y2:iy,pl:1});
      o.push({t:'box',x:ix,y:iy,w:bwid,h:bh,l:lab(it),pl:1});
    });
    if(B.all.length>8){var ry=by+52+gy+Math.ceil(B.items.length/B.cols)*(bh+gy);o.push({t:'box',x:bx,y:ry,w:B.w,h:40,l:'+'+(B.all.length-8)+' more in the plan',pl:1})}
  });
  // fit the whole drawing on screen
  var maxY=0;blocks.forEach(function(B,i){maxY=Math.max(maxY,positions[i][1]+B.h)});
  var sc=Math.max(MINSCALE||.25,Math.min(1,(VW-40)/(totalW||1),(VH-40)/(maxY||1)));
  vscale=sc;vx=(VW-totalW*sc)/2;vy=Math.max(16,(VH-maxY*sc)/2);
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
