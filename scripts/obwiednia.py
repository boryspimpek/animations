# Obwiednia głośności wokalu → src/teledyski/<utwor>/dane/wokal.json (60 wartości na sekundę, 0..255).
# Napędza „śpiew” postaci (np. falę na ekranie diwy w Fix That) dokładnie według nagrania.
#
#   python scripts/obwiednia.py --utwor fix-that
#
# Wokal: piosenki/<utwor>/<plik z pola "vocals" w dane/timings.json> (osobna ścieżka wokalu). Wymaga: librosa, numpy.
import argparse, json, os
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument('--utwor', default='fix-that')
ap.add_argument('--wokal', default=None, help='plik wokalu (domyślnie z pola "vocals" w timings.json)')
ap.add_argument('--fps', type=int, default=60)
a = ap.parse_args()

dane = f'src/teledyski/{a.utwor}/dane'
timings = json.load(open(f'{dane}/timings.json', encoding='utf-8'))
src = a.wokal or os.path.join('piosenki', a.utwor, timings['vocals'])
y, sr = librosa.load(src, sr=16000, mono=True)
hop = sr // a.fps
rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop, center=True)[0]
db = librosa.amplitude_to_db(rms, ref=np.max)
# -45 dB i ciszej = 0, szczyty (95. percentyl) = 1; lekkie wygładzenie, żeby fala nie migotała
lo, hi = -45.0, float(np.percentile(db[db > -45], 95)) if np.any(db > -45) else 0.0
v = np.clip((db - lo) / max(1e-3, hi - lo), 0, 1)
v = np.convolve(v, np.ones(3) / 3, mode='same')
data = [int(round(x * 255)) for x in v]
json.dump({'fps': a.fps, 'zrodlo': os.path.basename(src), 'data': data}, open(f'{dane}/wokal.json', 'w'), separators=(',', ':'))
print(f'{len(data)} wartości ({len(data) / a.fps:.1f} s) -> {dane}/wokal.json')
