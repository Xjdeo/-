"""توليد الصوت (موسيقى + مؤثرات) مزامنًا لأحداث الفيلم. الاستعمال: python3 audio.py events.json out.wav"""
import json, sys
import numpy as np

SR = 44100
ev = json.load(open(sys.argv[1]))
DUR = ev['dur']; N = int(DUR * SR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
t_all = np.arange(N) / SR

def put(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= N or i + len(sig) <= 0: return
    a = max(0, -i); sig = sig[a:]; i = max(i, 0)
    n = min(len(sig), N - i)
    gl = gain * np.cos((pan + 1) * np.pi / 4); gr = gain * np.sin((pan + 1) * np.pi / 4)
    L[i:i + n] += sig[:n] * gl; R[i:i + n] += sig[:n] * gr

def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1) * np.exp(-t / d)

def shaped_noise(n, lo, hi):
    x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X *= ((f > lo) & (f < hi)); return np.fft.irfft(X, n)

zf = np.array(ev['zfracPerSec']); dawn = np.array(ev['dawnPerSec'])
def interp(arr, t): return np.interp(t, np.arange(len(arr)) + .5, arr)
zfull = interp(zf, t_all); dfull = interp(dawn, t_all)

# --- طبقة ريح ---
w = shaped_noise(N, 80, 700); w /= np.abs(w).max()
swell = .5 + .5 * np.sin(t_all * .11) ** 2
wind = w * swell * (.07 + .05 * (1 - zfull))
L += wind; R += np.roll(wind, 900)

# --- درون سفلي (يتحول من قاتم إلى دافئ) ---
dark = (np.sin(2 * np.pi * 55 * t_all) + .5 * np.sin(2 * np.pi * 82.4 * t_all + .5) + .35 * np.sin(2 * np.pi * 58 * t_all)) * .16
dark += .05 * np.sin(2 * np.pi * (880 + 3 * np.sin(t_all * .3)) * t_all) * (.5 + .5 * np.sin(t_all * .9)) * zfull   # صرير متنافر
dark *= (.45 + .55 * zfull)
L += dark; R += dark

# --- وسادة دافئة تنمو مع الوعي ---
def smooth(x, secs=4):
    h = np.hanning(int(SR * secs)); h /= h.sum(); size = 1 << int(np.ceil(np.log2(len(x) + len(h))))
    y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(h, size), size)
    o = len(h) // 2; return y[o:o + len(x)]
def pad(freqs, gain):
    s = np.zeros(N)
    for f in freqs:
        for det in (-.0025, 0, .0025):
            s += np.sin(2 * np.pi * f * (1 + det) * t_all + rng.uniform(0, 6.28)) / 3
    return s * gain
tS, tF = ev['tS'], ev['tFin']
chords = [[220, 329.63, 440], [174.61, 261.63, 440], [261.63, 392, 523.25], [196, 293.66, 493.88]]
awake = 1 - zfull
for k, ch in enumerate(chords):
    seg = ((t_all - (tS + 11) - k * 10) % 40) < 10
    sm = smooth(seg.astype(float))
    p = pad(ch, .09) * sm * np.clip(awake * 1.4, 0, 1) * (t_all > tS + 11)
    L += p; R += p
# ختام مشرق: وسادة ماجور مفتوحة
fin = np.clip((t_all - (tF - 4)) / 14, 0, 1)
p = pad([220, 329.63, 440, 554.37, 659.25], .07) * fin ** 1.5
L += p; R += np.roll(p, 300)

# --- ضربة المسيّرين: تتلاشى بتناقص عددهم ---
cyc = ev['cycle'] / 2
def kick():
    n = int(.5 * SR); t = np.arange(n) / SR
    f = 42 + 70 * np.exp(-t * 18); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) + .25 * shaped_noise(n, 800, 3000) * np.exp(-t * 60)
K = kick()
k = 0
while k * cyc < DUR:
    tt = k * cyc
    if tt > 2.5:
        amp = np.interp(tt, np.arange(len(zf)) + .5, zf) ** .9
        if tS < tt < tS + 11.5: amp *= .35
        put(K, tt, .9 * amp)
    k += 1

# --- قلب البطل ---
def beat():
    n = int(.35 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 48 * t) * np.exp(-t * 16)
hb = beat(); tt = tS + .3
while tt < tS + 11.3:
    rate = .95 - .35 * (tt - tS) / 11
    put(hb, tt, .55); put(hb, tt + .17, .4); tt += max(.5, rate)

# --- سقوط ---
for ft in ev['falls']:
    n = int(2.2 * SR); t = np.arange(n) / SR
    f = 700 * np.exp(-t * 1.1) + 60; s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) * .06
    s += shaped_noise(n, 200, 1800) * np.exp(-t * 1.8) * .05
    put(s, ft + .4, 1, -.5)

# --- انقطاع الخيوط + نغمات الاستيقاظ ---
penta = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.7, 1318.5]
def snap():
    n = int(.25 * SR); t = np.arange(n) / SR
    return shaped_noise(n, 2500, 9000) * np.exp(-t * 40) * .9 + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 30) * .3
def bell(f, d=1.6):
    n = int(d * 2.2 * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (d / m ** .5)) for m, a in ((1, 1), (2.76, .3), (5.4, .12), (.5, .35)))
    return s * np.minimum(t / .004, 1)
SN = snap()
snaps = ev['snaps']
for i, st in enumerate(snaps):
    pan = rng.uniform(-.6, .6)
    gain = .55 if (tS + 9.5 < st < tS + 12) else .16
    put(SN, st, gain, pan)
for i, wt in enumerate(ev['wakes']):
    f = penta[(i * 2 + i // 3) % len(penta)]
    put(bell(f) * .16, wt + .6, 1, rng.uniform(-.7, .7))
# لحظة التحرر: نغمة كبيرة
put(bell(220, 3.5) * .5, tS + 10.8, 1, 0); put(bell(329.63, 3.5) * .35, tS + 10.9, 1, 0)
# صمت قصير قبل التحرر
m = (t_all > tS + 9.3) & (t_all < tS + 9.55); dip = 1 - .0 * m
# شروق: قوس نغمات متدرج
for j in range(18):
    tt = tF + 4 + j * 2.6
    if tt < DUR - 5: put(bell(penta[(j * 3) % 9] * (1 if j % 2 else .5), 2.4) * .09, tt, 1, np.sin(j))

# --- ريفرب ---
def reverb(x, secs=3.2, wet=.28):
    n = int(secs * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 2.2); ir[0] = 0
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[:len(x)]
    return x + wet * y / np.abs(y).max() * np.abs(x).max()
L = reverb(L); R = reverb(R)
# فيد
fade = np.minimum(1, t_all / 2.5) * np.minimum(1, (DUR - t_all) / 5)
L *= fade; R *= fade
peak = max(np.abs(L).max(), np.abs(R).max()); L *= .89 / peak; R *= .89 / peak
import wave
st = (np.stack([L, R], 1) * 32767).astype('<i2')
with wave.open(sys.argv[2], 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(st.tobytes())
print('ok', DUR)
