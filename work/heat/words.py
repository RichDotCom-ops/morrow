import numpy as np, subprocess, json, re
ST=[0.2,2.79,6.43,9.85,12.8,15.58,18.98,21.67,23.57]
lines=open('lines2.txt').read().strip().split('\n')
W=[]
for i,(l,at) in enumerate(zip(lines,ST)):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f'v{i}.wav','-f','s16le','-ac','1','-ar','16000','-'],capture_output=True,stdin=subprocess.DEVNULL).stdout
    a=np.abs(np.frombuffer(raw,'<i2').astype(float)/32768)
    w=160; e=np.convolve(a,np.ones(w)/w,'same'); on=np.where(e>.01)[0]; s0,s1=on[0]/16000,on[-1]/16000
    ws=l.split(); wt=[len(re.sub(r'\W','',x))+2 for x in ws]; tot=sum(wt); c=s0
    for x,q in zip(ws,wt):
        d=(s1-s0)*q/tot; W.append({'w':x,'s':round(at+c,3),'e':round(at+c+d,3),'l':i}); c+=d
open('data.js','w').write('window.WORDS='+json.dumps(W)+';')
