// Render teledysku do MP4 klatka po klatce (offline, z muzyką) – do wrzucenia na YouTube / Facebook / Instagram.
//
//   npm run render                                  → render/teledysk-1080p30.mp4 (cały utwór)
//   npm run render -- --od 60 --do 70               → próbka 10 s
//   npm run render -- --fps 60                      → 60 kl./s (dwa razy dłużej)
//   npm run render -- --4k                          → render 1920×1080 przeskalowany do 3840×2160 (YouTube daje
//                                                     wtedy lepszy kodek; linie zostają takie jak w podglądzie)
//   npm run render -- --nvenc                       → kodowanie na karcie NVIDIA (szybciej, plik trochę większy)
//   npm run render -- --out moj.mp4 --id 11-pure-teledysk --size 1920x1080 --crf 16 --gpu swiftshader --widoczny
//   --dane style.json=C:/tmp/test.json              → jak w snap: podmiana pliku z dane/ tylko w renderze
//   --audio plik.mp3                               → inna muzyka (domyślnie meta.audio animacji)
//
// Jak to działa: przeglądarka (Chromium z Playwright, na karcie graficznej) dla każdej klatki n robi
// __stage.advanceTo(od + n/fps) – czyli ten sam deterministyczny czas co w snap – zapisuje canvas jako PNG
// (bezstratnie) i wysyła go POST-em do lokalnego serwera Vite, który przekazuje je do ffmpeg. ffmpeg dokłada mp3 od tej
// samej chwili. Żadna klatka nie ginie, obraz i dźwięk są zgodne co do klatki, niezależnie od szybkości komputera.
// Ctrl+C przerywa i zamyka plik poprawnie (da się obejrzeć to, co już jest).
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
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

const id = flag('--id') ?? '11-pure-teledysk';
const fps = Number(flag('--fps') ?? 30);
const [width, height] = String(flag('--size') ?? '1920x1080').split('x').map(Number);
const upscale4k = !!flag('--4k');
const nvenc = !!flag('--nvenc');
const crf = Number(flag('--crf') ?? 16);
const gpuMode = flag('--gpu') ?? 'd3d11'; // d3d11 | gl | swiftshader
const headed = !!flag('--widoczny');
const od = Number(flag('--od') ?? 0);
const doArg = flag('--do');
const audioArg = flag('--audio');
let audioFile = audioArg && path.resolve(audioArg); // bez --audio: meta.audio animacji (ustalane po załadowaniu strony)
const dataOverrides = [];
for (let d; (d = flag('--dane')); ) {
  const [name, file] = String(d).split('=');
  dataOverrides.push({ name, json: JSON.parse(await readFile(file, 'utf8')) });
}
const label = `${upscale4k ? '2160p' : `${height}p`}${fps}`;
const outFile = path.resolve(flag('--out') ?? `render/${id.replace(/^\d+-/, '')}-${label}${od || doArg ? `-${od}-${doArg ?? 'koniec'}` : ''}.mp4`);
if (args.length) {
  console.error(`Nieznane argumenty: ${args.join(' ')}`);
  process.exit(1);
}

// ffmpeg: z PATH albo z instalacji winget (Gyan.FFmpeg)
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
  console.error('Nie znaleziono ffmpeg (winget install Gyan.FFmpeg).');
  process.exit(1);
}
const ffmpegExe = findFfmpeg();

await mkdir(path.dirname(outFile), { recursive: true });

// ---------- serwer Vite + odbiór klatek ----------
let sink = null; // (Buffer) => Promise – ustawiane, gdy ffmpeg wystartuje
const server = await createServer({
  logLevel: 'error',
  server: { port: 0, open: false },
  plugins: [
    {
      name: 'odbior-klatek',
      configureServer(s) {
        s.middlewares.use('/__klatka', (req, res) => {
          const chunks = [];
          req.on('data', (c) => chunks.push(c));
          req.on('end', async () => {
            const buf = Buffer.concat(chunks);
            if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) {
              res.statusCode = 400;
              return res.end(`to nie jest PNG (${buf.length} B)`);
            }
            try {
              await sink(buf);
              res.end('ok');
            } catch (e) {
              res.statusCode = 500;
              res.end(String(e.message));
            }
          });
        });
      },
    },
  ],
});
await server.listen();
const url = server.resolvedUrls.local[0];

const angle = { d3d11: ['--use-angle=d3d11'], gl: ['--use-angle=gl'], swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }[gpuMode];
const browser = await chromium.launch({
  headless: !headed,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), // other Chromium than Playwright's own
  args: [...angle, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});

let ffmpeg = null;
let stopRequested = false;
process.on('SIGINT', () => {
  if (stopRequested) process.exit(130);
  stopRequested = true;
  console.log('\nPrzerywam – kończę plik…');
});

