// Publikacja strony na GitHub Pages („Deploy from a branch”): buduje dist/ i wypycha go jako gałąź gh-pages.
//
//   npm run publikuj
//
// GitHub Pages (Settings → Pages → Source: Deploy from a branch, gałąź gh-pages, folder / (root)) wystawia te pliki
// pod https://boryspimpek.github.io/animations/. Gałąź gh-pages zawiera TYLKO zbudowaną stronę i jest nadpisywana
// przy każdej publikacji (jeden commit). Kod źródłowy zostaje na main – zrób najpierw commit i push zmian.
import { execSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const out = (cmd) => execSync(cmd).toString().trim();

const remote = out('git remote get-url origin');
const email = out('git config user.email');
const name = out('git config user.name');
const rev = out('git rev-parse --short HEAD');
const dirty = out('git status --porcelain');
if (dirty) console.log('UWAGA: są niezacommitowane zmiany – trafią na stronę, ale nie do historii main.\n');

run('npm run build');
const dist = path.resolve('dist');
rmSync(path.join(dist, '.git'), { recursive: true, force: true }); // vite zostawia .git w dist/ – zaczynamy od zera
writeFileSync(path.join(dist, '.nojekyll'), ''); // bez Jekylla – pliki idą na stronę bez zmian

// świeże repo w dist/ z jednym commitem → wymuszony push na gh-pages
const git = (cmd) => run(`git ${cmd}`, { cwd: dist });
git('init -q -b gh-pages');
git(`config user.email "${email}"`);
git(`config user.name "${name}"`);
git('add -A');
git(`commit -q -m "Strona z ${rev}"`);
git(`push -f "${remote}" gh-pages`);
// repo w dist/ było tylko na czas wypchnięcia – bez niego VS Code nie pokazuje dist/ jako drugiego repozytorium
// (z „Publish Branch”, którego nie wolno klikać)
rmSync(path.join(dist, '.git'), { recursive: true, force: true });
console.log('\nWypchnięte na gh-pages. Strona: https://boryspimpek.github.io/animations/ (aktualizacja ~1 min).');
