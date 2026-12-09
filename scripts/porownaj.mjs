// Siatka bezpieczeństwa przebudowy: porównanie klatek kontrolnych teledysków przed zmianą i po niej.
//
//   npm run porownaj -- wzorzec          → renderuje klatki kontrolne obu teledysków w obu trybach (ok. 5 min)
//                                          i zamraża kopię wszystkich plików dane/*.json (.porownanie/dane/)
//   npm run porownaj                     → dokładnie (programowy renderer, ok. 4 min): renderuje te same klatki teraz
//                                          i porównuje z wzorcem piksel w piksel;
//                                          różne klatki: .porownanie/roznice/<id>-t<t>.png (przed | po | różnica)
//   npm run porownaj -- --szybko         → na karcie graficznej (ok. 40 s); karta daje drobny szum (kilkadziesiąt
//                                          pikseli w Pure), więc klatka liczy się jako różna dopiero od --tolerancja
//                                          (domyślnie 0.05% pikseli). Przed zamknięciem etapu – zawsze dokładnie.
//   --id 21-fixthat-teledysk             → tylko jeden teledysk (można podać kilka razy)
//   --co 1                               → odstęp klatek w s (domyślnie 1); --czasy 13.1,22.96 – dodatkowe chwile
//   --size 960x540                       → rozdzielczość (domyślnie 960x540)
//   --prog 8                             → piksel liczy się jako zmieniony, gdy któryś kanał różni się o więcej (0–255)
//   --dane-teraz                         → przy sprawdzaniu weź obecne pliki dane/, a nie zamrożone z wzorca
//
// Sprawdzanie podstawia zamrożone pliki dane/ (te, które jeszcze istnieją), więc zmiany ujęć czy kolorów zrobione
// w panelach między wzorcem a sprawdzeniem nie wyglądają jak błąd kodu. Math.random dostaje stałe ziarno.
// Zapisy z paneli (/__*) są zablokowane – skrypt nigdy nie rusza plików projektu poza .porownanie/.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile, readdir, rm, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined || v.startsWith('--')) {
    args.splice(i, 1);
    return true;
  }
  args.splice(i, 2);
  return v;
};
const ids = [];
for (let v; (v = flag('--id')); ) ids.push(v);
const every = Number(flag('--co') ?? 1);
const extra = String(flag('--czasy') ?? '').split(',').filter(Boolean).map(Number);
const [width, height] = String(flag('--size') ?? '960x540').split('x').map(Number);
const fast = !!flag('--szybko');
const prog = Number(flag('--prog') ?? 8);
const tolerance = Number(flag('--tolerancja') ?? (fast ? 0.05 : 0)) / 100;
const daneTeraz = !!flag('--dane-teraz');
const mode = args[0] === 'wzorzec' ? 'wzorzec' : 'sprawdz';
if (args.length > (args[0] === 'wzorzec' ? 1 : 0)) {
  console.error(`Nieznane argumenty: ${args.join(' ')}`);
  process.exit(1);
}

const ROOT = path.resolve('.porownanie');
const baseDir = (gpu) => path.join(ROOT, `wzorzec-${gpu === 'swiftshader' ? 'dokladny' : 'szybki'}`);
const NOW = path.join(ROOT, 'teraz');
const DIFF = path.join(ROOT, 'roznice');
const TELEDYSKI = path.resolve('src/teledyski');

// ---------- dane/: zamrożenie (wzorzec) i podstawienie (sprawdzanie) ----------
async function listDane(root) {
  const out = [];
  if (!existsSync(root)) return out;
  for (const utwor of await readdir(root)) {
    const dir = path.join(root, utwor, 'dane');
    if (!existsSync(dir)) continue;
    for (const f of await readdir(dir)) if (f.endsWith('.json')) out.push(`${utwor}/dane/${f}`);
  }
  return out;
}

