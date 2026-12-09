import numpy as np,wave
sr=44100;dur=16.5;n=int(sr*dur);rng=np.random.default_rng(5);out=np.zeros(n)
def put(s,t,g=1):
    i=int(t*sr);e=min(n,i+len(s))
    if i<n:out[i:e]+=s[:e-i]*g
def lp(x,a):
    y=np.zeros_like(x);s=0
    for k in range(len(x)):s+=a*(x[k]-s);y[k]=s
    return y
f=lambda m:440*2**((m-69)/12)
prog=[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]];bpm=88;beat=60/bpm;bar=4*beat;t=0;c=0
tk=np.arange(int(.3*sr))/sr;kick=np.sin(2*np.pi*(48+60*np.exp(-tk*30))*tk)*np.exp(-tk*10)*.45
th=np.arange(int(.04*sr))/sr;hat=rng.standard_normal(len(th))*np.exp(-th*110)*.03
ts=np.arange(int(.15*sr))/sr;sn=lp(rng.standard_normal(len(ts)),.3)*np.exp(-ts*30)*.15
while t<dur:
    L=int(bar*sr);tt=np.arange(L)/sr;env=np.minimum(1,tt/.4)*np.exp(-tt*.3)
    put(sum(np.sin(2*np.pi*f(m+12)*tt)+.25*np.sin(2*np.pi*f(m+24)*tt) for m in prog[c%4][1:])*env*.045,t)
    put(np.sin(2*np.pi*f(prog[c%4][0])*tt)*np.exp(-tt*1.0)*.2,t)
    for k in range(4):
        if k in(0,2):put(kick,t+k*beat)
        if k in(1,3):put(sn,t+k*beat)
        put(hat,t+k*beat+beat/2)
    t+=bar;c+=1
out=lp(out,.32)
# box thuds: right figure places at T0+P*(i)+0.75P
tb=np.arange(int(.12*sr))/sr;thud=np.sin(2*np.pi*140*tb)*np.exp(-tb*35)*.35
for i in range(11):put(thud,1.0+1.1*i+0.825)
put(thud*0.8,11.2)
fi=int(.4*sr);out[:fi]*=np.linspace(0,1,fi);fo=int(1.5*sr);out[-fo:]*=np.linspace(1,0,fo)
out=out/np.max(np.abs(out))*.85
w=wave.open('duo.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((out*32767).astype(np.int16).tobytes());w.close()
