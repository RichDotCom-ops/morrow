import numpy as np, subprocess, wave
SR=44100; D=29.0; N=int(SR*D)
mus=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros((N,2)); rng=np.random.default_rng(5)
def put(buf,sig,at,g=1.0):
    i=int(at*SR)
    if sig.ndim==1: sig=np.stack([sig,sig],1)
    n=min(len(sig),N-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True,stdin=subprocess.DEVNULL).stdout
    return np.frombuffer(raw,'<i2').astype(float)/32768
def whoosh(dur=.5,hi=.3):
    n=int(dur*SR); x=rng.standard_normal(n); a=np.linspace(.02,hi,n); y=np.zeros(n); s=0.0
    for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
    y*=np.sin(np.linspace(0,np.pi,n))**2; return y/(np.abs(y).max()+1e-9)
def pop(f=900):
    n=int(.2*SR); tt=np.arange(n)/SR; return np.sin(2*np.pi*(f+500*np.exp(-tt*30))*tt)*np.exp(-tt*18)
def ding(f=1318):
    n=int(.9*SR); tt=np.arange(n)/SR; return (np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*2*f*tt))*np.exp(-tt*5)
def boom(f=60,d=1.4):
    n=int(d*SR); tt=np.arange(n)/SR; return np.sin(2*np.pi*(f+90*np.exp(-tt*6))*tt)*np.exp(-tt*3)
# music: soft pad + pulse, rising pitch
bpm=104; beat=60/bpm
for k,at in enumerate(np.arange(0,D-1,beat/2)):
    f=[196,261.6,220,246.9][(int(at/(beat*4)))%4]*(1 if k%2 else .5)*(1+at/60); n=int(.28*SR); tt=np.arange(n)/SR
    put(mus,np.sin(2*np.pi*f*tt)*np.exp(-tt*8),at,0.06)
for at in np.arange(0,22,beat):
    n=int(.3*SR); tt=np.arange(n)/SR; put(mus,np.sin(2*np.pi*(50+70*np.exp(-tt*30))*tt)*np.exp(-tt*9),at,0.16)
for at in np.arange(beat/2,22,beat):
    n=int(.08*SR); put(mus,rng.standard_normal(n)*np.exp(-np.arange(n)/SR*60),at,0.04)
for at in (6.9,9.5,11.0,13.2,15.8,18.8): put(sfx,whoosh(.5),at,.4)
for at in (4.4,8.3,10.9,12.3,14.9): put(sfx,ding(1318),at,.18); put(sfx,pop(700),at,.2)
for at in np.arange(3.8,4.4,.06): put(sfx,pop(1800),at,.07)
put(sfx,boom(70,.6),12.3,.2)
for k,at in enumerate(np.arange(15.9,17.2,.07)): put(sfx,pop(500+k*70),at,.07)
# lightning crack
n=int(.7*SR); put(sfx,rng.standard_normal(n)*np.exp(-np.arange(n)/SR*7),17.2,.45); put(sfx,boom(55,1.2),17.2,.35)
# core riser then boom + flash
n=int(1.7*SR); tt=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(120+900*(tt/1.7)**2)*tt)*(tt/1.7)*.5,18.9,.22)
put(sfx,boom(45,2.0),20.7,.5); put(sfx,whoosh(.9,.5),20.8,.5); put(sfx,ding(1760),21.9,.2)
put(sfx,pop(900),21.95,.25); put(sfx,ding(1318),23.55,.2); put(sfx,ding(1760),23.7,.15)
ST=(0.2,2.79,6.43,9.85,12.8,15.58,18.98,21.67,23.57)
for i,at in enumerate(ST): put(vo,load(f'v{i}.wav'),at,1.0)
env=np.abs(vo[:,0]); k=int(.08*SR); env=np.convolve(env,np.ones(k)/k,'same'); duck=1-0.5*np.clip(env*8,0,1)
out=mus*duck[:,None]+sfx*(1-.3*np.clip(env*8,0,1))[:,None]+vo*1.25
fo=int(.6*SR); out[-fo:]*=np.linspace(1,0,fo)[:,None]
out=np.tanh(out*.95); out/=np.abs(out).max()/0.92
with wave.open('snd.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
print('ok')