const frozenDane = path.join(ROOT, 'dane');
let overrides = [];
if (mode === 'wzorzec') {
  if (!ids.length) await rm(ROOT, { recursive: true, force: true });
  await rm(frozenDane, { recursive: true, force: true });
  await mkdir(frozenDane, { recursive: true });
  for (const rel of await listDane(TELEDYSKI)) {
    await mkdir(path.dirname(path.join(frozenDane, rel)), { recursive: true });
    await cp(path.join(TELEDYSKI, rel), path.join(frozenDane, rel));
  }
} else {
  if (!existsSync(path.join(baseDir(fast ? 'd3d11' : 'swiftshader'), 'info.json'))) {
    console.error('Brak wzorca – najpierw: npm run porownaj -- wzorzec');
    process.exit(1);
  }
  const changed = [];
  for (const rel of await listDane(frozenDane)) {
    const cur = path.join(TELEDYSKI, rel);
    if (!existsSync(cur)) continue; // plik zniknął (np. po migracji) – nie ma czego podstawić
    const frozen = await readFile(path.join(frozenDane, rel), 'utf8');
    if (frozen !== (await readFile(cur, 'utf8'))) changed.push(rel);
    if (!daneTeraz) overrides.push({ rel, json: JSON.parse(frozen) });
  }
  if (changed.length)
    console.log(
      `Pliki dane/ zmienione od wzorca: ${changed.join(', ')}\n` +
        (daneTeraz ? '  (--dane-teraz: biorę obecne)\n' : '  (podstawiam zamrożone z wzorca; --dane-teraz bierze obecne)\n'),
    );
}

