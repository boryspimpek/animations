import { defineConfig } from 'vite';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Zapis z panelu w przeglądarce do plików projektu:
//   POST /__kamera – ujęcia reżysera kamery (src/teledyski/pure-absurdity/rezyser.js)
//   POST /__kolory – kolory z panelu „Kolory” (src/teledyski/pure-absurdity/kolory.js)
//   POST /__fixthat-kamera – ujęcia reżysera w teledysku Fix That (src/animations/21-fixthat-teledysk.js)
//   POST /__fixthat-dety – znaczniki mocy dęciaków w Fix That (src/teledyski/fix-that/dety-panel.js)
//   POST /__fixthat-choreo – choreografia diwy w Fix That (src/teledyski/fix-that/choreografia-panel.js)
//   POST /__style – przejścia stylu w teledysku (src/teledyski/pure-absurdity/przejscia.js)
// Zmiana tych plików nie przeładowuje strony (inaczej każdy zapis resetowałby podgląd).
const SAVES = {
  '/__kamera': { file: 'src/teledyski/pure-absurdity/dane/kamera.json', check: (d) => Array.isArray(d?.shots) || 'brak "shots"' },
  '/__fixthat-kamera': { file: 'src/teledyski/fix-that/dane/kamera.json', check: (d) => Array.isArray(d?.shots) || 'brak "shots"' },
  '/__fixthat-dety': { file: 'src/teledyski/fix-that/dane/dety-moc.json', check: (d) => Array.isArray(d?.znaczniki) || 'brak "znaczniki"' },
  '/__fixthat-choreo': { file: 'src/teledyski/fix-that/dane/choreografia.json', check: (d) => Array.isArray(d?.znaczniki) || 'brak "znaczniki"' },
  '/__style': { file: 'src/teledyski/pure-absurdity/dane/style.json', check: (d) => Array.isArray(d?.switches) || 'brak "switches"' },
  '/__kolory': { file: 'src/teledyski/pure-absurdity/dane/kolory.json', check: (d) => (d && typeof d === 'object' && !Array.isArray(d)) || 'zły format' },
};

function panelSaves() {
  let root = process.cwd();
  return {
    name: 'zapis-z-panelu',
    configResolved(c) {
      root = c.root;
    },
    configureServer(server) {
      for (const [url, { file, check }] of Object.entries(SAVES)) {
        server.middlewares.use(url, (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            return res.end();
          }
          let body = '';
          req.on('data', (c) => (body += c));
          req.on('end', async () => {
            try {
              const ok = check(JSON.parse(body));
              if (ok !== true) throw new Error(ok);
              await writeFile(path.join(root, file), body, 'utf8');
              res.end('ok');
            } catch (e) {
              res.statusCode = 400;
              res.end(String(e.message));
            }
          });
        });
      }
    },
    hotUpdate({ file }) {
      const f = file.replaceAll('\\', '/');
      if (Object.values(SAVES).some((s) => f.endsWith(s.file))) return [];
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
