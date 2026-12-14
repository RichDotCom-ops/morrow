#!/usr/bin/env python3
"""One-command launch-style reel: record real app footage, build, render, add music, mux.
Usage: python3 make_reel.py configs/<name>.json OUT.mp4 [--seed N]
Writes OUT.mp4 and OUT_sheet.jpg (7 frames of the final video side by side) to check in ONE look."""
import json,sys,os,subprocess,shutil,glob,socket,time,hashlib
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(os.path.join(HERE,'..','..'))
cfg_path,out=sys.argv[1],os.path.abspath(sys.argv[2]);cfg=json.load(open(cfg_path))
seed=int(sys.argv[sys.argv.index('--seed')+1]) if '--seed' in sys.argv else int(hashlib.md5(out.encode()).hexdigest(),16)%1000
W=os.path.join('/tmp','reel_'+str(os.getpid()));os.makedirs(W+'/fr',exist_ok=True)
def run(*a,**k):subprocess.run(a,check=True,**k)
# 1 local site
s=socket.socket()
if s.connect_ex(('127.0.0.1',8765)):subprocess.Popen(['python3','-m','http.server','8765'],cwd=REPO,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
s.close()
# 2 assets
for f in ['shot.js','snd.py']:shutil.copy(os.path.join(HERE,f),W)
shutil.copy(f'{REPO}/fonts/bricolage-grotesque-latin-opsz-normal.woff2',W+'/bricolage.woff2')
shutil.copy(f'{REPO}/fonts/inter-latin-wght-normal.woff2',W+'/inter.woff2')
for f in ['char_plain.png','char_laptop.png']:shutil.copy(f'{REPO}/marketing/carousel/assets/{f}',W)
run('python3','-B','-c',f"import sys;sys.path.insert(0,'{REPO}/marketing/carousel');import kit,cv2;cv2.imwrite('{W}/logo.png',kit.logo_png(400))")
# 3 record
run('node',os.path.join(HERE,'rec_cfg.js'),os.path.abspath(cfg_path),W+'/fr',cwd=W)
# 4 page
t=open(os.path.join(HERE,'template.html')).read()
L=lambda g:json.dumps(sorted(os.path.relpath(p,W) for p in glob.glob(f'{W}/fr/{g}_*.jpg')))
segs=cfg['segments'];assert len(segs)==3
assert all(len(w)<=8 for w in cfg['open']),'open words must be 8 characters or fewer each'
for k,sg in zip(['FA_','FB_','FC_'],segs):t=t.replace(k,L(sg['frames']),1)
R=[('style="font-size:66px;top:915px">Meet','style="font-size:66px;top:915px">'+cfg['open'][0]),
   ('style="font-size:66px;top:915px">Marrow','style="font-size:66px;top:915px">'+cfg['open'][1]),
   ('>Marrow is your<','>'+cfg['line1']+'<'),('top:1210px">team&rsquo;s memory.','top:1210px">'+cfg['line2']),
   ("'take the notes',[600,270,900,330]",f"{json.dumps(segs[0]['label'])},{segs[0]['crop']}"),
   ("'sketch the idea',[330,380,1570,820]",f"{json.dumps(segs[1]['label'])},{segs[1]['crop']}"),
   ("'get the plan.',[140,250,1110,900]",f"{json.dumps(segs[2]['label'])},{segs[2]['crop']}"),
   ('font-size:54px;color:#444">your team&rsquo;s memory.','font-size:54px;color:#444">'+cfg['end'])]
for a,b in R:
    assert a in t,a;t=t.replace(a,b,1)
open(W+'/r.html','w').write(t)
# 5 render + sound + mux
run('node','shot.js','r',cwd=W,env={**os.environ,'DUR':'13.6'})
run('python3','snd.py',cwd=W,env={**os.environ,'SEED':str(seed),'KEY':str([0,2,-3,5,-1,3,-2][seed%7]),'BPM':str(104+seed%16),'CLICKS':cfg.get('clicks','')})
run('ffmpeg','-loglevel','error','-y','-i',W+'/r_v.mp4','-i',W+'/snd.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out)
# 6 contact sheet of the final video
import cv2,numpy as np
cap=cv2.VideoCapture(out);ims=[]
for ts in [1.0,3.0,4.9,6.4,8.6,10.8,12.6]:
    cap.set(cv2.CAP_PROP_POS_MSEC,ts*1000);ok,f=cap.read();ims.append(cv2.resize(f,(360,640)))
cv2.imwrite(out[:-4]+'_sheet.jpg',np.vstack([np.hstack(ims[:4]),np.hstack(ims[4:]+[np.full_like(ims[0],255)])]),[cv2.IMWRITE_JPEG_QUALITY,80])
[shutil.copy(f,os.path.dirname(out)) for f in glob.glob(W+"/fr/full_*.png")];shutil.rmtree(W);print('done',out)
