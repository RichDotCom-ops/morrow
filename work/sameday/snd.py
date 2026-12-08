import numpy as np, subprocess, wave
SR=44100; D0=15.2; F=1.2; D=D0*F; N=int(SR*D)
mus=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros((N,2)); rng=np.random.default_rng(5)
def put(buf,sig,at,g=1.0):
    if buf is not vo: at=at*F
    i=int(at*SR)
    if sig.ndim==1: sig=np.stack([sig,sig],1)
    n=min(len(sig),N-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,'<i2').astype(float)/32768
def tn(f,d,dec=8,sh='sin'):
    n=int(d*SR); t=np.arange(n)/SR; w=np.sin(2*np.pi*f*t)
    if sh=='sq': w=np.sign(w)*.6
    return w*np.exp(-t*dec)
def noise(d,dec=30,lpA=1.0):
    n=int(d*SR); x=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*dec)
    if lpA<1:
        y=np.zeros(n);s=0.0
        for i in range(n): s+=lpA*(x[i]-s); y[i]=s
        x=y
    return x
def whoosh(dur=.4):
    n=int(dur*SR); x=rng.standard_normal(n); a=np.linspace(.02,.3,n); y=np.zeros(n); s=0.0
    for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
    y*=np.sin(np.linspace(0,np.pi,n))**2; return y/(np.abs(y).max()+1e-9)
def ding(f=1318):
    n=int(.9*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*2*f*t))*np.exp(-t*5)
beat=.6
# music: bass pulse + pluck chords, lime lift after 8.4
for k,at in enumerate(np.arange(0,D0-1,beat/2)):
    ch=[196,220,174.6,196][(int(at/(beat*4)))%4]; f=ch*(2 if at>=8.4 and k%2 else 1)
    put(mus,tn(f,.25,9),at,.07 if at<8.4 else .09)
for at in np.arange(0,D0-1,beat):
    n=int(.3*SR); tt=np.arange(n)/SR
    put(mus,np.sin(2*np.pi*(48+70*np.exp(-tt*30))*tt)*np.exp(-tt*9),at,.22)
for at in np.arange(beat/2,D0-1,beat): put(mus,noise(.06,60),at,.05)
for at in np.arange(beat,D0-1,beat*2): put(mus,noise(.12,35,.5),at,.08)
# cuts whooshes
for at in (1.2,1.8,2.4,3.0,4.2,6.0,7.2,12.6): put(sfx,whoosh(.35),at-.18,.4)
# alarm beeps 0-1.2 and 7.2-7.8
for base,end in ((0,1.2),(7.2,7.8)):
    for at in np.arange(base,end,.15): put(sfx,tn(2200,.09,25,'sq'),at,.16)
# brush scrub
for at in np.arange(1.25,1.8,.07): put(sfx,noise(.05,60,.6),at,.18)
# crunch
for at in (1.9,2.05,2.2,2.3): put(sfx,noise(.04,90),at,.45)
# keys jingle
for at in np.arange(2.45,3.0,.05): put(sfx,tn(3000+rng.integers(0,1500),.1,30),at,.06)
# door chime
put(sfx,ding(1568),3.55,.2); put(sfx,ding(1976),3.75,.16)
# clock whirr (rising) 4.2-5.4
n=int(1.2*SR); tt=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(300+500*tt**1.5*1.0)*tt)*.5*np.sin(np.linspace(0,np.pi,n)),4.2,.1)
for at in np.arange(4.2,5.4,.1): put(sfx,tn(1800,.03,60),at,.05)
# card vanish pops
for at in (4.9,5.1,5.3): put(sfx,tn(500,.15,18),at,.12)
# chat pings
for at in (6.1,6.35,6.65): put(sfx,ding(1568),at,.13)
put(sfx,noise(.1,40,.4),6.62,.35) # facepalm slap
# glitch freeze at 7.8
n=int(.6*SR); tt=np.arange(n)/SR; g=np.sign(np.sin(2*np.pi*(900-1100*tt)*tt))*.4*np.exp(-tt*2.5); put(sfx,g,7.8,.3); put(sfx,noise(.6,3),7.8,.12)
# lime flash rise at 8.4 + pill ding + card
n=int(.5*SR); tt=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(400+1800*tt/.5)*tt)*np.exp(-tt*2),7.95,.12)
put(sfx,ding(1318),8.9,.2); put(sfx,ding(1760),9.2,.14)
put(sfx,whoosh(.5),10.2,.45); put(sfx,ding(1568),10.6,.16); put(sfx,ding(2093),10.8,.12)
put(sfx,noise(.1,45,.5),11.3,.55) # high five
put(sfx,ding(1568),12.7,.18); put(sfx,ding(2093),12.95,.12)
ST=(.05,1.5,2.2,2.95,3.7,5.3,8.9,10.4,15.6)
for i,at in enumerate(ST): put(vo,load(f'v{i}.wav'),at,1.0)
env=np.abs(vo[:,0]); k=int(.08*SR); env=np.convolve(env,np.ones(k)/k,'same'); duck=1-.5*np.clip(env*8,0,1)
out=mus*duck[:,None]+sfx*(1-.3*np.clip(env*8,0,1))[:,None]+vo*1.25
fo=int(.5*SR); out[-fo:]*=np.linspace(1,0,fo)[:,None]
out=np.tanh(out*.95); out/=np.abs(out).max()/.92
with wave.open('snd.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
print('ok')
