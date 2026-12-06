import numpy as np, subprocess, wave
SR = 44100; D = 23.4; N = int(SR * D)
mus = np.zeros((N, 2)); sfx = np.zeros((N, 2)); vo = np.zeros((N, 2))
rng = np.random.default_rng(11)
def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if sig.ndim == 1: sig = np.stack([sig, sig], 1)
    n = min(len(sig), N - i)
    if n > 0: buf[i:i + n] += sig[:n] * g
def load(p):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(float) / 32768
def env_ad(n, a, d):
    e = np.ones(n); ai = int(a * SR); e[:ai] = np.linspace(0, 1, ai); tt = np.arange(n - ai) / SR; e[ai:] = np.exp(-tt * d); return e
tt_ = lambda d: np.arange(int(d * SR)) / SR
# ---- music: tense pulse (0-8.5) -> drop to bright groove (9.1-) ----
bpm = 112; beat = 60 / bpm
def kick():
    t = tt_(.35); return np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 28)) * t) * np.exp(-t * 9)
def hat():
    t = tt_(.06); return rng.standard_normal(len(t)) * np.exp(-t * 90) * .5
def clap():
    t = tt_(.18); n = rng.standard_normal(len(t)); return n * np.exp(-t * 22) * .6
def pluck(f, d=.35, g=1):
    t = tt_(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 7) * g
def pad(fs, d):
    t = tt_(d); o = sum(np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2.003 * f * t) for f in fs) / len(fs)
    e = np.ones(len(t)); k = int(.4 * SR); e[:k] = np.linspace(0, 1, k); e[-k:] = np.linspace(1, 0, k); return o * e
# tense part: low pulse + ticking
for i, at in enumerate(np.arange(0, 8.5, beat / 2)):
    put(mus, pluck(55 if i % 4 else 52, .22), at, .35)
    put(mus, hat(), at + beat / 4, .18)
for at in np.arange(0, 8.5, beat): put(mus, kick(), at, .45 if at > 3 else .25)
put(mus, pad([110, 130.8, 164.8], 8.6), 0, .12)
# riser into the button press
t = tt_(2.0); rise = rng.standard_normal(len(t)); f = np.linspace(.01, .35, len(t)); y = np.zeros(len(t)); s = 0.
for i in range(len(t)): s += f[i] * (rise[i] - s); y[i] = s
put(sfx, y * np.linspace(0, 1, len(t)) ** 2 * 1.2, 6.6, .5)
# groove after the drop
chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]]
st = 9.1; k = 0
while st < D - .5:
    put(mus, pad(chords[k % 4], beat * 4 + .3), st, .16)
    for j in range(8):
        a = st + j * beat / 2
        put(mus, pluck(chords[k % 4][j % 3] * 2, .25), a, .12)
        put(mus, hat(), a, .22 if j % 2 else .12)
    for j in range(4):
        put(mus, kick(), st + j * beat, .6)
        if j % 2: put(mus, clap(), st + j * beat, .35)
    st += beat * 4; k += 1
# ---- sfx ----
def whoosh(d=.6):
    t = tt_(d); n = rng.standard_normal(len(t)); a = np.linspace(.02, .3, len(t)); y = np.zeros(len(t)); s = 0.
    for i in range(len(t)): s += a[i] * (n[i] - s); y[i] = s
    y *= np.sin(np.linspace(0, np.pi, len(t))) ** 2; return y / np.abs(y).max()
def pop():
    t = tt_(.08); return np.sin(2 * np.pi * (900 - 5000 * t) * t) * np.exp(-t * 60)
def boom():
    t = tt_(1.6); return np.sin(2 * np.pi * (40 + 90 * np.exp(-t * 7)) * t) * np.exp(-t * 2.5)
def click():
    t = tt_(.05); return np.sin(2 * np.pi * 2500 * t) * np.exp(-t * 120)
def chime(f):
    t = tt_(1.0); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 4)
put(sfx, boom(), .3, .55)                                  # hook hit
for i in range(12): put(sfx, pop(), .05 + i * .12 + .08, .25)   # bubbles popping in
put(sfx, boom(), 3.1, .35)
for a in (4.4, 5.6, 6.6): put(sfx, whoosh(.5), a, .18)
put(sfx, pop(), 7.4, .4)                                   # button appears
put(sfx, click(), 8.5, .7)                                 # press
put(sfx, whoosh(.5), 8.55, .45)                            # suck in
put(sfx, boom(), 9.1, .8)                                  # drop
put(sfx, chime(880), 9.15, .18); put(sfx, chime(1318.5), 9.3, .12)
for i, a in enumerate((11.4, 13.15, 14.9)): put(sfx, chime([1046.5, 1174.7, 1318.5][i]), a, .14)   # highlights
put(sfx, whoosh(.8), 16.7, .4); put(sfx, whoosh(.8), 17.4, .4)
put(sfx, chime(1568), 19.6, .2); put(sfx, pop(), 19.62, .3)
# ---- voice ----
for i, at in enumerate((0.25, 3.1, 7.3, 9.1, 11.3, 17.2, 19.0)):
    put(vo, load(f'v{i}.wav'), at)
e = np.convolve(np.abs(vo[:, 0]), np.ones(3000) / 3000, 'same'); duck = 1 - .5 * np.clip(e * 10, 0, 1)
out = mus * duck[:, None] + sfx * .9 + vo * 1.35
fo = int(.4 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None]
out = np.tanh(out); out /= np.abs(out).max() / .93
with wave.open('snd.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok')
