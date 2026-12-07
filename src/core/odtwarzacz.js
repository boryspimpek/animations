// Odtwarzacz teledysku: dolny pasek (▶/pauza, 🔊, czas, oś czasu ze znacznikami ujęć) i przyciski 🎬 / ⚙ / ? w górnym
// pasku. Paski chowają się, gdy film gra i myszka stoi. Elementy są w index.html (#ui); stage – wynik mountAnimation.
// Od instancji animacji (setup) bierze opcjonalnie: audio (enabled), directing (panele reżysera), freeCam (wolna kamera),
// marks() → [{ t }].

const $ = (id) => document.getElementById(id);
const fmt = (t) => {
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};
const HIDE_AFTER = 2500; // ms bez ruchu myszki → paski znikają (gdy film gra)

export function createPlayer(stage) {
  const { meta, instance } = stage;
  const dur = meta.duration ?? 0;
  const body = document.body;
  const track = $('track');
  const fill = $('fill');
  const knob = $('knob');
  const tip = $('tip');
  const marksEl = $('marks');
  const playBtn = $('play');
  const muteBtn = $('mute');
  const timeEl = $('time');
  const lineEl = $('line');
  const rezBtn = $('btn-rez');
  const freeBtn = $('btn-free');
  const setBtn = $('btn-set');
  const helpBtn = $('btn-help');
  const bigPlay = $('bigplay');

  // linijki tekstu (meta.markers: { etykieta: czas }) – podpis w pasku i w podpowiedzi nad osią
  const lines = Object.entries(meta.markers ?? {})
    .map(([label, t]) => ({ label, t: +t }))
    .sort((a, b) => a.t - b.t);
  const lineAt = (t) => {
    let l = null;
    for (const m of lines) if (m.t <= t + 1e-3) l = m;
    return l?.label ?? '';
  };

  $('player').style.display = dur ? '' : 'none';
  rezBtn.style.display = 'directing' in instance ? '' : 'none';
  freeBtn.style.display = 'freeCam' in instance ? '' : 'none';
  muteBtn.style.display = instance.audio ? '' : 'none';
  let started = !stage.paused || stage.getTime() > 0;

  // ---------------------------------------------------------------- odtwarzanie
  const play = () => {
    stage.paused = false;
    started = true;
  };
  const toggle = () => (stage.paused ? play() : (stage.paused = true));
  const seekTo = (t) => {
    stage.seek(Math.min(dur, Math.max(0, t)));
    started = true;
  };
  playBtn.onclick = toggle;
  bigPlay.onclick = play;
  muteBtn.onclick = () => {
    instance.audio.enabled = !instance.audio.enabled;
  };

  // ---------------------------------------------------------------- oś czasu
  const tAt = (e) => {
    const r = track.getBoundingClientRect();
    return (Math.min(r.width, Math.max(0, e.clientX - r.left)) / r.width) * dur;
  };
  let dragging = false;
  track.onpointerdown = (e) => {
    dragging = true;
    track.setPointerCapture(e.pointerId);
    seekTo(tAt(e));
  };
  track.onpointermove = (e) => {
    const t = tAt(e);
    tip.style.left = `${(t / dur) * 100}%`;
    const l = lineAt(t);
    tip.textContent = l ? `${fmt(t)} · ${l}` : fmt(t);
    if (dragging) seekTo(t);
  };
  track.onpointerup = () => (dragging = false);

  // znaczniki ujęć kamery – odświeżane, gdy autor doda / przesunie ujęcie
  let marksKey = '';
  function refreshMarks() {
    const ts = (instance.marks?.() ?? []).map((m) => m.t).filter((t) => t > 0 && t < dur);
    const key = ts.join(',');
    if (key === marksKey) return;
    marksKey = key;
    marksEl.innerHTML = ts.map((t) => `<i style="left:${(t / dur) * 100}%"></i>`).join('');
  }

  // ---------------------------------------------------------------- 🎬 / ⚙ / ?
  const setOpen = (cls, v) => body.classList.toggle(cls, v);
  rezBtn.onclick = () => {
    instance.directing = !instance.directing;
  };
  const toggleFree = () => {
    if ('freeCam' in instance) instance.freeCam = !instance.freeCam;
  };
  freeBtn.onclick = toggleFree;
  setBtn.onclick = () => setOpen('show-settings', !body.classList.contains('show-settings'));
  helpBtn.onclick = () => setOpen('show-help', !body.classList.contains('show-help'));
  const onKey = (e) => {
    if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey && !e.target.closest('input, textarea, select')) return toggleFree();
    if (e.code !== 'Escape') return;
    setOpen('show-help', false);
    setOpen('show-settings', false);
  };
  window.addEventListener('keydown', onKey);

  // ---------------------------------------------------------------- chowanie pasków
  let lastMove = performance.now();
  let overBar = false;
  const onMove = (e) => {
    lastMove = performance.now();
    overBar = !!e.target.closest?.('.bar, #settings, #help, .rez-panel');
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerdown', onMove);

  // ---------------------------------------------------------------- co klatkę
  let raf = 0;
  let lastMarks = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const t = stage.getTime();
    if (!stage.paused || t > 0) started = true;
    const p = dur ? Math.min(1, t / dur) : 0;
    fill.style.width = `${p * 100}%`;
    knob.style.left = `${p * 100}%`;
    timeEl.textContent = `${fmt(t)} / ${fmt(dur)}`;
    const l = lineAt(t);
    if (lineEl.textContent !== l) lineEl.textContent = l;
    playBtn.textContent = stage.paused ? '▶' : '❚❚';
    if (instance.audio) muteBtn.textContent = instance.audio.enabled ? '🔊' : '🔇';
    const directing = !!instance.directing;
    rezBtn.classList.toggle('on', directing);
    freeBtn.classList.toggle('on', !!instance.freeCam);
    setBtn.classList.toggle('on', body.classList.contains('show-settings'));
    helpBtn.classList.toggle('on', body.classList.contains('show-help'));
    body.classList.toggle('at-start', !started && !window.__snapMode);
    if (now - lastMarks > 500) {
      lastMarks = now;
      refreshMarks();
    }
    // paski znikają tylko, gdy film gra, myszka stoi i nic nie jest otwarte
    const busy = stage.paused || overBar || dragging || directing || body.classList.contains('show-settings') || body.classList.contains('show-help');
    body.classList.toggle('bars-off', !busy && now - lastMove > HIDE_AFTER);
  }
  raf = requestAnimationFrame(tick);

  return {
    toggle,
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      body.classList.remove('bars-off', 'at-start');
      marksEl.innerHTML = '';
    },
  };
}
