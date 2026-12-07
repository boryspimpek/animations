import './style.css';
import { mountAnimation } from './core/stage.js';
import { screenshot, toggleRecording, isRecording } from './core/capture.js';

// Każdy plik w src/animations/ to jedna animacja – pojawia się automatycznie na liście.
const modules = import.meta.glob('./animations/*.js', { eager: true });

const animations = Object.entries(modules)
  .map(([path, mod]) => {
    const id = path.split('/').pop().replace(/\.js$/, '');
    return { id, mod, title: mod.meta?.title ?? id, order: mod.meta?.order ?? 999 };
  })
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

const container = document.getElementById('stage');
const list = document.getElementById('list');

list.innerHTML = animations
  .map((a) => `<li><a href="#${a.id}" data-id="${a.id}">${a.title}</a></li>`)
  .join('');

let current = null;
let currentId = null;

function load() {
  const id = location.hash.slice(1).split('?')[0] || animations[0]?.id; // '#id?klucz=wartość' – parametry dla animacji
  const anim = animations.find((a) => a.id === id) ?? animations[0];
  if (!anim) return;
  if (isRecording()) toggleRecording(current.renderer.domElement, currentId);
  current?.dispose();
  current = mountAnimation(container, anim.mod);
  currentId = anim.id;
  window.__stage = current; // używane przez scripts/snap.mjs
  window.__meta = anim.mod.meta ?? {}; // np. meta.audio dla scripts/render.mjs
  document.title = `${anim.title} · three.js`;
  list.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.id === anim.id));
}

window.addEventListener('hashchange', load);
load();

window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const canvas = current?.renderer.domElement;
  if (!canvas) return;
  switch (e.code) {
    case 'Space': e.preventDefault(); current.togglePause(); break;
    case 'KeyS': screenshot(canvas, currentId); break;
    case 'KeyR': toggleRecording(canvas, currentId); break;
    case 'KeyH': document.body.classList.toggle('hide-ui'); break;
    case 'ArrowLeft': current.seek(current.getTime() - (e.shiftKey ? 0.1 : 2)); break;
    case 'ArrowRight': current.seek(current.getTime() + (e.shiftKey ? 0.1 : 2)); break;
    case 'Home': current.seek(0); break;
  }
});
