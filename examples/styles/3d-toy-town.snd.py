import numpy as np, subprocess, wave
SR=44100; D=19.4; N=int(SR*D)
mus=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros((N,2)); rng=np.random.default_rng(3)
def put(buf,sig,at,g=1.0):
    i=int(at*SR)
    if sig.ndim==1: sig=np.stack([sig,sig],1)
    n=min(len(sig),N-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,'<i2').astype(float)/32768
def lp(x,a):
    y=np.zeros_like(x);s=0.0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
bpm=108; beat=60/bpm
for k,at in enumerate(np.arange(0,D-1,beat/2)):
    f=[196,261.6,220,246.9][(int(at/(beat*4)))%4]*(1 if k%2 else .5); n=int(.28*SR); tt=np.arange(n)/SR
    put(mus,np.sin(2*np.pi*f*tt)*np.exp(-tt*8),at,0.07)
for at in np.arange(0,D-1,beat):
    n=int(.3*SR); tt=np.arange(n)/SR
    put(mus,np.sin(2*np.pi*(50+70*np.exp(-tt*30))*tt)*np.exp(-tt*9),at,0.2)
for at in np.arange(beat/2,D-1,beat):
    n=int(.08*SR); put(mus,rng.standard_normal(n)*np.exp(-np.arange(n)/SR*60),at,0.05)
def pop(f=900):
    n=int(.2*SR); tt=np.arange(n)/SR; return np.sin(2*np.pi*(f+500*np.exp(-tt*30))*tt)*np.exp(-tt*18)
def whoosh(dur=.4):
    n=int(dur*SR); x=rng.standard_normal(n); a=np.linspace(.02,.3,n); y=np.zeros(n); s=0.0
    for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
    y*=np.sin(np.linspace(0,np.pi,n))**2; return y/(np.abs(y).max()+1e-9)
def ding(f=1318):
    n=int(.9*SR); tt=np.arange(n)/SR; return (np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*2*f*tt))*np.exp(-tt*5)
for at in (2.6,4.9,7.7,10.3,13.5): put(sfx,whoosh(.4),at-.2,.45)
for at in np.arange(.4,2.5,.35): put(sfx,pop(1500),at,.12)
n=int(.9*SR); tt=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(300+1500*seg_(tt))*tt)*np.exp(-tt*3),3.9,.25) if False else None
for k_,at in enumerate(np.arange(3.9,4.7,.08)): put(sfx,pop(500+k_*120),at,.14)
put(sfx,ding(1318),4.7,.2);put(sfx,ding(1760),4.85,.14)
n=int(1.2*SR); tt=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(260-90*tt)*tt*1.0)*np.exp(-tt*2.5),9.0,.35)
for k_,at in enumerate(np.arange(10.6,13.0,.15)): put(sfx,pop(400+k_*55),at,.09)
put(sfx,ding(1318),13.0,.22);put(sfx,ding(1760),13.15,.15);put(sfx,ding(1568),15.4,.16)
ST=(0.3,2.7,5.0,7.8,10.4,13.6)
for i,at in enumerate(ST): put(vo,load(f'v{i}.wav'),at,1.0)
env=np.abs(vo[:,0]); k=int(.08*SR); env=np.convolve(env,np.ones(k)/k,'same'); duck=1-0.5*np.clip(env*8,0,1)
out=mus*duck[:,None]+sfx*(1-.3*np.clip(env*8,0,1))[:,None]+vo*1.25
fo=int(.5*SR); out[-fo:]*=np.linspace(1,0,fo)[:,None]
out=np.tanh(out*.95); out/=np.abs(out).max()/0.92
with wave.open('snd.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
print('ok')
