// SHEET 09 · REPAINT THE CITY – Pure Absurdity in the comic style: ⚙ Settings → Colors – Comic, the buildings,
// lit windows and the hero get new colours one after another while the video plays.
// Colours are set like a pick in the colour dialog (the native dialog itself would not show in the film).
// Steps and targets: see frame-your-shot.js.
const DUR = 9;
const row = (name) => ({ css: '.lil-controller', name, inner: 'input' });

export default {
  dur: DUR,
  sheet: { no: '09', title: 'REPAINT THE CITY' },
  windows: [
    {
      editor: true,
      video: '11-pure-teledysk', // 45.5–58.5 s of the video is in the comic style
      from: 48,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 0.9],
      reveal: [0.3, 1.0],
      conceal: [DUR - 1.0, DUR - 0.35],
    },
  ],
  narration: [[21, 2.4], [22, 5.0]],
  highlight: ['repaint', 'city', 'seconds', 'color', 'live'],
  sfx: [['whoosh', 0.3, 0.7]],
  steps: [
    { t: 0.4, from: [700, 600] },
    { t: 0.6, moveTo: '#btn-set', dur: 1.0 },
    { t: 1.7, click: true },
    { t: 1.9, moveTo: { css: '.lil-title', text: 'Colors – Comic' }, dur: 0.6 },
    { t: 2.6, click: true },
    { t: 2.9, moveTo: row('buildings'), dur: 0.5 },
    { t: 3.5, tap: true },
    { t: 3.6, input: row('buildings'), value: '#ff8a5c' },
    { t: 4.1, moveTo: row('lit windows'), dur: 0.4 },
    { t: 4.6, tap: true },
    { t: 4.65, input: row('lit windows'), value: '#62f0ff' },
    { t: 5.1, moveTo: row('hero'), dur: 0.4 },
    { t: 5.6, tap: true },
    { t: 5.65, input: row('hero'), value: '#ffd23f' },
    { t: 6.2, moveTo: row('buildings'), dur: 0.4 },
    { t: 6.7, tap: true },
    { t: 6.75, input: row('buildings'), value: '#8f6bff' },
    { t: 8.2, hide: true },
  ],
  callouts: [
    { from: 1.0, to: 2.5, target: '#btn-set', text: 'SETTINGS', side: 'left-below' },
    { from: 2.7, to: 4.2, target: { css: '.lil-title', text: 'Colors – Comic' }, text: 'COLORS', side: 'left-below' },
  ],
};
