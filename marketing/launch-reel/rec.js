const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
p.on('dialog',d=>d.accept('Beta launch'));
await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2000);
await p.evaluate(()=>{try{localStorage.clear()}catch(e){}});
await p.evaluate(()=>go('app','draft'));await p.waitForTimeout(2500);
for(const t of ['Essential only','Skip']){const l=p.getByRole('button',{name:t,exact:true});if(await l.count())await l.first().click().catch(()=>{});await p.waitForTimeout(400)}
await p.addStyleTag({content:'#demo-bar{display:none!important}.toast,#toast{display:none!important}'});
await p.evaluate(()=>{cur.title='Client sync';document.getElementById('title').value='Client sync';const n=document.getElementById('notes');n.value='';n.dispatchEvent(new Event('input',{bubbles:true}))});
let k=0;const shot=async(seg)=>{await p.screenshot({path:`fr/${seg}_${String(k++).padStart(4,'0')}.png`})};
// R1 typing
await p.getByRole('button',{name:'Document',exact:true}).first().click();await p.waitForTimeout(600);await p.click('#notes');
const txt='Decision: ship the beta on Monday.\nAction: @Sam sends the client deck by Friday.\nAction: @Priya writes the launch email.\nBlocker: legal is still reviewing the privacy page.';
k=0;for(let i=0;i<txt.length;i+=4){await p.keyboard.type(txt.slice(i,i+4));await shot('a')}
for(let i=0;i<10;i++)await shot('a');
// R2 canvas drawing
await p.getByRole('button',{name:'Canvas',exact:true}).first().click();await p.waitForTimeout(800);
const cv=await p.locator('#cv').boundingBox();const X=x=>cv.x+x*cv.width,Y=y=>cv.y+y*cv.height;
k=0;for(let i=0;i<4;i++)await shot('b');
const drag=async(tool,x0,y0,x1,y1,steps=10)=>{await p.click(`[data-t="${tool}"]`);await p.mouse.move(X(x0),Y(y0));await p.mouse.down();for(let s=1;s<=steps;s++){await p.mouse.move(X(x0+(x1-x0)*s/steps),Y(y0+(y1-y0)*s/steps));await shot('b')}await p.mouse.up();await shot('b')};
await drag('box',.12,.25,.36,.55);
await drag('arrow',.39,.40,.55,.40,8);
await drag('circ',.60,.22,.86,.62);
await drag('box',.36,.68,.62,.88,8);
await p.click('[data-t="sticky"]');await p.mouse.click(X(.16),Y(.70));await p.waitForTimeout(400);for(const ch of ['Bet','a la','unch']){await p.keyboard.type(ch);await shot('b')}await p.keyboard.press('Enter');await p.waitForTimeout(300);for(let i=0;i<10;i++)await shot('b');
// R3 plan
await p.getByRole('button',{name:'Plan',exact:true}).first().click();await p.waitForTimeout(700);
await p.click('#org');k=0;for(let i=0;i<30;i++){await p.waitForTimeout(60);await shot('c')}
await b.close()})();
