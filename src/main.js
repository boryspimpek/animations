import './style.css';
import { mountAnimation } from './core/stage.js';
import { screenshot, toggleRecording, isRecording } from './core/capture.js';
import { createPlayer } from './core/odtwarzacz.js';
import { AUTOR } from './core/tryb.js';

// Każdy plik w src/animations/ to jeden teledysk – pojawia się automatycznie na stronie startowej i w przełączniku.
const modules = import.meta.glob('./animations/*.js', { eager: true });
const BASE = import.meta.env.BASE_URL;

const animations = Object.entries(modules)
  .map(([path, mod]) => {
    const id = path.split('/').pop().replace(/\.js$/, '');
    return { id, mod, title: mod.meta?.title ?? id, order: mod.meta?.order ?? 999 };
  })
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

const $ = (id) => document.getElementById(id);
const container = $('stage');

// ------------------------------------------------------------ strona startowa: miniatury
$('cards').innerHTML = animations
  .map(
    (a) => `<a class="card" href="#${a.id}">
      <div class="thumb"><img src="${BASE}assets/miniatury/${a.id}.jpg" alt="" loading="lazy" onerror="this.remove()"></div>
      <div class="info"><h2>${a.title.replace(/ · music video$/, '')}</h2><div class="opis">${a.mod.meta?.opis ?? ''}</div></div>
    </a>`,
  )
  .join('');

// ------------------------------------------------------------ przełącznik teledysków (górny pasek)
const sw = $('switch');
sw.innerHTML = animations.map((a) => `<option value="${a.id}">${a.title}</option>`).join('');
sw.onchange = () => {
  location.hash = sw.value;
  sw.blur();
};

let current = null;
let currentId = null;
let player = null;

function unmount() {
  if (isRecording()) toggleRecording(current.renderer.domElement, currentId);
  player?.dispose();
  current?.dispose();
  player = current = currentId = null;
  window.__stage = null;
}

function load() {
  const id = location.hash.slice(1).split('?')[0]; // '#id?klucz=wartość' – parametry dla animacji
  const anim = animations.find((a) => a.id === id);
  if (!anim) {
    unmount();
    document.body.classList.add('home');
    document.title = 'Music videos';
    return;
  }
  unmount();
  document.body.classList.remove('home', 'show-settings', 'show-help');
  document.body.classList.toggle('song-pure', anim.id.includes('pure'));
  document.body.classList.toggle('song-fix', anim.id.includes('fixthat'));
  document.body.classList.toggle('song-roast', anim.id.includes('roast'));
  current = mountAnimation(container, anim.mod, { guiContainer: $('settings'), rebuild });
  currentId = anim.id;
  addCaptureFolder(current.gui);
  current.gui.foldersRecursive().forEach((f) => f.close()); // ⚙: wszystkie grupy domyślnie zwinięte
  player = createPlayer(current);
  sw.value = anim.id;
  window.__stage = current; // używane przez scripts/snap.mjs i render.mjs
  window.__meta = anim.mod.meta ?? {}; // np. meta.audio dla scripts/render.mjs
  document.title = `${anim.title}`;
}

/** ścieżka folderu lil-gui po tytułach (np. „Kolory/diwa”) */
const guiPath = (f) => {
  const p = [];
  for (let x = f; x?.parent; x = x.parent) p.unshift(x._title);
  return p.join('/');
};

/**
 * Przebudowa teledysku w tej samej chwili (np. po przesunięciu momentu na osi czasu – src/core/os.js): ten sam czas,
 * pauza, oś czasu, wolna kamera i dźwięk; oś czasu sama pamięta swój stan i historię cofania.
 */
function rebuild() {
  if (!current) return;
  const i = current.instance;
  const keep = { t: current.getTime(), paused: current.paused, directing: i.directing, freeCam: i.freeCam, audio: i.audio?.enabled };
  // ⚙: otwarte foldery i przewinięcie panelu zostają (np. zmiana koloru, który przebudowuje teledysk)
  const open = new Set(current.gui.foldersRecursive().filter((f) => !f._closed).map(guiPath));
  const scroll = $('settings').scrollTop;
  const shown = document.body.classList.contains('show-settings');
  load();
  document.body.classList.toggle('show-settings', shown);
  if (!current) return;
  current.gui.foldersRecursive().forEach((f) => open.has(guiPath(f)) && f.open());
  $('settings').scrollTop = scroll;
  const n = current.instance;
  if ('directing' in n) n.directing = !!keep.directing;
  if ('freeCam' in n) n.freeCam = !!keep.freeCam;
  if (n.audio && keep.audio != null) n.audio.enabled = keep.audio;
  current.seek(keep.t);
  current.paused = keep.paused;
}

/** ⚙ → „Zrzut i nagranie” (to samo co S i R) */
function addCaptureFolder(gui) {
  const canvas = () => current.renderer.domElement;
  const f = gui.addFolder('Screenshot and recording').close();
  const rec = f.add({ r: () => toggleRecording(canvas(), currentId) }, 'r').name('⏺ record WebM – start/stop (R)');
  f.add({ s: () => screenshot(canvas(), currentId) }, 's').name('📷 PNG screenshot (S)');
  rec.domElement.title = 'records the frame to a WebM file (no sound)';
  // tylko na stronie (widz): nic się nie zapisuje, więc wczytanie strony od nowa = wersja autora (ujęcia, kolory, ustawienia)
  if (!AUTOR) gui.add({ o: () => confirm('Go back to the original version? Your changes to shots, colors and settings will be lost.') && location.reload() }, 'o')
    .name('↺ back to original');
}

// ⚙: po kliknięciu pola wyboru fokus wraca do strony – inaczej skróty (T, M, 1/2/3, spacja) trafiałyby w pole
$('settings').addEventListener('change', (e) => e.target.type === 'checkbox' && e.target.blur());

window.addEventListener('hashchange', load);
load();

window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const canvas = current?.renderer.domElement;
  if (!canvas) return;
  switch (e.code) {
    case 'Space': e.preventDefault(); player.toggle(); break;
    case 'KeyS': screenshot(canvas, currentId); break;
    case 'KeyR': toggleRecording(canvas, currentId); break;
    case 'KeyH': document.body.classList.toggle('hide-ui'); break;
    case 'ArrowLeft': current.seek(current.getTime() - (e.shiftKey ? 0.1 : 2)); break;
    case 'ArrowRight': current.seek(current.getTime() + (e.shiftKey ? 0.1 : 2)); break;
    case 'Home': current.seek(0); break;
  }
});
