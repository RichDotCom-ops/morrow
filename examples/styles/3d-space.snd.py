import numpy as np, subprocess, wave
SR = 44100; D = 21.6
N = int(SR * D)
mus = np.zeros((N, 2)); sfx = np.zeros((N, 2)); vo = np.zeros((N, 2))
t = np.arange(N) / SR
rng = np.random.default_rng(5)

def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if sig.ndim == 1: sig = np.stack([sig, sig], 1)
    n = min(len(sig), N - i)
    if n > 0: buf[i:i + n] += sig[:n] * g

def load(p):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, '<i2').astype(float) / 32768

def lp(x, a):
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y

# --- space pad: detuned saws through slow filter, chord change at reveals ---
def pad(freqs, dur):
    n = int(dur * SR); tt = np.arange(n) / SR; out = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ph = 2 * np.pi * f * (1 + det / 100) * tt
            out += np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return out / (len(freqs) * 3 * 1.5)
chords = [(0, 4.9, [55, 82.4, 110, 164.8]),          # A
          (4.9, 7.25, [49, 73.4, 98, 146.8]),        # G
          (7.25, 12.9, [43.65, 65.4, 87.3, 130.8, 174.6]),  # F
          (12.9, D, [41.2, 61.7, 82.4, 123.5, 164.8, 246.9])]  # E (big)
for a, b, fr in chords:
    p = pad(fr, b - a + 1.2)
    n = len(p); env = np.ones(n); fi = int(.6 * SR); fo = int(1.2 * SR)
    env[:fi] = np.linspace(0, 1, fi); env[-fo:] = np.linspace(1, 0, fo)
    g = 0.17 if a < 12.9 else 0.24
    l = p * env; r = np.roll(p, 220) * env
    put(mus, np.stack([l, r], 1), a, g)
# shimmer high notes
for k, at in enumerate(np.arange(0.4, D - 1, 0.6)):
    f = [880, 1318.5, 1108.7, 1760][k % 4]; n = int(1.2 * SR); tt = np.arange(n) / SR
    put(mus, np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.5), at, 0.025)
# slow kick pulse from 7.25
for at in np.arange(7.25, 12.6, 0.6):
    n = int(.4 * SR); tt = np.arange(n) / SR
    put(mus, np.sin(2 * np.pi * (45 + 60 * np.exp(-tt * 25)) * tt) * np.exp(-tt * 7), at, 0.35)

# --- sfx ---
def whoosh(dur=0.9, up=True):
    n = int(dur * SR); x = rng.standard_normal(n)
    a = np.linspace(.01, .25, n) if up else np.linspace(.25, .01, n)
    y = np.zeros(n); s = 0.0
    for i in range(n): s += a[i] * (x[i] - s); y[i] = s
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    y = y * env; return y / (np.abs(y).max() + 1e-9)
def boom(dur=2.5, f0=38):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (f0 + 70 * np.exp(-tt * 6)) * tt) * np.exp(-tt * 1.6)
    nz = lp(rng.standard_normal(n), .03) * np.exp(-tt * 3) * 3
    return s + nz
def hit():
    n = int(.5 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (60 + 140 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
put(sfx, hit(), 1.25, .55)                     # IT ISN'T
for at in (1.95, 4.45, 6.85):                  # pullbacks
    put(sfx, whoosh(.9), at, .32)
put(sfx, boom(1.6, 50), 7.3, .35)              # sun
put(sfx, whoosh(1.8), 11.6, .38)               # long pull to betelgeuse
put(sfx, boom(3.2, 32), 12.95, .7)             # betelgeuse reveal
for at in (14.2, 14.6):                        # rings ping
    n = int(1.0 * SR); tt = np.arange(n) / SR
    put(sfx, np.sin(2 * np.pi * 1567 * tt) * np.exp(-tt * 5), at, .08)
# count ticks
for at in np.arange(10.1, 11.6, 0.06):
    n = int(.03 * SR); tt = np.arange(n) / SR
    put(sfx, np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 200), at, .05)

ST = (0.25, 2.2, 4.9, 7.25, 10.0, 12.9, 17.1)
for i, at in enumerate(ST):
    put(vo, load(f'v{i}.wav'), at, 1.0)

# duck music under voice
env = np.abs(vo[:, 0]); k = int(.08 * SR)
env = np.convolve(env, np.ones(k) / k, 'same'); duck = 1 - 0.45 * np.clip(env * 8, 0, 1)
out = mus * duck[:, None] + sfx + vo * 1.25
fo = int(.5 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None]
out = np.tanh(out * 0.95)
out /= np.abs(out).max() / 0.92
with wave.open('snd.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok')
