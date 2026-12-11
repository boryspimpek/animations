// SHEET 11 · LOUDER – Fix That with the timeline open: key 3 sends the brass to "very loud"; then a cut to Roast
// where the crowd roars (a clip – the same 1/2/3 keys set the crowd, shown with a key cap drawn on the sheet).
// Only in this recording: no brass markers from 12 to 20 s (so the band is quiet until the key), camera on the horns.
// Steps and targets: see frame-your-shot.js.
import { YELLOW, clamp, lin, easeOut } from '../draw.js';

const DUR = 9;
const CUT = 4.4; // editor → Roast
const ROAR = 5.25; // the crowd roars in the clip (marker at 28.43 s of Roast)

const horns = (os) => ({
  ...os,
  kamera: [{ t: 0, pos: [0.15, 1.5, 1.9], look: [1.45, 1.15, -1.5], fov: 32, move: 'stop' }],
  stan: { ...os.stan, dety: { ...os.stan.dety, znaczniki: os.stan.dety.znaczniki.filter((m) => m.t < 12 || m.t > 20) } },
});

export default {
  dur: DUR,
  sheet: { no: '11', title: 'LOUDER' },
  windows: [
    {
      editor: true,
      video: '21-fixthat-teledysk',
      from: 12.3,
      T1: CUT,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 0.9],
      reveal: [0.3, 1.0],
      conceal: null,
      data: { 'fix-that/dane/os.json': horns },
    },
    {
      video: '31-roast-teledysk',
      from: 27.6,
      T0: CUT,
      size: [1440, 810],
      at: [240, 60],
      label: 'ROAST · THE CROWD',
      dims: true,
      frameIn: [CUT - 0.01, CUT],
      reveal: [CUT - 0.001, CUT],
      conceal: [DUR - 1.0, DUR - 0.35],
    },
  ],
  narration: [[25, 1.6, 0, 3], [25, 4.9, 4]],
  highlight: ['brass', 'crowd', 'wild'],
  sfx: [['whoosh', 0.3, 0.7], ['whoosh', CUT - 0.2, 0.8], ['click', ROAR - 0.15, 0.8]],
  steps: [
    { t: 0.3, from: [1200, 650] },
    { t: 0.4, moveTo: '#btn-rez', dur: 0.9 },
    { t: 1.4, click: true },
    { t: 1.6, moveTo: [1000, 300], dur: 0.5 },
    { t: 2.2, key: 'Digit3', label: '3', caption: 'VERY LOUD' },
    { t: 4.2, hide: true },
  ],
  callouts: [
    { from: 2.4, to: 4.0, target: { css: '.os-lane.os-stan', text: 'brass' }, text: 'BRASS TRACK', side: 'left-above' },
  ],
  // the Roast part is a clip, so its key cap is drawn here (same look as the editor's key caps)
  draw(T) {
    const t0 = ROAR - 0.15;
    if (T < t0 || T > t0 + 1.4) return {};
    const u = lin(T, t0, t0 + 0.16);
    const sc = u < 1 ? 1.7 - 0.78 * easeOut(u) : 0.92 + 0.08 * easeOut(lin(T, t0 + 0.16, t0 + 0.3));
    const op = clamp(u * 3) * (1 - lin(T, t0 + 1.1, t0 + 1.4));
    return {
      html: `<div class="key" style="left:1400px;top:180px;opacity:${op};transform:rotate(-5deg) scale(${sc})">3</div>
        <div class="key-caption" style="left:1504px;top:206px;opacity:${op};color:${YELLOW}">ROAR</div>`,
    };
  },
};
