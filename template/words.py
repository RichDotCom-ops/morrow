import numpy as np, subprocess, json, re
ST=[0.2,2.85,5.55,8.8,11.6,12.7,15.25,18.1,19.9,23.4]
lines=open('lines2.txt').read().strip().split('\n')
W=[]
for i,(l,at) in enumerate(zip(lines,ST)):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f'v{i}.wav','-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    a=np.abs(np.frombuffer(raw,'<i2').astype(float)/32768)
    w=160; e=np.convolve(a,np.ones(w)/w,'same'); on=np.where(e>.01)[0]; s0,s1=on[0]/16000,on[-1]/16000
    # silences between sentences: find gaps >120ms to split sentences
    loud=e>.01; segs=[];st=None;gap=0
    for k,v in enumerate(loud):
        if v:
            if st is None: st=k
            last=k
        elif st is not None and k-last>int(.12*16000): segs.append((st/16000,last/16000)); st=None
    if st is not None: segs.append((st/16000,last/16000))
    sents=[s for s in re.split(r'(?<=[.?!,])\s+',l) if s]
    # match sentence pieces to segs greedily by count; if mismatch, use whole span
    pieces=[]
    if len(segs)==len(sents): pieces=list(zip(sents,segs))
    else: pieces=[(l,(s0,s1))]
    for txt,(a0,a1) in pieces:
        ws=txt.split(); wt=[len(re.sub(r'\W','',x))+2 for x in ws]; tot=sum(wt); c=a0
        for x,q in zip(ws,wt):
            d=(a1-a0)*q/tot; W.append({'w':x,'s':round(at+c,3),'e':round(at+c+d,3),'l':i}); c+=d
    print(i,len(segs),len(sents))
open('data.js','w').write('window.WORDS='+json.dumps(W)+';')
for x in W: print(x['w'],x['s'],x['e'])
