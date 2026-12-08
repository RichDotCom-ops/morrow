import numpy as np, subprocess, wave
SR=44100; D=29.4; N=int(SR*D)
mus=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros((N,2)); rng=np.random.default_rng(5)
def put(buf,sig,at,g=1.0):
    i=int(at*SR)
    if sig.ndim==1: sig=np.stack([sig,sig],1)
    n=min(len(sig),N-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,'<i2').astype(float)/32768
def lpf(x,a):
    from scipy.signal import lfilter
    return lfilter([a],[1,-(1-a)],x)
def piano(f,dur=2.4,vel=1.0):
    n=int(dur*SR); t=np.arange(n)/SR
    s=sum(a*np.sin(2*np.pi*f*h*t*(1+.0003*h*h))*np.exp(-t*(1.6+1.1*h)) for h,a in ((1,1),(2,.5),(3,.28),(4,.14),(5,.07)))
    s*=np.minimum(1,t/.006); return s*vel
def pad(f,dur,g=1.0):
    n=int(dur*SR); t=np.arange(n)/SR
    s=sum(np.sin(2*np.pi*f*d*t+p) for d,p in ((1,0),(1.004,1),(.996,2),(2.003,.5)))/4
    env=np.minimum(1,t/1.2)*np.minimum(1,(dur-t)/1.2); return s*env*g
# chords (Am F C G), root notes
ch=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
roots=[110,87.3,130.8,98]
bar=3.6  # seconds per chord
nb=int(D/bar)+1
for b in range(nb):
    at=b*bar; c=ch[b%4]
    swell=0.55+0.45*np.clip((at-17)/8,0,1)
    put(mus,pad(roots[b%4],bar+1.2),at,.16*swell)
    for k,f in enumerate(c): put(mus,pad(f,bar+.8),at,.05*swell)
    arp=[c[0],c[1],c[2],c[1]*2,c[2],c[1],c[0]*2,c[1]]
    for i,f in enumerate(arp):
        put(mus,piano(f*(2 if i%2==0 and b%2==0 else 1),2.0),at+i*bar/8,.11*swell)
    put(mus,piano(roots[b%4]*2,3.0),at,.2*swell)
def whoosh(dur=.5,f=.12):
    n=int(dur*SR); x=rng.standard_normal(n); y=lpf(x,f)*np.sin(np.linspace(0,np.pi,n))**2; return y/(np.abs(y).max()+1e-9)
def chime(f,dur=1.4):
    n=int(dur*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*2.01*f*t))*np.exp(-t*3.2)
def thump(dur=.5):
    n=int(dur*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(90-40*t)*t)*np.exp(-t*8)
# wing flaps
for at in np.arange(.6,2.3,.22): put(sfx,whoosh(.18,.2),at,.07)
put(sfx,whoosh(1.0,.08),2.35,.38)               # leap
for at in np.arange(2.9,4.5,.2): put(sfx,whoosh(.16,.25),at,.1)
for tc,g in ((6.15,.5),(8.3,.5),(10.2,.55)):
    put(sfx,whoosh(.9,.1),tc-.8,.35); put(sfx,thump(),tc,.45)
    put(sfx,chime(1318),tc+.02,.07); put(sfx,chime(1760),tc+.14,.05)
for at in np.arange(11.2,14.4,.85): put(sfx,whoosh(.6,.07),at,.16)
put(sfx,thump(1.2),14.5,.6); put(sfx,whoosh(1.4,.04),14.4,.3)
for at in np.arange(16.2,18.8,1.2): put(sfx,whoosh(.9,.05),at,.2)
put(sfx,whoosh(1.2,.09),18.3,.4)
put(sfx,thump(),20.3,.5); put(sfx,chime(987),20.32,.09); put(sfx,chime(1318),20.5,.07); put(sfx,chime(1568),20.7,.06)
for at in np.arange(21.2,25,1.1): put(sfx,whoosh(.8,.07),at,.17)
put(sfx,chime(1318,2.2),24.9,.1); put(sfx,chime(1976,2.4),25.1,.08)
ST=(0.5,5.0,7.9,11.4,14.9,16.4,19.2,22.9,25.6)
for i,at in enumerate(ST): put(vo,load(f'v{i}.wav'),at,1.0)
env=np.abs(vo[:,0]); k=int(.08*SR); env=np.convolve(env,np.ones(k)/k,'same'); duck=1-0.55*np.clip(env*8,0,1)
out=mus*duck[:,None]+sfx*(1-.3*np.clip(env*8,0,1))[:,None]+vo*1.25
fo=int(.8*SR); out[-fo:]*=np.linspace(1,0,fo)[:,None]
out=np.tanh(out*.95); out/=np.abs(out).max()/0.92
with wave.open('snd.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
print('ok')
