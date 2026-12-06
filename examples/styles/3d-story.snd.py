import numpy as np, subprocess, wave
SR = 44100; D = 24.3; N = int(SR * D)
mus = np.zeros((N, 2)); sfx = np.zeros((N, 2)); vo = np.zeros((N, 2))
rng = np.random.default_rng(21)
def put(buf, sig, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if sig.ndim == 1: sig = np.stack([sig * (1 - max(0, pan)), sig * (1 + min(0, pan))], 1)
    n = min(len(sig), N - i)
    if n > 0: buf[i:i + n] += sig[:n] * g
def load(p):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(float) / 32768
tt_ = lambda d: np.arange(int(d * SR)) / SR
def lp(x, a):
    y = np.zeros(len(x)); s = 0.
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def kick():
    t = tt_(.35); return np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 28)) * t) * np.exp(-t * 9)
def hat():
    t = tt_(.06); return rng.standard_normal(len(t)) * np.exp(-t * 90) * .5
def clap():
    t = tt_(.18); return rng.standard_normal(len(t)) * np.exp(-t * 22) * .6
def pluck(f, d=.35):
    t = tt_(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 7)
def pad(fs, d):
    t = tt_(d); o = sum(np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2.003 * f * t) for f in fs) / len(fs)
    e = np.ones(len(t)); k = int(.4 * SR); e[:k] = np.linspace(0, 1, k); e[-k:] = np.linspace(1, 0, k); return o * e
bpm = 108; beat = 60 / bpm
# --- part 1 (0-8.6): curious, ticking clock pulse
for i, at in enumerate(np.arange(0, 8.6, beat / 2)):
    put(mus, pluck([220, 261.6, 329.6, 261.6][i % 4], .25), at, .16)
    put(mus, hat(), at + beat / 4, .12)
for at in np.arange(3.8, 8.6, beat): put(mus, kick(), at, .4)
put(mus, pad([110, 164.8, 220], 8.8), 0, .13)
# --- part 2 (8.6-11.2): dark, music drops out, low drone
put(mus, pad([55, 58.3, 82.4], 2.8), 8.6, .2)
# --- part 3 (11.25-): bright groove
chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]]
st = 11.25; k = 0
while st < D - .3:
    put(mus, pad(chords[k % 4], beat * 4 + .3), st, .15)
    for j in range(8):
        a = st + j * beat / 2
        put(mus, pluck(chords[k % 4][j % 3] * 2, .25), a, .11)
        put(mus, hat(), a, .2 if j % 2 else .1)
    for j in range(4):
        put(mus, kick(), st + j * beat, .55)
        if j % 2: put(mus, clap(), st + j * beat, .3)
    st += beat * 4; k += 1
# --- sfx
def whoosh(d=.6):
    t = tt_(d); n = rng.standard_normal(len(t)); y = lp(n, .12)
    y *= np.sin(np.linspace(0, np.pi, len(t))) ** 2; return y / np.abs(y).max()
def pop():
    t = tt_(.08); return np.sin(2 * np.pi * (900 - 5000 * t) * t) * np.exp(-t * 60)
def boom(d=1.6, f=40):
    t = tt_(d); return np.sin(2 * np.pi * (f + 90 * np.exp(-t * 7)) * t) * np.exp(-t * 2.5)
def click():
    t = tt_(.04); return np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 140)
def chime(f):
    t = tt_(1.0); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 4)
def rise(d):
    t = tt_(d); n = rng.standard_normal(len(t)); y = lp(n, .05) ; f = np.linspace(200, 900, len(t))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * .3
    return (y * 3 + tone) * np.linspace(0, 1, len(t)) ** 2
def crackle():
    t = tt_(.6); n = rng.standard_normal(len(t)) * np.exp(-t * 25); n = n - lp(n, .3)
    o = n * 1.5
    for _ in range(9):
        f = rng.uniform(2500, 6500); a = rng.uniform(0, .25); tt2 = tt_(.3)
        s = np.sin(2 * np.pi * f * tt2) * np.exp(-tt2 * 30) * .4; i = int(a * SR); o[i:i + len(s)] += s[:len(o) - i]
    return o
def ding():
    t = tt_(1.2); return (np.sin(2 * np.pi * 1318.5 * t) + .6 * np.sin(2 * np.pi * 1975.5 * t)) * np.exp(-t * 3.5)
put(sfx, boom(), .3, .6)                                     # hook slam
put(sfx, whoosh(.9), 0, .25)
put(sfx, whoosh(.5), 3.8, .3); put(sfx, pop(), 3.85, .35)       # MONDAY tag
for i, a in enumerate((4.45, 5.5, 6.7)):                       # cards rise
    put(sfx, whoosh(.45), a - .05, .3, (-.3, 0, .3)[i]); put(sfx, chime([659.3, 784, 987.8][i]), a + .15, .12)
put(sfx, rise(.8), 7.9, .18)
put(sfx, pop(), 8.55, .4)                                    # WEDNESDAY
put(sfx, crackle(), 8.7, .55); put(sfx, crackle(), 8.78, .4, .4); put(sfx, crackle(), 8.84, .4, -.4)
put(sfx, whoosh(1.3), 8.95, .4)                              # falling
put(sfx, boom(2.2, 32), 9.1, .75)                            # GONE
put(sfx, rise(1.3), 9.95, .28)                               # riser into reveal
put(sfx, boom(), 11.25, .7); put(sfx, chime(880), 11.28, .2); put(sfx, chime(1318.5), 11.42, .14)
put(sfx, whoosh(.6), 13.0, .3)                                # orb up
for i, a in enumerate((13.3, 13.48, 13.66)): put(sfx, whoosh(.7), a, .22, (-.4, .4, 0)[i])  # cards return
put(sfx, whoosh(.4), 14.95, .35); put(sfx, pop(), 15.3, .5); put(sfx, boom(1.0, 60), 15.33, .35)  # snap into plan
for i, a in enumerate((15.7, 16.6, 17.6)):                     # rows tick
    put(sfx, click(), a, .5); put(sfx, chime([1046.5, 1174.7, 1318.5][i]), a + .02, .14)
put(sfx, whoosh(.7), 18.25, .4)
put(sfx, pop(), 19.15, .45)                                   # question bubble
for i in range(5): put(sfx, click(), 19.85 + i * .12, .25)      # typing
put(sfx, pop(), 20.45, .45)                                   # answer
put(sfx, ding(), 20.85, .3)                                   # Done check
put(sfx, whoosh(.8), 21.2, .4); put(sfx, chime(1568), 21.6, .2); put(sfx, boom(1.2, 50), 21.45, .35)
# --- voice
for i, at in enumerate((0.25, 3.8, 8.45, 11.25, 13.0, 18.4, 21.35)):
    put(vo, load(f'v{i}.wav'), at)
e = np.convolve(np.abs(vo[:, 0]), np.ones(3000) / 3000, 'same'); duck = 1 - .5 * np.clip(e * 10, 0, 1)
out = mus * duck[:, None] + sfx * .85 + vo * 1.4
fo = int(.4 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None]
out = np.tanh(out); out /= np.abs(out).max() / .93
with wave.open('snd.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok')
