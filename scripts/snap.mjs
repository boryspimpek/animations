// Podgląd animacji bez otwierania przeglądarki: zrzuty ekranu w wybranych momentach + błędy z konsoli.
//
//   node scripts/snap.mjs <id-animacji> [czasy...] [--size 1280x720] [--ui]
//   node scripts/snap.mjs 11-pure-teledysk 0 10 20
//   --dane style.json=C:/tmp/test.json – podmienia plik z folderu dane/ teledysku tylko w przeglądarce zrzutów
//   (przy dwóch teledyskach z tym samym plikiem: --dane pure-absurdity/dane/style.json=...)
//   (testy bez ruszania plików użytkownika; można podać kilka razy)
//
// Zrzuty trafiają do .snapshots/<id>-t<czas>.png. Czasy muszą rosnąć (symulacja idzie do przodu).
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const [v] = args.splice(i, 2).slice(1);
  return v ?? true;
};
const sizeArg = flag('--size') ?? '1280x720';
const dataOverrides = [];
for (let d; (d = flag('--dane')); ) {
  const [name, file] = String(d).split('=');
  dataOverrides.push({ name, json: JSON.parse(await readFile(file, 'utf8')) });
}
const showUi = args.includes('--ui') && args.splice(args.indexOf('--ui'), 1);
const [id, ...timeArgs] = args;
if (!id) {
  console.error('Użycie: node scripts/snap.mjs <id-animacji> [czasy...] [--size WxH] [--ui]');
  process.exit(1);
}
const times = (timeArgs.length ? timeArgs : ['0', '1', '3']).map(Number).sort((a, b) => a - b);
const [width, height] = sizeArg.split('x').map(Number);

const outDir = path.resolve('.snapshots');
await mkdir(outDir, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const url = server.resolvedUrls.local[0];

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), // other Chromium than Playwright's own
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const logs = [];
try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => {
    // "GL Driver Message" to szum programowego renderera (SwiftShader) przy robieniu zrzutów.
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message'))
      logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.addInitScript(() => (window.__snapMode = true));
  // animacje ze stałym kadrem (meta.frame) renderują się w rozdzielczości zrzutu – programowy renderer jest wolny
  await page.addInitScript(([width, height]) => (window.__snapFrame = { width, height }), [width, height]);
  for (const { name, json } of dataOverrides)
    await page.route(`**/${name.includes('/') ? name : `dane/${name}`}*`, (route) =>
      route.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(json)};` }),
    );
  await page.route('**/__*', (route) => route.fulfill({ body: 'ok' })); // zrzuty nigdy nie zapisują do plików projektu

  await page.goto(`${url}#${id}`);
  await page.waitForFunction(() => window.__stage, null, { timeout: 15000 });
  if (!showUi) await page.evaluate(() => document.body.classList.add('hide-ui'));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  const ok = await page.evaluate(() => {
    const gl = window.__stage.renderer.getContext();
    return !!gl && !gl.isContextLost();
  });
  if (!ok) logs.push('[snap] brak kontekstu WebGL');

  for (const t of times) {
    const actual = await page.evaluate((t) => window.__stage.advanceTo(t), t);
    const file = path.join(outDir, `${id.replace(/[^\w.-]+/g, '_')}-t${t}.png`);
    await page.screenshot({ path: file, timeout: 180000 }); // programowy renderer bywa wolny przy ciężkich scenach
    console.log(`zrzut t=${actual.toFixed(2)}s → ${file}`);
  }
} finally {
  await browser.close();
  await server.close();
}

console.log(logs.length ? `\nKonsola (${logs.length}):\n${logs.join('\n')}` : '\nKonsola: bez błędów i ostrzeżeń');
