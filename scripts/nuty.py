# Przybliżone nuty pianina z mp3 (do animacji klawiszy, nie do transkrypcji):
#   python scripts/nuty.py --utwor fix-that [--do 12]
# Onsety + CQT (88 klawiszy od A0); w każdym onsecie bierze nowe energie (różnica po-przed), wybiera najsilniejsze tony,
# tłumiąc ich alikwoty. Długość nuty – dopóki energia w tym tonie nie spadnie. Wynik: src/teledyski/<utwor>/dane/pianino.json
#   { notes: [[t, midi, v, dur], ...] }  (t, dur w s, v 0..1)
import argparse, json, os
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument('--utwor', default='fix-that')
ap.add_argument('--do', type=float, default=None, help='analizuj tylko do tej sekundy')
ap.add_argument('--max', type=int, default=4, help='najwięcej nut naraz')
a = ap.parse_args()

src = f'public/assets/{a.utwor}/{a.utwor}.mp3'
out = f'src/teledyski/{a.utwor}/dane/pianino.json'
sr = 22050
hop = 256
y, _ = librosa.load(src, sr=sr, duration=a.do)
C = np.abs(librosa.cqt(y, sr=sr, hop_length=hop, fmin=librosa.note_to_hz('A0'), n_bins=88, bins_per_octave=12))
C = librosa.amplitude_to_db(C, ref=np.max(C))  # dB
C = np.maximum(C, -60) + 60  # 0..60
fps = sr / hop
onsets = librosa.onset.onset_detect(y=y, sr=sr, hop_length=hop, backtrack=False, units='frames')
notes = []
peak = C.max()
for f in onsets:
    a0 = C[:, max(0, f - 2)]
    a1 = C[:, min(C.shape[1] - 1, f + 3)]
    d = np.maximum(0, a1 - a0) * (a1 / peak)
    picked = []
    for _ in range(a.max):
        k = int(np.argmax(d))
        if d[k] < 2.5:
            break
        picked.append((k, float(d[k])))
        for h in (0, 12, 19, 24, 28, 31):  # tłumienie alikwotów
            if k + h < 88:
                d[k + h] *= 0.15 if h else 0
        for n in (-1, 1):
            if 0 <= k + n < 88:
                d[k + n] *= 0.3
    for k, s in picked:
        lvl = C[k, min(C.shape[1] - 1, f + 3)]
        e = f + 3
        while e < C.shape[1] - 1 and C[k, e] > lvl - 9 and (e - f) < fps * 1.2:
            e += 1
        notes.append([round(float(f / fps), 3), 21 + k, round(min(1.0, s / 12), 2), round(float(max(0.08, (e - f) / fps)), 3)])

notes.sort()
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w') as fh:
    json.dump({'zrodlo': src, 'notes': notes}, fh, separators=(',', ':'))
print(f'{len(notes)} nut, {len(onsets)} onsetow -> {out}')
for n in notes[:30]:
    print(n, librosa.midi_to_note(n[1], unicode=False))
