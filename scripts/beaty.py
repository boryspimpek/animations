# Równe beaty z mapą tempa: stałe tempo + płynna poprawka fazy, zmierzona z perkusji w nagraniu.
#
#   python scripts/beaty.py [--bpm 147.86] [--kotwica 13.125] [--beat-kotwicy 31]
#   python scripts/beaty.py --znaczniki piosenki/pure-absurdity/Etykiety.txt [--co 4] [--pomin 35]   ← ręczne znaczniki z Audacity
#   --utwor fix-that – inny teledysk: public/assets/<utwor>/<utwor>.mp3 → src/teledyski/<utwor>/dane/timings.json
#
# Ze znacznikami: każdy odstęp między znacznikami dzielony na --co równych beatów (znaczniki = co 4. beat),
# --pomin N – znacznik nr N (od 1) uznany za omsknięcie i zastąpiony środkiem między sąsiadami.
# Numeracja: znacznik najbliższy --kotwica dostaje numer --beat-kotwicy.
#
# Szuka najlepszego tempa (w podwójnym podziale, ok. 148) i fazy dla siatki, potem w oknach ±3 s mierzy,
# o ile perkusja odjeżdża od siatki, wygładza to i zapisuje beats do src/teledyski/<utwor>/dane/timings.json.
# Numeracja beatów zostaje (beat-kotwicy = numer beatu w miejscu kotwicy), stare beaty → "beats_detected".
# Wymaga: ffmpeg w PATH, librosa, numpy.
import argparse, json, os, subprocess, tempfile
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument('--bpm', type=float, default=None, help='tempo w podwójnym podziale (np. 147.86); domyślnie szukane')
ap.add_argument('--kotwica', type=float, default=13.1, help='przybliżony czas mocnego beatu (kick na "day of")')
ap.add_argument('--beat-kotwicy', type=int, default=31)
ap.add_argument('--utwor', default='pure-absurdity', help='folder teledysku (pure-absurdity, fix-that)')
ap.add_argument('--audio', default=None)
ap.add_argument('--json', default=None)
ap.add_argument('--znaczniki', help='plik etykiet z Audacity (Plik → Eksport → Eksportuj etykiety)')
ap.add_argument('--co', type=int, default=4, help='co który beat jest znacznik')
ap.add_argument('--pomin', type=int, nargs='*', default=[], help='numery znaczników (od 1) do zastąpienia środkiem')
a = ap.parse_args()
a.audio = a.audio or f'public/assets/{a.utwor}/{a.utwor}.mp3'
a.json = a.json or f'src/teledyski/{a.utwor}/dane/timings.json'


def save(beats, note, tempo):
    data = json.load(open(a.json, encoding='utf-8'))
    data.setdefault('beats_detected', data['beats'])
    data['beats'] = [round(float(b), 4) for b in beats]
    data['tempo'] = round(tempo, 3)
    data['beats_note'] = note
    with open(a.json, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    iv = np.diff(beats)
    print(f'{len(beats)} beatów, {beats[0]:.3f}–{beats[-1]:.3f} s, odstępy {iv.min():.4f}–{iv.max():.4f} s')
    print('zapisano', a.json)


if a.znaczniki:
    m = [float(l.split('\t')[0]) for l in open(a.znaczniki, encoding='utf-8') if l.split('\t')[0].strip()]
    for nr in a.pomin:
        m[nr - 1] = (m[nr - 2] + m[nr]) / 2
    m = np.array(m)
    n_old = len(json.load(open(a.json, encoding='utf-8'))['beats'])
    first = a.beat_kotwicy - a.co * int(np.argmin(abs(m - a.kotwica)))  # numer beatu pierwszego znacznika
    idx = first + a.co * np.arange(len(m))  # numery beatów znaczników
    ks = np.arange(n_old)
    # między znacznikami liniowo (równe beaty w każdym odstępie), poza nimi – tempem skrajnego odstępu
    beats = np.interp(ks, idx, m)
    lo = (m[1] - m[0]) / a.co
    hi = (m[-1] - m[-2]) / a.co
    beats[ks < idx[0]] = m[0] + (ks[ks < idx[0]] - idx[0]) * lo
    beats[ks > idx[-1]] = m[-1] + (ks[ks > idx[-1]] - idx[-1]) * hi
    per = (m[-1] - m[0]) / (idx[-1] - idx[0])
    save(beats, f'ręczne znaczniki ({a.znaczniki}, co {a.co} beaty, pominięte: {a.pomin or "brak"}), '
         f'beat {a.beat_kotwicy} ≈ {a.kotwica} s; średnio {30 / per:.2f} BPM', 60 / per)
    raise SystemExit

wav = os.path.join(tempfile.gettempdir(), 'beaty-song.wav')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.audio, '-ac', '1', '-ar', '22050', wav], check=True)
y, sr = librosa.load(wav, sr=None)
yp = librosa.effects.percussive(y, margin=3)
HOP = 64
env = librosa.onset.onset_strength(y=yp, sr=sr, hop_length=HOP)
tt = librosa.times_like(env, sr=sr, hop_length=HOP)
dur = len(y) / sr


