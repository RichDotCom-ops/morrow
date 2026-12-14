import numpy as np,wave,os
SEED=int(os.environ.get('SEED',9));KEY=int(os.environ.get('KEY',0));BPM=float(os.environ.get('BPM',112))
sr=44100;dur=13.6;n=int(sr*dur);o=np.zeros(n);rng=np.random.default_rng(SEED)
def put(s,t,g=1):
    i=int(t*sr);e=min(n,i+len(s));o[i:e]+=s[:e-i]*g
f=lambda m:440*2**((m-69)/12)
def pl(m,L=.5,d=6):
    tt=np.arange(int(L*sr))/sr;return (np.sin(2*np.pi*f(m)*tt)+.25*np.sin(4*np.pi*f(m)*tt))*np.exp(-tt*d)
b=60/BPM;prog=[[m+KEY for m in c] for c in [[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]]]
for k in range(int(dur/(b/2))):
    ch=prog[(k//8)%4];put(pl(ch[k%4]+12,.4,8)*.12,k*b/2)
    if k%4==0:put(pl(ch[0]-12,1.2,2)*.22,k*b/2)
    tk=np.arange(int(.03*sr))/sr
    if k%2==1:put(rng.standard_normal(len(tk))*np.exp(-tk*150)*.03,k*b/2)
cl=np.arange(int(.02*sr))/sr;click=rng.standard_normal(len(cl))*np.exp(-cl*300)*.35
put(click,4.7)
for t in [float(x) for x in os.environ.get('CLICKS','').split(',') if x]:put(click*.6,t)
for k in range(53):put(click*.25,5.3+k/30+0.01*(k%3))
for t0 in [5.3,7.3,9.3,11.2]:
    wh=np.arange(int(.3*sr))/sr;put(np.convolve(rng.standard_normal(len(wh)),np.ones(25)/25,'same')*np.sin(np.pi*wh/.3)*.2,t0-.15)
for k,m in enumerate([72+KEY,76+KEY,79+KEY,84+KEY]):put(pl(m,1.5,2.5)*.2,11.25+k*.08)
fo=int(.8*sr);o[-fo:]*=np.linspace(1,0,fo);o=o/np.max(np.abs(o))*.85
w=wave.open('snd.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((o*32767).astype(np.int16).tobytes());w.close()
