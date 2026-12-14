// Records real Marrow guest-canvas footage from a JSON config. Usage: node rec_cfg.js cfg.json outdir
const {chromium}=require('playwright');const fs=require('fs');
const cfg=JSON.parse(fs.readFileSync(process.argv[2]));const OUT=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
p.on('dialog',d=>d.accept(cfg.title));
await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2000);
await p.evaluate(()=>{try{localStorage.clear()}catch(e){}});
await p.evaluate(()=>go('app','draft'));await p.waitForTimeout(2500);
for(const t of ['Essential only','Skip']){const l=p.getByRole('button',{name:t,exact:true});if(await l.count())await l.first().click().catch(()=>{});await p.waitForTimeout(400)}
await p.addStyleTag({content:'#demo-bar{display:none!important}.toast,#toast{display:none!important}'});
await p.evaluate(t=>{cur.title=t;document.getElementById('title').value=t;const n=document.getElementById('notes');n.value='';n.dispatchEvent(new Event('input',{bubbles:true}))},cfg.title);
const cnt={};const shot=async(seg)=>{if(!seg)return;cnt[seg]=(cnt[seg]||0);await p.screenshot({path:`${OUT}/${seg}_${String(cnt[seg]++).padStart(4,'0')}.jpg`,type:'jpeg',quality:88})};
const tab=async n=>{await p.getByRole('button',{name:n,exact:true}).first().click();await p.waitForTimeout(600)};
let cv;const X=x=>cv.x+x*cv.width,Y=y=>cv.y+y*cv.height;
for(const s of cfg.steps){const seg=s.seg;
 if(s.do==='type'){await tab('Document');await p.click('#notes');await p.keyboard.press('End');for(let i=0;i<s.text.length;i+=4){await p.keyboard.type(s.text.slice(i,i+4));await shot(seg)}}
 else if(s.do==='canvas'){await tab('Canvas');cv=await p.locator('#cv').boundingBox()}
 else if(s.do==='drag'){const [x0,y0,x1,y1]=s.at,n=s.steps||8;await p.click(`[data-t="${s.tool}"]`);await p.mouse.move(X(x0),Y(y0));await p.mouse.down();for(let k=1;k<=n;k++){await p.mouse.move(X(x0+(x1-x0)*k/n),Y(y0+(y1-y0)*k/n));await shot(seg)}await p.mouse.up();await shot(seg)}
 else if(s.do==='sticky'){await p.click('[data-t="sticky"]');await p.mouse.click(X(s.at[0]),Y(s.at[1]));await p.waitForTimeout(300);for(let i=0;i<s.text.length;i+=3){await p.keyboard.type(s.text.slice(i,i+3));await shot(seg)}await p.keyboard.press('Enter');await p.waitForTimeout(200);await shot(seg)}
 else if(s.do==='organize'){await tab('Plan');await p.click('#org');for(let i=0;i<(s.frames||45);i++){await p.waitForTimeout(50);await shot(seg)}}
 else if(s.do==='zoom'){for(let i=0;i<s.n;i++){await p.click('#zoom-in');await p.waitForTimeout(150)}}
 else if(s.do==='plan'){await tab('Plan')}
 else if(s.do==='check'){const bx=p.locator('#plan input[type=checkbox], #plan .ck, #plan [role=checkbox]');for(const j of s.items){await bx.nth(j).click().catch(()=>{});for(let i=0;i<14;i++){await p.waitForTimeout(30);await shot(seg)}}}
 else if(s.do==='view'){await tab(s.name)}
 else if(s.do==='hold'){for(let i=0;i<s.frames;i++)await shot(seg)}
 else if(s.do==='wait'){await p.waitForTimeout(s.ms)}
 if(s.full)await p.screenshot({path:`${OUT}/full_${s.full}.png`});
}
console.log(JSON.stringify(cnt));await b.close()})();
