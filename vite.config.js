import { defineConfig } from 'vite';
import { writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Zapis z paneli w przeglądarce do plików projektu – jeden adres: POST /__dane/<utwor>/<plik>
// (<utwor> = folder w src/teledyski, <plik> z białej listy PLIKI). Zapis trafia do src/teledyski/<utwor>/dane/<plik>
// i nie przeładowuje strony (inaczej każdy zapis resetowałby podgląd).
//   os.json – oś czasu (ujęcia kamery, ścieżki stanu: src/core/os.js), oryginal/os.json – zamrożona wersja osi,
//   ustawienia.json – ustawienia i kolory z ⚙ (src/core/ustawienia.js), oryginal/ustawienia.json – zamrożone
// Początek sesji: przy starcie serwera (npm run dev) zapamiętuje os.json i ustawienia.json każdego teledysku;
// GET /__sesja/<utwor>/<plik> oddaje je („↺ początek sesji” w ⚙ i na osi czasu – cofa wszystko z tej sesji).
const PLIKI = ['os.json', 'oryginal/os.json', 'ustawienia.json', 'oryginal/ustawienia.json'];
const SESJA = ['os.json', 'ustawienia.json'];
const DANE = /\/src\/teledyski\/[\w-]+\/dane\/(.+)$/;

function panelSaves() {
  let root = process.cwd();
  return {
    name: 'zapis-z-panelu',
    configResolved(c) {
      root = c.root;
    },
    configureServer(server) {
      const sesja = new Map(); // 'utwor/plik' → tekst pliku przy starcie serwera
      const td = path.join(root, 'src/teledyski');
      for (const u of existsSync(td) ? readdirSync(td) : [])
        for (const p of SESJA) {
          const f = path.join(td, u, 'dane', p);
          if (existsSync(f)) sesja.set(`${u}/${p}`, readFileSync(f, 'utf8'));
        }
      server.middlewares.use('/__sesja/', (req, res) => {
        const key = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '');
        const [u, p] = key.split('/');
        if (req.method !== 'GET' || !/^[\w-]+$/.test(u ?? '') || !SESJA.includes(p)) {
          res.statusCode = 400;
          return res.end(`zły adres: ${req.url}`);
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(sesja.get(key) ?? '{}'); // pliku nie było przy starcie = pusty
      });
      server.middlewares.use('/__dane/', (req, res) => {
        const [utwor, ...rest] = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '').split('/');
        const plik = rest.join('/');
        const dir = path.join(root, 'src/teledyski', utwor ?? '', 'dane');
        if (req.method !== 'POST' || !/^[\w-]+$/.test(utwor ?? '') || !PLIKI.includes(plik) || !existsSync(dir)) {
          res.statusCode = 400;
          return res.end(`zły adres zapisu: ${req.url}`);
        }
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', async () => {
          try {
            const d = JSON.parse(body);
            if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('zły format');
            const file = path.join(dir, plik);
            await mkdir(path.dirname(file), { recursive: true });
            await writeFile(file, body, 'utf8');
            res.end('ok');
          } catch (e) {
            res.statusCode = 400;
            res.end(String(e.message));
          }
        });
      });
    },
    hotUpdate({ file }) {
      const m = file.replaceAll('\\', '/').match(DANE);
      if (m && PLIKI.includes(m[1])) return [];
    },
  };
}

// Strona na GitHub Pages: https://boryspimpek.github.io/animations/ – build ze ścieżkami od /animations/.
// npm run dev zostaje pod / (snap i render też); npm run preview – zbudowana strona pod /animations/. Pliki z public/ w kodzie: asset() z src/core/tryb.js.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/animations/' : '/',
  plugins: [panelSaves()],
  build: { chunkSizeWarningLimit: 2000 },
}));
