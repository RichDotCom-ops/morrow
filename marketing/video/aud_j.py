import numpy as np, soundfile as sf, sys
from scipy.signal import resample_poly
X=sys.argv[1]
C={'a':dict(D=22.1,END=19.4,T=[0.3,1.75,3.7,5.4,8.1,13.4,15.9],cuts=(3.5,5.3,8.0,13.2,15.8),pops=[5.5]+[6.7+i*.2 for i in range(5)],chime=19.45,extra=[(16.3,'up')]),
   'j':dict(D=28.6,END=24.4,T=[0.3,5.7,8.7,11.5,14.2,17.4,19.6,22.0,24.6],cuts=(8.6,11.6,14.2,17.2,21.6),pops=[14.3,15.35],chime=24.45,extra=[(0.55,'up'),(11.5,'up')]),
   'b':dict(D=20.3,END=17.6,T=[0.3,1.85,3.9,6.6,9.6,12.8,15.6],cuts=(3.6,6.5,9.5,12.6,15.5),pops=[3.95+(i//3)*.8+(i%3)*.15 for i in range(9)],chime=17.65,extra=[(15.7+i*.4,'tick') for i in range(4)])}[X]
sr=44100;D=C['D'];n=int(sr*D);rng=np.random.default_rng(6)
def nf(m):return 440*2**((m-69)/12)
mus=np.zeros(n);prog=[[45,52,57,60],[41,48,53,57],[36,43,48,52],[43,50,55,59]];bar=3.2
for i in range(int(D/bar)+1):
    s=int(i*bar*sr);e=min(n,int((i+1)*bar*sr));tt=np.arange(e-s)/sr
    for m in prog[i%4]:
        f=nf(m+12);mus[s:e]+=0.03*np.minimum(1,tt/0.8)*np.exp(-tt*0.25)*sum(np.sin(2*np.pi*f*(1+d)*tt) for d in(-.003,0,.003))/3
    mus[s:e]+=0.07*np.sin(2*np.pi*nf(prog[i%4][0])*tt)*np.minimum(1,tt/0.3)*np.exp(-tt*0.5)
    for k in range(8):
        T=i*bar+k*0.4;st=int(T*sr);en=min(n,st+int(0.6*sr))
        if st<n:tk=np.arange(en-st)/sr;mus[st:en]+=0.025*np.sin(2*np.pi*nf(prog[i%4][[3,2,1,2,3,1,2,0][k]]+24)*tk)*np.exp(-tk*5)
fade=np.ones(n);fade[:sr]=np.linspace(0,1,sr);fade[-2*sr:]=np.linspace(1,0,2*sr);mus*=fade;mus=mus/np.abs(mus).max()*.32
fx=np.zeros(n)
def add(T,sig,g=1):
    s=int(T*sr);e=min(n,s+len(sig));fx[s:e]+=g*sig[:e-s]
def whoosh(d=.5):
    x=rng.standard_normal(int(d*sr));y=np.zeros_like(x);p=0;a=np.exp(-2*np.pi*np.linspace(400,3000,len(x))/sr)
    for i in range(len(x)):p=(1-a[i])*x[i]+a[i]*p;y[i]=p
    tt=np.arange(len(x))/sr;return y/np.abs(y).max()*np.sin(np.pi*tt/d)**2*.35
def ding():tt=np.arange(int(.35*sr))/sr;return (np.sin(2*np.pi*1320*tt)+.5*np.sin(2*np.pi*1980*tt))*np.exp(-tt*12)*.18
def pop(f=900):tt=np.arange(int(.12*sr))/sr;return np.sin(2*np.pi*(f+700*np.exp(-tt*50))*tt)*np.exp(-tt*30)*.22
def tick():tt=np.arange(int(.15*sr))/sr;return np.sin(2*np.pi*1500*tt)*np.exp(-tt*35)*.25
def up():tt=np.arange(int(.6*sr))/sr;return np.sin(2*np.pi*(400+900*tt)*tt)*np.exp(-tt*4)*.18
def chime():
    tt=np.arange(int(2.2*sr))/sr;return sum(np.sin(2*np.pi*f*tt)*np.exp(-tt*1.8)*(tt>k*.06) for k,f in enumerate([659.3,880,1108.7,1318.5]))*.12
for c0 in C['cuts']:add(c0-.25,whoosh(.5))
for T in C['pops']:add(T,ding() if X in 'aj' else pop(800),.9)
for T,k in C['extra']:add(T,tick() if k=='tick' else up())
add(C['chime'],chime())
vo=np.zeros(n)
for i,T in enumerate(C['T']):
    a,_=sf.read(f'tts/{X}{i}.wav');a=resample_poly(a,147,80);a=a/np.abs(a).max()*.85
    s=int(T*sr);e=min(n,s+len(a));vo[s:e]+=a[:e-s]
env=np.convolve((np.abs(vo)>.01).astype(float),np.ones(int(.2*sr))/int(.2*sr),'same')
mix=(mus+fx)*(1-.45*np.clip(env*3,0,1))+vo;mix=mix/max(1,np.abs(mix).max()/.95)
sf.write(f'final_{X}.wav',mix,sr,subtype='PCM_16')
