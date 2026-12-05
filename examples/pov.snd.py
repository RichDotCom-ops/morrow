import numpy as np, wave, subprocess, math
SR=44100; D=28.5; N=int(SR*D); rng=np.random.default_rng(5)
mus=np.zeros(N); fx=np.zeros(N); room=np.zeros(N)
def put(buf,s,at,v=1.0):
    i=int(at*SR)
    if i>=N or i<0: return
    j=min(N,i+len(s)); buf[i:j]+=s[:j-i]*v
def env(n,a,r): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-5))*np.exp(-t/r)
def lp(x,c):
    y=np.zeros_like(x); a=0.0
    for k in range(len(x)): a+=c*(x[k]-a); y[k]=a
    return y
def hp(x,c): return x-lp(x,c)
mf=lambda m:440*2**((m-69)/12)
def thock(f=220,space=False):
    n=int(SR*(.12 if space else .08)); t=np.arange(n)/SR
    body=np.sin(2*np.pi*(f*(.6 if space else 1))*t)*np.exp(-t/(.025 if space else .016))
    nz=lp(rng.standard_normal(n),.25)*np.exp(-t/.012)
    clk=hp(rng.standard_normal(n),.5)*np.exp(-t/.0025)
    bot=lp(rng.standard_normal(n),.08)*np.exp(-np.maximum(0,t-.03)/.015)*(t>.03)*.6
    return (body*.9+nz*.7+clk*.5+bot)*.8
def peel(d=.32):
    n=int(SR*d); t=np.arange(n)/SR; x=hp(rng.standard_normal(n),.3)*.35
    cr=np.zeros(n); idx=rng.integers(0,n,140); cr[idx]=rng.standard_normal(140)*1.2
    cr=lp(cr,.6); e=np.sin(np.pi*t/d)**.7*(.4+.6*t/d)
    return (x+cr)*e
def slap():
    n=int(SR*.18); t=np.arange(n)/SR; f=90+60*np.exp(-t/.01)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.04)*.8+lp(rng.standard_normal(n),.35)*np.exp(-t/.02)*.7
def squeak(d):
    n=int(SR*d); t=np.arange(n)/SR; f=1700+300*np.sin(2*np.pi*7*t)+400*t/d
    s=np.sin(2*np.pi*np.cumsum(f)/SR)*.25; nz=hp(lp(rng.standard_normal(n),.5),.2)*.5
    e=np.sin(np.pi*t/d)**.5*(.6+.4*np.sin(2*np.pi*11*t)); return (s+nz)*e
def pop(f,d=.12): n=int(SR*d); t=np.arange(n)/SR; fr=f*(1+1.5*np.exp(-t/.01)); return np.sin(2*np.pi*np.cumsum(fr)/SR)*env(n,.002,.035)
def bloop(f): n=int(SR*.22); t=np.arange(n)/SR; fr=f*(1.8-0.8*np.minimum(1,t/.08)); return np.sin(2*np.pi*np.cumsum(fr)/SR)*env(n,.003,.07)
def chime(fs,d=1.4): n=int(SR*d); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*t)*np.exp(-t/.45)*np.minimum(1,t/.004) for f in fs)/len(fs)
def whoosh(d=.3,c0=.03,c1=.3):
    n=int(SR*d); x=rng.standard_normal(n); y=np.zeros(n); a=0
    for k in range(n): c=c0+c1*k/n; a+=c*(x[k]-a); y[k]=a
    return y*np.sin(np.pi*np.arange(n)/n)**2*1.6
def thud(): n=int(SR*.5); t=np.arange(n)/SR; f=40+120*np.exp(-t/.05); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.2)
def click(): n=int(SR*.04); return hp(rng.standard_normal(n),.4)*env(n,.0003,.003)
def tick(): n=int(SR*.03); t=np.arange(n)/SR; return np.sin(2*np.pi*2600*t)*env(n,.0005,.005)
def beep(f=2000,d=.09): n=int(SR*d); t=np.arange(n)/SR; return np.sign(np.sin(2*np.pi*f*t))*.4*env(n,.001,.05)
def pluck(f,d=1.4): n=int(SR*d); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*env(n,.004,.6)
def riser(d): n=int(SR*d); t=np.arange(n)/SR; f=300+1500*(t/d)**2; return np.sin(2*np.pi*np.cumsum(f)/SR)*(t/d)**2*.4+hp(rng.standard_normal(n),.3)*(t/d)**3*.3
def beep2(f): n=int(SR*.08); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*env(n,.002,.04)
def boom(): n=int(SR*1.2); t=np.arange(n)/SR; f=45+60*np.exp(-t/.08); return np.tanh(2.5*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.5))
def pizz(f): n=int(SR*.35); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))*env(n,.002,.09)
for c in (3.25,5.32,7.45,9.68,12.8,14.68,17.9,19.55): put(fx,whoosh(.18,.15,.5),c-.06,.35)
for a in (5.4,9.7,14.7,19.6): put(fx,beep2(1400),a-.12,.3); put(fx,beep2(1900),a-.04,.3)
for a in (5.6,9.75,15.2): put(fx,pop(900),a,.45)
for k in range(4): put(fx,click(),5.75+k*.2,.35)
put(fx,boom(),16.95,.9)
put(fx,thud(),23.0,.5); put(fx,chime([783.99,987.77,1174.66,1567.98],1.8),23.95,.45); put(fx,chime([1567.98,2093,2637],1.6),25.9,.35)
put(fx,pop(700),.15,.4)
# music: playful pizzicato loop, stops for the "oh." beat
b_=60/112/2; prog=[[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67]]; k=0
def kick(): n=int(SR*.3); t=np.arange(n)/SR; f=48+90*np.exp(-t/.03); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.12)
def hat(): n=int(SR*.035); return rng.standard_normal(n)*env(n,.0005,.006)*.6
while k*b_<28.0:
    at=k*b_; bar=int(k/8)%4
    if 16.9<at<17.9: k+=1; continue
    ch=prog[bar]; put(mus,pizz(mf(ch[k%4])),at,.35)
    if k%4==0: put(mus,kick(),at,.4)
    if k%2: put(mus,hat(),at,.06)
    if k%8==0: put(mus,pizz(mf(ch[0]-24)),at,.5)
    k+=1
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,'<i2').astype(float)/32768
vo=np.zeros(N)
for i,at in enumerate((0.2,3.3,5.4,7.6,9.7,12.9,14.7,17.0,18.0,19.6,23.3)): put(vo,load(f'v{i}.wav'),at)
vo/=np.max(np.abs(vo))
fxn=fx/np.max(np.abs(fx)); musn=mus/np.max(np.abs(mus))
w=int(SR*.15); act=np.convolve((np.abs(vo)>.02).astype(float),np.ones(w)/w,'same'); duck=1-.35*np.clip(act*3,0,1)
out=fxn*.5+musn*.4*duck+vo*.95
out=out/np.max(np.abs(out))*.89
out*=np.minimum(1,(D-np.arange(N)/SR)/.5)
pcm=(np.stack([out,out],1)*32767).astype('<i2')
f=wave.open('snd.wav','wb'); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes()); f.close(); print('ok')