def score(anchor, per, t0, t1):
    ks = np.arange(np.ceil((t0 - anchor) / per), np.floor((t1 - anchor) / per) + 1)
    return np.interp(anchor + ks * per, tt, env).mean()


# tempo i faza (od pierwszego mocnego beatu do końca)
t_end = dur - 0.3
best = (-1, 0, 0)
bpms = [a.bpm] if a.bpm else np.arange(146.0, 151.0, 0.005)
for bpm in bpms:
    for anc in np.arange(a.kotwica - 0.05, a.kotwica + 0.05, 0.002):
        s = score(anc, 60 / bpm, a.kotwica - 1, t_end)
        if s > best[0]:
            best = (s, bpm, anc)
_, BPM, ANCHOR = best
PER = 60 / BPM
print(f'tempo {BPM:.3f} (= {BPM / 2:.3f} BPM), kotwica {ANCHOR:.3f}')

# beaty siatki z zachowaną numeracją
old = json.load(open(a.json, encoding='utf-8')).get('beats_detected') or json.load(open(a.json, encoding='utf-8'))['beats']
n = len(old)
grid = ANCHOR + (np.arange(n) - a.beat_kotwicy) * PER

# lokalna poprawka fazy w oknach ±3 s (tam, gdzie gra perkusja), wygładzona
offs = np.arange(-0.12, 0.1201, 0.001)
local = np.full(n, np.nan)
for i, g in enumerate(grid):
    w0, w1 = g - 3, g + 3
    if w0 < a.kotwica - 1 or w1 > t_end:
        continue
    sc = [score(ANCHOR + o, PER, w0, w1) for o in offs]
    local[i] = offs[int(np.argmax(sc))]
ok = ~np.isnan(local)
idx = np.arange(n)
local = np.interp(idx, idx[ok], local[ok])  # przed perkusją / na końcu: wartość z krańca
k = np.exp(-0.5 * (np.arange(-12, 13) / 4.0) ** 2)  # wygładzenie ~4 beaty
k /= k.sum()
pad = np.pad(local, 12, mode='edge')
smooth = np.convolve(pad, k, mode='valid')
beats = grid + smooth

def mean_on(bs):
    bs = np.asarray(bs)
    bs = bs[(bs > a.kotwica - 1) & (bs < t_end)]
    return np.interp(bs, tt, env).mean()

print(f'trafienie w perkusję (średnia siła uderzenia): stare {mean_on(old):.3f}, nowe {mean_on(beats):.3f}')
iv = np.diff(beats)
print(f'odstępy: {iv.min():.4f}–{iv.max():.4f} s (stare: {np.diff(old).min():.4f}–{np.diff(old).max():.4f})')

save(beats, f'scripts/beaty.py: {BPM / 2:.2f} BPM (beaty w podwójnym podziale), kotwica {ANCHOR:.3f} s '
           f'= beat {a.beat_kotwicy}, płynna poprawka fazy z perkusji', BPM)
