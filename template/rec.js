const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+process.cwd()+'/video.html');
await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>render(5));await p.waitForTimeout(500);const SC=await p.evaluate(()=>SCT);const only=process.env.TS;
if(only){for(const t of only.split(',')){await p.evaluate(t=>render(+t),t);await p.screenshot({path:'k'+t+'.jpg',type:'jpeg',quality:80})}await b.close();return}
for(let i=0;i<SC.length;i++){if(process.env.ONLY&&+process.env.ONLY!==i)continue;const [a,z]=SC[i];const n=Math.round((z-a)*30);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','30','tmp'+i+'.mp4']);
 for(let k=0;k<n;k++){await p.evaluate(t=>render(t),a+k/30);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code!==0)throw new Error('ffmpeg '+code);fs.renameSync('tmp'+i+'.mp4','scene'+i+'.mp4');console.log('scene',i)}
await b.close()})();
