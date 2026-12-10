"""Sound effects for the "how it works" film, synthesised (no samples, no licences): film/sfx/<name>.wav.

    python film/sfx.py

stamp  – rubber stamp hitting paper: low thump + short papery slap
whoosh – air past the camera: noise through a sweeping band-pass, panned left → right
click  – mouse click / key press: very short, bright
tick   – one step of a counter: tiny dry tick
pop    – a card or an image landing: soft rising blip
paper  – a card tearing off and falling: crumple-ish noise with a falling band
"""
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
OUT = Path(__file__).parent / 'sfx'
rng = np.random.default_rng(7)


def t_(sec):
    return np.arange(int(SR * sec)) / SR


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def hp(x, f):
    return sosfilt(butter(2, f, btype='high', fs=SR, output='sos'), x)


def lp(x, f):
    return sosfilt(butter(2, f, btype='low', fs=SR, output='sos'), x)


def env(t, attack, decay):
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def stamp():
    t = t_(0.35)
    f = 95 * np.exp(-t * 9) + 48  # pitch drops like a soft hit
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.002, 0.07)
    slap = band(rng.standard_normal(len(t)), 900, 4200) * env(t, 0.0005, 0.018)
    rubber = band(rng.standard_normal(len(t)), 200, 700) * env(t, 0.001, 0.05) * 0.5
    return stereo(thump * 1.0 + slap * 0.9 + rubber, 0)


def whoosh(dur=0.55):
    t = t_(dur)
    u = t / dur
    noise = rng.standard_normal(len(t))
    # band-pass swept by processing in short blocks with a moving centre
    y = np.zeros_like(noise)
    blk = 480
    for i in range(0, len(t), blk):
        c = 350 + 2600 * np.sin(np.pi * min(1, i / len(t))) ** 2
        seg = noise[max(0, i - 2000): i + blk]
        y[i: i + blk] = band(seg, c * 0.55, c * 1.6)[-min(blk, len(t) - i):]
    a = np.sin(np.pi * u) ** 1.6
    y = y * a
    pan = -0.8 + 1.6 * u
    return stereo(y, pan, moving=True)


def click():
    t = t_(0.05)
    n = hp(rng.standard_normal(len(t)), 2500) * env(t, 0.0002, 0.004)
    s = np.sin(2 * np.pi * 2300 * t) * env(t, 0.0002, 0.008) * 0.5
    return stereo(n + s, 0)


def tick():
    t = t_(0.03)
    n = band(rng.standard_normal(len(t)), 3000, 9000) * env(t, 0.0001, 0.0025)
    return stereo(n, 0)


def pop():
    t = t_(0.12)
    f = 520 + 520 * np.minimum(1, t / 0.05)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.003, 0.035)
    return stereo(s, 0)


def paper():
    t = t_(0.7)
    n = rng.standard_normal(len(t))
    crackle = (rng.random(len(t)) < 0.004) * rng.standard_normal(len(t)) * 6
    y = band(n * 0.6 + crackle, 1200, 6000) * env(t, 0.01, 0.18)
    y += lp(band(n, 300, 1500), 2000) * env(t, 0.05, 0.25) * 0.4
    return stereo(y, 0)


def stereo(x, pan, moving=False):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    p = pan if moving else np.full(len(x), pan)
    left = x * np.sqrt((1 - p) / 2)
    right = x * np.sqrt((1 + p) / 2)
    return np.stack([left, right], 1)


def save(name, y):
    OUT.mkdir(exist_ok=True)
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == '__main__':
    for name, fn in [('stamp', stamp), ('whoosh', whoosh), ('click', click), ('tick', tick), ('pop', pop), ('paper', paper)]:
        save(name, fn())
        print(f'film/sfx/{name}.wav')