// ---------- przeglądarka ----------
const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const ANGLE = {
  d3d11: ['--use-angle=d3d11', '--enable-gpu', '--disable-gpu-sandbox'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
};
const launch = (gpu) => chromium.launch({ args: [...ANGLE[gpu], '--ignore-gpu-blocklist'] });

async function listAnimations() {
  const files = await readdir(path.resolve('src/animations'));
  return files.filter((f) => /^\d+-.*teledysk\.js$/.test(f)).map((f) => f.replace(/\.js$/, ''));
}

/** Renderuje klatki kontrolne jednej animacji do dir/<id>/t<czas>.png; zwraca listę czasów. */
async function renderFrames(browser, gpu, id, dir) {
  const page = await browser.newPage({ viewport: { width, height } });
  const logs = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.addInitScript(() => {
    window.__snapMode = true;
    // stałe ziarno (mulberry32) – wynik nie zależy od losowania
    let s = 0x9e3779b9;
    Math.random = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  await page.addInitScript(([w, h]) => (window.__snapFrame = { width: w, height: h }), [width, height]);
  for (const { rel, json } of overrides)
    await page.route(`**/src/teledyski/${rel}*`, (route) =>
      route.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(json)};` }),
    );
  await page.route('**/__*', (route) => route.fulfill({ body: 'ok' }));

  await page.goto(`${url}#${id}`);
  await page.waitForFunction(() => window.__stage, null, { timeout: 60000 });
  await page.evaluate(() => document.body.classList.add('hide-ui'));
  const info = await page.evaluate(() => {
    const gl = window.__stage.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      duration: window.__meta?.duration ?? 10,
    };
  });

  const times = new Set();
  for (let t = 0; t <= info.duration - 0.05; t += every) times.add(Math.round(t * 100) / 100);
  for (const t of extra) if (t <= info.duration) times.add(t);
  const list = [...times].sort((a, b) => a - b);

  await mkdir(path.join(dir, id), { recursive: true });
  const t0 = Date.now();
  for (const [i, t] of list.entries()) {
    const b64 = await page.evaluate(
      (t) => (window.__stage.advanceTo(t), window.__stage.renderer.domElement.toDataURL('image/png').split(',')[1]),
      t,
    );
    await writeFile(path.join(dir, id, `t${t}.png`), Buffer.from(b64, 'base64'));
    process.stdout.write(`\r${id}: ${i + 1}/${list.length} (t=${t}s)   `);
  }
  console.log(`\r${id}: ${list.length} klatek, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${info.gpu}`);
  if (/swiftshader/i.test(info.gpu) && gpu !== 'swiftshader') console.log('  UWAGA: bez karty graficznej (SwiftShader)');
  if (logs.length) console.log(`  konsola (${logs.length}):\n  ${[...new Set(logs)].slice(0, 10).join('\n  ')}`);
  await page.close();
  return list;
}

/** Porównanie w przeglądarce (bez dodatkowych bibliotek do PNG): liczba zmienionych pikseli + obraz różnicy. */
async function compare(page, before, after) {
  return page.evaluate(
    async ([a, b, prog]) => {
      const load = async (s) => {
        const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext('2d');
        g.drawImage(bmp, 0, 0);
        return { w: bmp.width, h: bmp.height, bmp, d: g.getImageData(0, 0, bmp.width, bmp.height).data };
      };
      const A = await load(a);
      const B = await load(b);
      if (A.w !== B.w || A.h !== B.h) return { changed: -1, max: 255 };
      const n = A.w * A.h;
      const c = new OffscreenCanvas(A.w * 3, A.h);
      const g = c.getContext('2d');
      g.drawImage(A.bmp, 0, 0);
      g.drawImage(B.bmp, A.w, 0);
      const diff = g.createImageData(A.w, A.h);
      let changed = 0;
      let max = 0;
      for (let i = 0; i < n * 4; i += 4) {
        const m = Math.max(Math.abs(A.d[i] - B.d[i]), Math.abs(A.d[i + 1] - B.d[i + 1]), Math.abs(A.d[i + 2] - B.d[i + 2]));
        if (m > max) max = m;
        const gray = (A.d[i] + A.d[i + 1] + A.d[i + 2]) / 12; // przyciemniony obraz „przed” jako tło
        if (m > prog) {
          changed++;
          diff.data.set([255, 40, 40, 255], i);
        } else diff.data.set([gray, gray, gray, 255], i);
      }
      g.putImageData(diff, A.w * 2, 0);
      const png = changed ? await c.convertToBlob({ type: 'image/png' }) : null;
      const buf = png ? new Uint8Array(await png.arrayBuffer()) : null;
      let bin = '';
      if (buf) for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return { changed: changed / n, max, png: buf && btoa(bin) };
    },
    [before.toString('base64'), after.toString('base64'), prog],
  );
}

let browser = null;
try {
  const all = ids.length ? ids : await listAnimations();
  if (mode === 'wzorzec') {
    for (const gpu of ['d3d11', 'swiftshader']) {
      const dir = baseDir(gpu);
      console.log(`\n${gpu === 'swiftshader' ? 'Dokładny (programowy renderer)' : 'Szybki (karta graficzna)'}:`);
      browser = await launch(gpu);
      for (const id of all) await renderFrames(browser, gpu, id, dir);
      await browser.close();
      browser = null;
      await writeFile(path.join(dir, 'info.json'), JSON.stringify({ kiedy: new Date().toISOString(), width, height, gpu, every, extra }, null, 2));
    }
    console.log(`\nWzorzec gotowy: ${ROOT}`);
  } else {
    const gpu = fast ? 'd3d11' : 'swiftshader';
    const BASE = baseDir(gpu);
    const info = JSON.parse(await readFile(path.join(BASE, 'info.json'), 'utf8'));
    if (info.width !== width || info.height !== height)
      console.log(`UWAGA: wzorzec był robiony w ${info.width}x${info.height}, teraz ${width}x${height}`);
    await rm(NOW, { recursive: true, force: true });
    await rm(DIFF, { recursive: true, force: true });
    browser = await launch(gpu);
    const rendered = {};
    for (const id of all) rendered[id] = await renderFrames(browser, gpu, id, NOW);
    await mkdir(DIFF, { recursive: true });
    const cmp = await browser.newPage();
    let bad = 0;
    let total = 0;
    for (const id of all) {
      const rows = [];
      let noise = 0;
      for (const t of rendered[id]) {
        const fb = path.join(BASE, id, `t${t}.png`);
        if (!existsSync(fb)) {
          rows.push(`  t=${t}s – brak we wzorcu`);
          continue;
        }
        total++;
        const r = await compare(cmp, await readFile(fb), await readFile(path.join(NOW, id, `t${t}.png`)));
        if (r.changed === 0) continue;
        if (r.changed > 0 && r.changed <= tolerance) {
          noise++;
          continue;
        }
        bad++;
        const out = path.join(DIFF, `${id}-t${t}.png`);
        if (r.png) await writeFile(out, Buffer.from(r.png, 'base64'));
        rows.push(`  t=${t}s – ${r.changed < 0 ? 'inny rozmiar' : `${(r.changed * 100).toFixed(3)}% pikseli, max ${r.max}`} → ${out}`);
      }
      const n = noise ? ` (${noise} z szumem karty poniżej tolerancji)` : '';
      console.log(`\n${id}: ${rows.length ? `${rows.length} różnych klatek` : 'identycznie'}${n}`);
      if (rows.length) console.log(rows.join('\n'));
    }
    console.log(`\nRazem: ${bad ? `${bad} z ${total} klatek różni się (próg ${prog})` : `wszystkie ${total} klatek identyczne`}`);
    process.exitCode = bad ? 2 : 0;
  }
} finally {
  await browser?.close();
  await server.close();
}
