const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-cl(x),3),pr=(t,a,d)=>cl((t-a)/d),io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const back=x=>{x=cl(x);const c=1.8;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};const lerp=(a,b,k)=>a+(b-a)*k;
const el=x=>{x=cl(x);if(x===0||x===1)return x;return Math.pow(2,-10*x)*Math.sin((x*10-.75)*2*Math.PI/3)+1};
let o,T;const P=s=>o.push(s);const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const LIME='#b6f36a',DG='#0e2415',GR='#1f8a4c';
function rr(x,y,w,h,r){r=Math.min(r,h/2,w/2);return `M${x+r},${y}H${x+w-r}A${r},${r} 0 0 1 ${x+w},${y+r}V${y+h-r}A${r},${r} 0 0 1 ${x+w-r},${y+h}H${x+r}A${r},${r} 0 0 1 ${x},${y+h-r}V${y+r}A${r},${r} 0 0 1 ${x+r},${y}Z`}
function TX(s,x,y,f){f=Object.assign({size:60,font:'Archivo Black',c:'#fff',anchor:'middle',w:'normal'},f);P(`<text x="${x}" y="${y}" text-anchor="${f.anchor}" font-family="${f.font}" font-weight="${f.w}" font-size="${f.size}" fill="${f.c}" ${f.op!=null?`opacity="${f.op}"`:''} ${f.st?`stroke="${f.st}" stroke-width="${f.sw||10}" stroke-linejoin="round"`:''}>${esc(s)}</text>`)}
function G(tr,fn,op){P(`<g transform="${tr}"${op!=null?` opacity="${op}"`:''}>`);fn();P('</g>')}
function spark(x,y,s,c,op){P(`<path d="M${x},${y-s*2}L${x+s*.45},${y-s*.45}L${x+s*2},${y}L${x+s*.45},${y+s*.45}L${x},${y+s*2}L${x-s*.45},${y+s*.45}L${x-s*2},${y}L${x-s*.45},${y-s*.45}Z" fill="${c}" opacity="${op}"/>`)}
const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
