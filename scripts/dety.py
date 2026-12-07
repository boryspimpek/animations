# Kiedy grają dęciaki (do animacji sekcji dętej, nie transkrypcja):
#   python scripts/dety.py --utwor fix-that [--stemy KATALOG]
# demucs htdemucs_6s rozdziela utwór (perkusja, bas, wokal, gitara, pianino, reszta); sekcja dęta zostaje w „reszcie”
# (other.wav). Z niej CQT dzielone na rejestry: puzon (nisko), saksofon (środek), trąbka (wysoko) – dla każdego
# głośność 0..1 (30/s) i ataki (onsety). Wynik: src/teledyski/<utwor>/dane/dety.json
#   { fps, act: { puzon: [...], saks: [...], trabka: [...] }, ataki: { puzon: [t, ...], ... } }
# --stemy: katalog z gotowym other.wav (pomija demucs); domyślnie demucs liczy do katalogu tymczasowego.
# KIEDY sekcja gra naprawdę (normal / mocno / bardzo mocno) ustawia użytkownik w panelu „Dęciaki – moc”
#   (src/teledyski/fix-that/dety-panel.js, dane/dety-moc.json) – ten skrypt daje tylko szczegóły z nagrania.
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument('--utwor', default='fix-that')
ap.add_argument('--stemy', default=None, help='katalog z other.wav z demucs')
a = ap.parse_args()

src = f'public/assets/{a.utwor}/{a.utwor}.mp3'
out = f'src/teledyski/{a.utwor}/dane/dety.json'
stemy = a.stemy
if not stemy:
    tmp = tempfile.mkdtemp(prefix='dety-')
    subprocess.run([sys.executable, '-m', 'demucs', '-n', 'htdemucs_6s', '-o', tmp, src], check=True)
    stemy = os.path.join(tmp, 'htdemucs_6s', a.utwor)

sr = 22050
hop = 256
y, _ = librosa.load(os.path.join(stemy, 'other.wav'), sr=sr)
FMIN = 'C2'
m0 = librosa.note_to_midi(FMIN)
C = np.abs(librosa.cqt(y, sr=sr, hop_length=hop, fmin=librosa.note_to_hz(FMIN), n_bins=72))  # C2..B7
P = C ** 2
fps_in = sr / hop
FPS = 30
REJ = {'puzon': (40, 60), 'saks': (60, 72), 'trabka': (72, 90)}  # zakresy MIDI (podstawy tonów)
peak = 10 * np.log10(P.sum(axis=0).max() + 1e-12)
act, ataki = {}, {}
n_out = int(len(y) / sr * FPS)
tt = np.arange(n_out) / FPS
for k, (lo, hi) in REJ.items():
    band = P[lo - m0:hi - m0]
    db = 10 * np.log10(band.sum(axis=0) + 1e-12) - peak
    v = np.clip((db + 42) / 30, 0, 1)  # -42 dB → 0, -12 dB → 1
    # wygładzenie ~0,1 s i próbkowanie do 30/s
    w = max(1, int(fps_in * 0.1))
    v = np.convolve(v, np.ones(w) / w, mode='same')
    ti = np.arange(len(v)) / fps_in
    act[k] = [round(float(x), 2) for x in np.interp(tt, ti, v)]
    # ataki: przyrost energii w rejestrze, tylko gdy rejestr naprawdę gra
    S = librosa.amplitude_to_db(C[lo - m0:hi - m0], ref=np.max(C))
    env = librosa.onset.onset_strength(S=S, sr=sr, hop_length=hop)
    on = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=hop, units='time', delta=0.25, wait=int(fps_in * 0.15))
    ataki[k] = [round(float(t), 3) for t in on if np.interp(t + 0.05, ti, v) > 0.3]

os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w') as fh:
    json.dump({'zrodlo': src, 'fps': FPS, 'act': act, 'ataki': ataki}, fh, separators=(',', ':'))
for k in REJ:
    a_ = np.array(act[k])
    print(f'{k}: gra {np.mean(a_ > 0.3) * 100:.0f}% czasu, atakow {len(ataki[k])}')
print('->', out)
