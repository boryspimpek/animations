// Nowy teledysk z szablonu (scripts/szablon/): muzyka, timingi, jedna scena startowa, pusta oś czasu i ustawienia.
//
//   npm run nowy -- --utwor moja-piosenka [--tytul "Moja Piosenka"] [--nr 31] [--opis "…"] [--mp3 plik] [--timingi plik]
//
// Bierze z piosenki/<utwor>/: mp3 (jedyny plik .mp3) i timingi z edytora (*_timings.json, bez kopii .backup).
// Zakłada (niczego nie nadpisuje – istniejący teledysk = błąd):
//   public/assets/<utwor>/<utwor>.mp3
//   src/teledyski/<utwor>/muzyka.js, sceny/start.js, dane/timings.json (kopia timingów), dane/os.json, dane/ustawienia.json,
//   dane/oryginal/os.json, dane/oryginal/ustawienia.json (puste)
//   src/animations/<nr>-<utwor>-teledysk.js
// --nr – kolejność na stronie; domyślnie następna wolna grupa (1x Pure, 2x Fix That → 31).
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

const utwor = opt('utwor');
if (!utwor || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(utwor)) fail('podaj --utwor nazwa-z-myslnikami (małe litery, cyfry, myślniki)');
const src = path.join(ROOT, 'piosenki', utwor);
const files = existsSync(src) ? await readdir(src) : [];
const pick = (given, test, what) => {
  if (given) return path.resolve(given);
  const found = files.filter(test);
  if (found.length !== 1) fail(`w piosenki/${utwor}/ ${found.length ? 'jest kilka plików' : 'nie ma pliku'} ${what}${found.length ? `: ${found.join(', ')}` : ''} – podaj go wprost`);
  return path.join(src, found[0]);
};
const mp3 = pick(opt('mp3'), (f) => f.toLowerCase().endsWith('.mp3'), '.mp3 (--mp3)');
const timPath = pick(opt('timingi'), (f) => f.endsWith('_timings.json') && !f.includes('.backup'), '*_timings.json (--timingi)');

const timings = JSON.parse(await readFile(timPath, 'utf8'));
for (const k of ['duration', 'beats', 'lines']) if (!timings[k]?.length && !timings[k]) fail(`timingi bez pola „${k}”: ${timPath}`);
if (timings.beats.length < 2) fail('timingi mają mniej niż 2 beaty');
const firstWord = timings.lines.flatMap((l) => l.words ?? [])[0]?.start ?? 0;

const animDir = path.join(ROOT, 'src', 'animations');
const used = (await readdir(animDir)).map((f) => parseInt(f, 10)).filter((n) => !isNaN(n));
const nr = opt('nr') ? +opt('nr') : (Math.floor(Math.max(0, ...used) / 10) + 1) * 10 + 1;
if (!Number.isInteger(nr) || nr < 1 || nr > 99) fail('--nr: liczba 1–99');
const id = `${nr}-${utwor}-teledysk`;
const tytul = opt('tytul') ?? path.basename(mp3, path.extname(mp3)).replace(/\b\w/g, (c) => c.toUpperCase());
const opis = opt('opis') ?? `Nowy teledysk: ${tytul}.`;

const dir = path.join(ROOT, 'src', 'teledyski', utwor);
const animFile = path.join(animDir, `${id}.js`);
const asset = path.join(ROOT, 'public', 'assets', utwor, `${utwor}.mp3`);
for (const p of [dir, animFile, asset]) if (existsSync(p)) fail(`już istnieje: ${path.relative(ROOT, p)} – niczego nie nadpisuję`);
if ((await readdir(animDir)).some((f) => parseInt(f, 10) === nr)) fail(`numer ${nr} jest zajęty (--nr)`);

const fill = (s) =>
  s
    .replaceAll('__UTWOR__', utwor)
    .replaceAll('__TYTUL__', tytul.replace(/['\\]/g, '\\$&'))
    .replaceAll('__OPIS__', opis.replace(/['\\]/g, '\\$&'))
    .replaceAll('__ID__', id)
    .replaceAll('__NR__', String(nr))
    .replaceAll('__PIERWSZE__', String(Math.round(firstWord * 1000) / 1000));
const tpl = (f) => readFile(path.join(ROOT, 'scripts', 'szablon', f), 'utf8').then(fill);

await mkdir(path.join(dir, 'dane', 'oryginal'), { recursive: true });
await mkdir(path.join(dir, 'sceny'), { recursive: true });
await mkdir(path.dirname(asset), { recursive: true });
await copyFile(mp3, asset);
await writeFile(path.join(dir, 'dane', 'timings.json'), JSON.stringify(timings, null, 2) + '\n');
for (const f of ['os.json', 'ustawienia.json', 'oryginal/os.json', 'oryginal/ustawienia.json']) await writeFile(path.join(dir, 'dane', f), '{\n}\n');
await writeFile(path.join(dir, 'muzyka.js'), await tpl('muzyka.js'));
await writeFile(path.join(dir, 'sceny', 'start.js'), await tpl('start.js'));
await writeFile(animFile, await tpl('teledysk.js'));

const rel = (p) => path.relative(ROOT, p).replaceAll('\\', '/');
console.log(`✓ teledysk „${tytul}” (#${id})
  ${rel(asset)}
  ${rel(dir)}/  (muzyka.js, sceny/start.js, dane/)
  ${rel(animFile)}
  ${timings.lines.length} linijek, ${timings.beats.length} beatów, ${timings.duration.toFixed(1)} s, pierwsze słowo ${firstWord.toFixed(2)} s

Dalej:
  npm run dev → http://localhost:5173/#${id}
  beaty z ręcznych znaczników Audacity:  python scripts/beaty.py --utwor ${utwor} --znaczniki piosenki/${utwor}/Etykiety.txt
  głośność wokalu (pole "vocals" w timingach): python scripts/obwiednia.py --utwor ${utwor}  (potem import w muzyka.js)
  miniatura na stronę startową:  npm run snap -- ${id} 20  →  ffmpeg -i .snapshots/${id}-t20.png -q:v 3 public/assets/miniatury/${id}.jpg`);