try {
  const page = await browser.newPage({ viewport: { width: Math.min(width, 1920), height: Math.min(height, 1080) } });
  const logs = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.addInitScript(() => (window.__snapMode = true));
  await page.addInitScript(([w, h]) => (window.__snapFrame = { width: w, height: h }), [width, height]);
  for (const { name, json } of dataOverrides)
    await page.route(`**/${name.includes('/') ? name : `dane/${name}`}*`, (route) =>
      route.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(json)};` }),
    );
  // zapisy z paneli (/__dane/…) zablokowane – render nigdy nie rusza plików projektu
  // (tylko te adresy – przechwytywanie przez Playwright spowalnia wysyłanie klatek)
  await page.route('**/__dane/**', (route) => route.fulfill({ body: 'ok' }));

  await page.goto(`${url}#${id}`);
  await page.waitForFunction(() => window.__stage, null, { timeout: 30000 });
  if (!audioFile) {
    const a = await page.evaluate(() => window.__meta?.audio);
    if (!a) throw new Error(`Animacja ${id} nie ma meta.audio – podaj --audio plik.mp3`);
    audioFile = path.resolve('public', a.replace(/^\//, ''));
  }

  const info = await page.evaluate(() => {
    const gl = window.__stage.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      w: gl.drawingBufferWidth,
      h: gl.drawingBufferHeight,
    };
  });
  console.log(`GPU w przeglądarce: ${info.gpu}`);
  if (/swiftshader/i.test(info.gpu) && gpuMode !== 'swiftshader')
    console.log('UWAGA: przeglądarka nie dostała karty graficznej (SwiftShader) – będzie bardzo wolno. Spróbuj --widoczny albo --gpu gl.');
  if (info.w !== width || info.h !== height) throw new Error(`canvas ma ${info.w}×${info.h}, a miał mieć ${width}×${height}`);

  const songLen = Number(
    execSync(`"${ffmpegExe.replace('ffmpeg.exe', 'ffprobe.exe').replace(/^ffmpeg$/, 'ffprobe')}" -v error -show_entries format=duration -of csv=p=0 "${audioFile}"`)
      .toString()
      .trim(),
  );
  const end = Math.min(doArg ? Number(doArg) : songLen, songLen);
  const frames = Math.round((end - od) * fps);
  if (!(frames > 0)) throw new Error(`pusty zakres: od ${od} do ${end}`);

  // ---------- ffmpeg ----------
  const vf = [];
  if (upscale4k) vf.push('scale=3840:2160:flags=lanczos');
  vf.push('scale=out_color_matrix=bt709:out_range=tv', 'format=yuv420p');
  const venc = nvenc
    ? ['-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', String(crf + 2), '-b:v', '0', '-maxrate', upscale4k ? '80M' : '40M', '-bufsize', '80M', '-profile:v', 'high']
    : ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-tune', 'animation', '-profile:v', 'high', '-x264-params', 'keyint=' + fps * 2];
  const ffArgs = [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', 'pipe:0',
    '-ss', String(od), '-t', String(end - od), '-i', audioFile,
    '-map', '0:v', '-map', '1:a',
    '-vf', vf.join(','),
    ...venc,
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart',
    outFile,
  ];
  ffmpeg = spawn(ffmpegExe, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg zakończył się kodem ${code}`))));
  });
  let pipeError = null;
  ffmpeg.stdin.on('error', (e) => (pipeError = e));
  sink = (buf) =>
    new Promise((resolve, reject) => {
      if (pipeError) return reject(pipeError);
      if (!ffmpeg.stdin.write(buf)) ffmpeg.stdin.once('drain', resolve);
      else resolve();
    });

  console.log(
    `Render ${id}: ${od.toFixed(2)}–${end.toFixed(2)} s, ${frames} klatek, ${width}×${height}${upscale4k ? ' → 3840×2160' : ''} @ ${fps} kl./s, ` +
      `${nvenc ? 'NVENC' : `x264 crf ${crf}`}\n→ ${outFile}`,
  );

  // przewinięcie do początku (symulacja krokami, bez renderu po drodze)
  const step = 1 / fps / Math.max(1, Math.ceil(60 / fps)); // co najmniej 60 kroków symulacji na sekundę, równo z klatkami
  await page.evaluate(([t, s]) => window.__stage.advanceTo(t, s), [od, step]);

  const t0 = Date.now();
  let done = 0;
  for (let n = 0; n < frames && !stopRequested; n++) {
    const t = od + n / fps;
    const err = await page.evaluate(
      async ([t, s]) => {
        const st = window.__stage;
        st.advanceTo(t, s);
        // bezstratny PNG kodowany przez przeglądarkę poza głównym wątkiem: ~0,7 MB zamiast 8 MB surowych pikseli
        // (surowe piksele przez fetch/WebSocket to 80–200 ms na klatkę, PNG ~35 ms)
        const png = await new Promise((r) => st.renderer.domElement.toBlob(r, 'image/png'));
        const r = await fetch('/__klatka', { method: 'POST', body: png });
        return r.ok ? null : await r.text();
      },
      [t, step],
    );
    if (err) throw new Error(`klatka ${n}: ${err}`);
    done = n + 1;
    if (done % fps === 0 || done === frames) {
      const el = (Date.now() - t0) / 1000;
      const speed = done / el;
      const eta = (frames - done) / speed;
      const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
      process.stdout.write(
        `\r  ${((done / frames) * 100).toFixed(1).padStart(5)}%  klatka ${done}/${frames}  t=${t.toFixed(1)} s  ${speed.toFixed(1)} kl./s  zostało ~${mmss(eta)}   `,
      );
    }
  }
  ffmpeg.stdin.end();
  await ffDone;
  ffmpeg = null;
  const el = (Date.now() - t0) / 1000;
  console.log(`\nGotowe: ${done} klatek (${(done / fps).toFixed(1)} s filmu) w ${Math.floor(el / 60)} min ${Math.round(el % 60)} s → ${outFile}`);
  console.log(logs.length ? `Konsola (${logs.length}):\n${logs.slice(0, 20).join('\n')}` : 'Konsola: bez błędów i ostrzeżeń');
} finally {
  if (ffmpeg) {
    ffmpeg.stdin.end();
    await new Promise((r) => ffmpeg.on('close', r));
  }
  await browser.close();
  await server.close();
}
