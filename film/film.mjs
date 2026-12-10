// Film „jak to działa”: scena = prawdziwy edytor (teledysk na stronie) sterowany skryptem + plansza rysunku technicznego.
//
//   npm run film -- ujecia                      → film/out/ujecia.mp4 (1920×1080, 30 kl./s, bez dźwięku)
//   npm run film -- ujecia --plansza            → tylko plansza od nowa (nagranie edytora z poprzedniego razu)
//   npm run film -- ujecia --podglad 3.5,8.4,16 → pojedyncze klatki (PNG) do obejrzenia, bez MP4
//
// Etapy:
// 1. Edytor: Chromium (karta graficzna) otwiera teledysk w oknie app.size. requestAnimationFrame i performance.now są
//    podmienione – jedna klatka filmu = dokładnie jedno wywołanie rAF z czasem +1/fps, więc teledysk, odtwarzacz,
//    oś czasu i kontrolki kamery idą równo, choć zrzut trwa dłużej. Kursor i klawiatura to prawdziwe zdarzenia
//    Playwright (strona reaguje jak na człowieka); zapisy /__dane są zablokowane – pliki użytkownika nietknięte.
//    Log: pozycja kursora, kliknięcia, klawisze, prostokąty elementów do objaśnień – co klatkę.
// 2. Plansza (film/plansza.html): renderAt(T) z logiem, zrzut z przezroczystym tłem.
// 3. ffmpeg: nagranie edytora w miejscu app.at, plansza na wierzch → H.264.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined || v.startsWith('--')) return args.splice(i, 1) && true;
  args.splice(i, 2);
  return v;
};
const fps = Number(flag('--fps') ?? 30);
const tylkoPlansza = !!flag('--plansza');
const podglad = flag('--podglad');
const gpuMode = flag('--gpu') ?? 'd3d11';
const scenaId = args[0] ?? 'ujecia';
const S = (await import(pathToFileURL(path.resolve('film/sceny', `${scenaId}.js`)).href)).default;
const out = path.resolve('film/out', scenaId);
const N = Math.round(S.dur * fps);
const chwile = podglad ? String(podglad).split(',').map(Number) : null;
const zapisz = chwile ? new Set(chwile.map((T) => Math.round(T * fps))) : null;

