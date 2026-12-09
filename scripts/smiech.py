# Pierwsza wersja ścieżki „😂 widownia” na osi czasu (dane/os.json, stan.widownia) z nagrania samych śmiechów
# (piosenki/<utwor>/lol.mp3): wybuch śmiechu = znacznik „smiech” albo „ryk” (wg siły) na początku i „cisza” na końcu.
# Nagranie służy tylko do tego ustawienia wstępnego – teledysk go nie używa, dalej znaczniki ustawia użytkownik.
# Ścieżkę wpisuje tylko, gdy jej nie ma (--nadpisz – zastępuje; ręczne zmiany przepadają).
#
#   python scripts/smiech.py --utwor roast [--nadpisz]
#
# Wymaga: librosa, numpy.
import argparse, json, os, re
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument('--utwor', default='roast')
ap.add_argument('--plik', default=None, help='nagranie samych śmiechów (domyślnie piosenki/<utwor>/lol.mp3)')
ap.add_argument('--nadpisz', action='store_true', help='zastąp istniejącą ścieżkę „widownia”')
ap.add_argument('--tlo', type=float, default=35, help='percentyl głośności uznany za szum sali (= 0)')
ap.add_argument('--prog', type=float, default=0.2, help='obwiednia ponad tyle = śmiech trwa')
ap.add_argument('--ryk', type=float, default=0.75, help='szczyt wybuchu ponad tyle = ryk (niżej – śmiech)')
a = ap.parse_args()

dane = f'src/teledyski/{a.utwor}/dane'
src = a.plik or os.path.join('piosenki', a.utwor, 'lol.mp3')
fps = 30
sr = 16000
y, _ = librosa.load(src, sr=sr, mono=True)
hop = sr // fps
db = librosa.amplitude_to_db(librosa.feature.rms(y=y, frame_length=hop * 4, hop_length=hop, center=True)[0], ref=np.max)
# pod śmiechem stale szumi sala: jej poziom (percentyl --tlo) = 0, szczyty (98. percentyl) = 1; wygładzenie ok. 0,15 s
lo, hi = float(np.percentile(db, a.tlo)), float(np.percentile(db, 98))
v = np.clip((db - lo) / max(1e-3, hi - lo), 0, 1)
v = np.convolve(v, np.ones(5) / 5, mode='same')

# wybuchy: obwiednia > prog, przerwy krótsze niż 0,6 s sklejone, krótsze niż 0,3 s pominięte
on = v > a.prog
gap = int(0.6 * fps)
bursts, i, n = [], 0, len(v)
while i < n:
    if not on[i]:
        i += 1
        continue
    j = i
    while j < n and on[j:j + gap].any():
        j += 1
    if (j - i) / fps > 0.3:
        bursts.append((i / fps, j / fps, float(v[i:j].max())))
    i = j

marks = []
for t0, t1, pk in bursts:
    lvl = 'ryk' if pk > a.ryk else 'smiech'
    marks.append({'t': round(max(0, t0 - 0.1), 3), 'wartosc': lvl})
    marks.append({'t': round(t1, 3), 'wartosc': 'cisza'})
for t0, t1, pk in bursts:
    print(f'  {t0:6.2f}–{t1:6.2f} s  szczyt {pk:.2f}  {"ryk" if pk > a.ryk else "śmiech"}')

path = f'{dane}/os.json'
txt = open(path, encoding='utf-8').read()
d = json.loads(txt)
has = 'widownia' in d.get('stan', {})
if has and not a.nadpisz:
    print('ścieżka „widownia” jest już w os.json – nie ruszam (--nadpisz zastępuje)')
    raise SystemExit
# wpis tekstowo (reszta pliku zostaje znak w znak; jeden znacznik w wierszu jak w os.js)
lst = ',\n'.join(f'      {json.dumps(m, ensure_ascii=False, separators=(",", ":"))}' for m in marks)
sec = f'    "widownia": {{ "start": "cisza", "znaczniki": [\n{lst}\n    ] }}'
if has:
    txt = re.sub(r'    "widownia": \{.*?\] \}', lambda m: sec, txt, count=1, flags=re.S)
elif 'stan' in d:
    txt = re.sub(r'("stan"\s*:\s*\{)', lambda m: m.group(1) + '\n' + sec + ',', txt, count=1)
else:
    txt = txt.rstrip().rstrip('}').rstrip() + ',\n  "stan": {\n' + sec + '\n  }\n}\n'
assert json.loads(txt)['stan']['widownia']['znaczniki'] == marks
open(path, 'w', encoding='utf-8').write(txt)
print(f'{len(marks)} znaczników ścieżki „widownia” -> {path}')
