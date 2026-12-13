import numpy as np, soundfile as sf
sr=44100; D=21.0; n=int(sr*D); rng=np.random.default_rng(11); beat=0.5
def nf(m): return 440*2**((m-69)/12)
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/sr); y=np.zeros_like(x); p=0
    for i in range(len(x)): p=(1-a)*x[i]+a*p; y[i]=p
    return y
def env_at(T,d,tt): return tt
mus=np.zeros(n); t=np.arange(n)/sr
# pads (Am F C G), filtered open after drop
prog=[57,53,48,55]
pad=np.zeros(n)
for i in range(int(D/2)+1):
    s=int(i*2*sr); e=min(n,int((i+1)*2*sr)); tt=np.arange(e-s)/sr; r=prog[i%4]
    for m in (r,r+3 if r in(57,) else r+4,r+7,r+12):
        f=nf(m); pad[s:e]+=sum(np.sin(2*np.pi*f*(1+d)*tt) for d in(-0.004,0,0.004))/3*np.minimum(1,tt/0.08)
pad*=0.05
pump=np.ones(n)
def kick(T,g=1):
    s=int(T*sr); e=min(n,s+int(0.4*sr)); tk=np.arange(e-s)/sr
    mus[s:e]+=g*0.9*np.exp(-tk*9)*np.sin(2*np.pi*(45*tk+ (130/30)*(1-np.exp(-tk*30))))
    pump[s:e]=np.minimum(pump[s:e],0.35+0.65*np.minimum(1,tk/0.25))
def clap(T):
    s=int(T*sr); e=min(n,s+int(0.25*sr)); x=rng.standard_normal(e-s); tk=np.arange(e-s)/sr
    x=x-lp(x,1200); mus[s:e]+=0.35*x*np.exp(-tk*18)
def hat(T,g=0.12):
    s=int(T*sr); e=min(n,s+int(0.05*sr)); x=rng.standard_normal(e-s); x=x-lp(x,7000); mus[s:e]+=g*x*np.exp(-np.arange(e-s)/sr*80)
def bass(T,m,d=0.24):
    s=int(T*sr); e=min(n,s+int(d*sr)); tk=np.arange(e-s)/sr; f=nf(m)
    mus[s:e]+=0.22*np.tanh(3*np.sin(2*np.pi*f*tk))*np.exp(-tk*4)
# intro hits 0-4: kick on slams, sparse
for T in (0.0,0.5,1.0,1.5): kick(T,0.9)
for k in range(8): hat(2.0+k*0.25,0.05)
# main groove 4.0-17.5
for k in range(int(4.0/beat),int(17.5/beat)):
    T=k*beat; kick(T)
    if k%2: clap(T)
    hat(T+0.25); hat(T+0.125,0.05); hat(T+0.375,0.05)
    r=prog[int(T/2)%4]-24; bass(T+0.25,r); bass(T+0.375,r+12 if k%4==3 else r,0.12)
# outro 17.5+
kick(17.5,1.1)
mus+=pad*np.where(t<4,0.6,1.0)
mus*=pump
fo=np.ones(n); fo[-int(2.5*sr):]=np.linspace(1,0,int(2.5*sr))**1.5; mus*=fo
mus=np.tanh(mus*1.2)*0.55
fx=np.zeros(n)
def add(T,sig,g=1):
    s=int(T*sr); e=min(n,s+len(sig)); fx[s:e]+=g*sig[:e-s]
def noise(d): return rng.standard_normal(int(d*sr))
def whoosh(d=0.4):
    x=noise(d); tt=np.arange(len(x))/sr; y=lp(x,2500); return (y/np.abs(y).max())*np.sin(np.pi*tt/d)**1.5*0.5
def riser(d):
    x=noise(d); tt=np.arange(len(x))/sr; y=x-lp(x,800); return y/np.abs(y).max()*(tt/d)**2.5*0.4 + 0.2*np.sin(2*np.pi*(150*tt+600*tt**2/d))*(tt/d)**2
def sub(): tt=np.arange(int(1.4*sr))/sr; return np.sin(2*np.pi*(30+60*np.exp(-tt*6))*tt)*np.exp(-tt*2.2)*0.9
def glitch():
    x=np.zeros(int(0.35*sr))
    for k in range(7): s=int(k*0.045*sr); x[s:s+int(0.02*sr)]=rng.standard_normal(int(0.02*sr))*0.4*np.sign(np.sin(np.arange(int(0.02*sr))*0.9))
    return x
def tick(): tt=np.arange(int(0.05*sr))/sr; return np.sin(2*np.pi*3200*tt)*np.exp(-tt*120)*0.25
def pop(f=600): tt=np.arange(int(0.15*sr))/sr; return np.sin(2*np.pi*(f+800*np.exp(-tt*50))*tt)*np.exp(-tt*28)*0.45
def chime():
    tt=np.arange(int(2.5*sr))/sr; s=0
    for k,f in enumerate([659.3,880,1108.7,1318.5]): s=s+np.sin(2*np.pi*f*tt)*np.exp(-tt*1.6)*(tt>k*0.05)
    return s*0.16
add(1.55,glitch())
for T in (2.1,3.2,3.45): add(T,pop(900 if T!=3.2 else 600))
add(2.0,riser(2.0),0.8); add(3.85,whoosh(0.3),0.8); add(4.0,sub()); add(4.05,pop(400),1.2)
for T in (5.5,7.0,8.5,10.0,11.5,13.5,15.5): add(T-0.2,whoosh(0.45),1.0)
for k in range(6): add(5.5+k*0.03*3+0.0,tick(),0.0)
add(10.4,pop(1000),0.6)
add(16.9,riser(0.6),0.5); add(17.5,sub(),0.8); add(17.6,chime())
mix=mus+fx; mix=np.tanh(mix*1.1)*0.92
sf.write('final.wav',mix,sr,subtype='PCM_16')