function findFfmpeg() {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {}
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
  if (existsSync(base))
    for (const pkg of readdirSync(base).filter((d) => d.startsWith('Gyan.FFmpeg')))
      for (const sub of readdirSync(path.join(base, pkg))) {
        const exe = path.join(base, pkg, sub, 'bin/ffmpeg.exe');
        if (existsSync(exe)) return exe;
      }
  throw new Error('Nie znaleziono ffmpeg (winget install Gyan.FFmpeg).');
}
const run = (exe, a) =>
  new Promise((res, rej) => {
    const p = spawn(exe, a, { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('error', rej);
    p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${exe} → kod ${c}`))));
  });

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const nr = (n) => String(n).padStart(5, '0');
const postep = (etap, n) => (n % fps === 0 || n === N - 1) && process.stdout.write(`\r  ${etap}: ${((100 * (n + 1)) / N).toFixed(0).padStart(3)}%  `);

const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const angle = { d3d11: ['--use-angle=d3d11'], gl: ['--use-angle=gl'], swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }[gpuMode];
const browser = await chromium.launch({ args: [...angle, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-sandbox'] });
const bledy = [];

try {
  await mkdir(path.join(out, 'app'), { recursive: true });
  await mkdir(path.join(out, 'plansza'), { recursive: true });
  const logFile = path.join(out, 'log.json');
  let log;

  // ================================================================ 1. edytor
  if (!tylkoPlansza) {
    const [AW, AH] = S.app.size;
    const page = await browser.newPage({ viewport: { width: AW, height: AH } });
    page.on('console', (m) => m.type() === 'error' && bledy.push(`[edytor] ${m.text()}`));
    page.on('pageerror', (e) => bledy.push(`[edytor] ${e.message}`));
    await page.addInitScript(([w, h]) => {
      window.__snapMode = true;
      window.__snapFrame = { width: w, height: h };
      // zegar filmu: rAF tylko na żądanie, z czasem filmu
      let now = 0;
      let n = 0;
      let kolejka = [];
      window.requestAnimationFrame = (cb) => (kolejka.push([++n, cb]), n);
      window.cancelAnimationFrame = (id) => (kolejka = kolejka.filter(([i]) => i !== id));
      performance.now = () => now;
      window.__film = {
        krok(ms) {
          now += ms;
          const cbs = kolejka;
          kolejka = [];
          for (const [, cb] of cbs) cb(now);
        },
      };
    }, [AW, AH]);
    for (const [plik, zmien] of Object.entries(S.app.dane ?? {})) {
      const json = zmien(JSON.parse(await readFile(path.resolve('src/teledyski', plik), 'utf8')));
      await page.route(`**/${plik}*`, (r) => r.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(json)};` }));
    }
    await page.route('**/__dane/**', (r) => r.fulfill({ body: 'ok' })); // nic nie zapisuje się do plików projektu
    await page.goto(`${url}#${S.app.id}`);
    for (let i = 0; !(await page.evaluate(() => !!window.__stage)); i++) {
      if (i > 300) throw new Error('teledysk się nie załadował');
      await page.evaluate(() => window.__film.krok(16));
      await new Promise((r) => setTimeout(r, 50));
    }
    // przejścia CSS idą w prawdziwym czasie – w filmie bez nich (plansza animuje to, co ważne)
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    await page.evaluate(() => {
      for (let i = 0; i < 20; i++) window.__film.krok(1000 / 60);
    });
    await page.evaluate((t) => {
      window.__stage.seek(t);
      window.__stage.paused = false;
    }, S.app.start);

    const rect = (sel) =>
      page.evaluate((sel) => {
        const els = document.querySelectorAll(sel);
        const el = els[els.length - 1];
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return null;
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }, sel);
    const srodek = async (cel) => {
      if (Array.isArray(cel)) return { x: cel[0], y: cel[1] };
      const r = await rect(cel);
      if (!r) throw new Error(`brak elementu ${cel}`);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    };

    const kroki = [...S.kroki].sort((a, b) => a.t - b.t);
    let k = 0;
    const kur = { x: AW + 80, y: AH + 80, vis: false, down: false };
    let ruch = null; // { from, to, t0, t1, przycisk? }
    let kolko = null; // { dy, t0, t1, zrobione }
    log = { fps, klatki: [], kliki: [], klawisze: [] };
    const myszNa = (x, y) => page.mouse.move(Math.max(0, Math.min(AW - 1, x)), Math.max(0, Math.min(AH - 1, y)));

    for (let n = 0; n < N; n++) {
      const T = n / fps;
      while (k < kroki.length && kroki[k].t <= T + 1e-6) {
        const s = kroki[k++];
        if (s.ukryj) kur.vis = false;
        if (s.skad) Object.assign(kur, { x: s.skad[0], y: s.skad[1], vis: true });
        if (s.idz || s.idzCzas != null) {
          let to;
          if (s.idz) to = await srodek(s.idz);
          else {
            const r = await rect('#track');
            const dur = await page.evaluate(() => window.__meta.duration);
            to = { x: r.x + (s.idzCzas / dur) * r.w, y: r.y + r.h / 2 };
          }
          ruch = { from: { x: kur.x, y: kur.y }, to, t0: s.t, t1: s.t + s.czas };
        }
        if (s.ciagnij) {
          await myszNa(kur.x, kur.y);
          await page.mouse.down({ button: s.przycisk ?? 'left' });
          kur.down = true;
          ruch = { from: { x: kur.x, y: kur.y }, to: { x: kur.x + s.ciagnij[0], y: kur.y + s.ciagnij[1] }, t0: s.t, t1: s.t + s.czas, przycisk: s.przycisk ?? 'left' };
        }
        if (s.klik) {
          await myszNa(kur.x, kur.y);
          await page.mouse.down();
          await page.mouse.up();
          log.kliki.push({ T, x: kur.x, y: kur.y });
        }
        if (s.kolko) kolko = { dy: s.kolko, t0: s.t, t1: s.t + s.czas, zrobione: 0 };
        if (s.klawisz) {
          await page.keyboard.press(s.klawisz);
          log.klawisze.push({ T, napis: s.napis, opis: s.opis, x: kur.x, y: kur.y });
        }
      }
      if (ruch) {
        const u = Math.min(1, (T - ruch.t0) / (ruch.t1 - ruch.t0));
        const e = ruch.przycisk ? u * u * (3 - 2 * u) : ease(u);
        const dx = ruch.to.x - ruch.from.x;
        const dy = ruch.to.y - ruch.from.y;
        const luk = ruch.przycisk ? 0 : Math.sin(Math.PI * e) * 0.08; // ręka jedzie lekkim łukiem
        kur.x = ruch.from.x + dx * e - dy * luk;
        kur.y = ruch.from.y + dy * e + dx * luk;
        await myszNa(kur.x, kur.y);
        if (u >= 1) {
          if (ruch.przycisk) {
            await page.mouse.up({ button: ruch.przycisk });
            kur.down = false;
          }
          ruch = null;
        }
      }
      if (kolko) {
        const u = Math.min(1, (T - kolko.t0) / (kolko.t1 - kolko.t0));
        const cel = kolko.dy * u;
        await page.mouse.wheel(0, cel - kolko.zrobione);
        kolko.zrobione = cel;
        if (u >= 1) kolko = null;
      }
      await page.evaluate((ms) => window.__film.krok(ms), 1000 / fps);
      const cele = [];
      for (const o of S.objasnienia) cele.push(T >= o.od - 0.05 && T <= o.do + 0.3 ? await rect(o.cel) : null);
      log.klatki.push({ x: kur.x, y: kur.y, vis: kur.vis, down: kur.down, cele });
      if (!zapisz || zapisz.has(n)) await page.screenshot({ path: path.join(out, 'app', `${nr(n)}.png`) });
      postep('edytor', n);
    }
    await page.close();
    await writeFile(logFile, JSON.stringify(log));
    console.log('');
  } else log = JSON.parse(await readFile(logFile, 'utf8'));

  // ================================================================ 2. plansza
  const pl = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  pl.on('console', (m) => m.type() === 'error' && bledy.push(`[plansza] ${m.text()}`));
  pl.on('pageerror', (e) => bledy.push(`[plansza] ${e.message}`));
  await pl.goto(`${url}film/plansza.html?scena=${scenaId}`);
  await pl.waitForFunction(() => window.__gotowe);
  await pl.evaluate((l) => window.__ustaw(l), log);
  const ramki = zapisz ? [...zapisz].sort((a, b) => a - b) : [...Array(N).keys()];
  for (const n of ramki) {
    await pl.evaluate((T) => window.renderAt(T), n / fps);
    await pl.screenshot({ path: path.join(out, 'plansza', `${nr(n)}.png`), omitBackground: true });
    postep('plansza', n);
  }
  console.log('');

  // ================================================================ 3. złożenie
  const ff = findFfmpeg();
  const [AX, AY] = S.app.at;
  const sklad = `[0]pad=1920:1080:${AX}:${AY}:color=0x163d74[b];[b][1]overlay=0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`;
  if (zapisz) {
    for (const n of ramki) {
      const plik = path.join(out, `podglad-${(n / fps).toFixed(2)}.png`);
      await run(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(out, 'app', `${nr(n)}.png`), '-i', path.join(out, 'plansza', `${nr(n)}.png`),
        '-filter_complex', `[0]pad=1920:1080:${AX}:${AY}:color=0x163d74[b];[b][1]overlay=0:0`, plik]);
      console.log(`→ ${plik}`);
    }
  } else {
    const plik = path.resolve('film/out', `${scenaId}.mp4`);
    await run(ff, ['-hide_banner', '-loglevel', 'error', '-y',
      '-framerate', String(fps), '-i', path.join(out, 'app', '%05d.png'),
      '-framerate', String(fps), '-i', path.join(out, 'plansza', '%05d.png'),
      '-filter_complex', sklad,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-movflags', '+faststart', plik]);
    console.log(`→ ${plik}`);
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(bledy.length ? `\nBłędy (${bledy.length}):\n${bledy.slice(0, 20).join('\n')}` : 'Konsola: bez błędów');
