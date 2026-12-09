import { defineConfig } from 'vite';
import { writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

// Zapis z paneli w przeglądarce do plików projektu – jeden adres: POST /__dane/<utwor>/<plik>
// (<utwor> = folder w src/teledyski, <plik> z białej listy PLIKI). Zapis trafia do src/teledyski/<utwor>/dane/<plik>
// i nie przeładowuje strony (inaczej każdy zapis resetowałby podgląd).
//   os.json – oś czasu (ujęcia kamery, ścieżki stanu: src/core/os.js), oryginal/os.json – zamrożona wersja osi,
//   ustawienia.json – ustawienia i kolory z ⚙ (src/core/ustawienia.js), oryginal/ustawienia.json – zamrożone
const PLIKI = ['os.json', 'oryginal/os.json', 'ustawienia.json', 'oryginal/ustawienia.json'];
const DANE = /\/src\/teledyski\/[\w-]+\/dane\/(.+)$/;

function panelSaves() {
  let root = process.cwd();
  return {
    name: 'zapis-z-panelu',
    configResolved(c) {
      root = c.root;
    },
    configureServer(server) {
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
