const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const [,,name,ts]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+process.cwd()+'/'+name+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
if(ts){for(const t of ts.split(',')){await p.evaluate(t=>render(+t),t);await p.screenshot({path:name+'_k'+t+'.jpg',type:'jpeg',quality:80})}await b.close();return}
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','30',name+'_v.mp4']);
for(let k=0;k<Math.round(+process.env.DUR*30);k++){await p.evaluate(t=>render(t),k/30);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close()})();
