// SHEET 08 · BLUEPRINT ↔ COMIC – Pure Absurdity in the blueprint style; the timeline is opened, the transition
// effect set to "page turn", T on "flips" turns the page into the comic, a second T turns it back.
// Steps and targets: see frame-your-shot.js.
const DUR = 13;
const FLIP = 6.6; // T – on "flips"
const BACK = 10.6; // T – back to the blueprint

export default {
  dur: DUR,
  sheet: { no: '08', title: 'BLUEPRINT ↔ COMIC' },
  windows: [
    {
      editor: true,
      video: '11-pure-teledysk', // 34.6–45.4 s of the video is in the blueprint style
      from: 37.2,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 0.9],
      reveal: [0.3, 1.0],
      conceal: [DUR - 1.1, DUR - 0.4],
    },
  ],
  narration: [[18, 0.5], [19, 4.6], [20, 9.9]],
  highlight: ['style', 'key', 'flips', 'blueprint', 'comic', 'book', 'paper'],
  sfx: [['whoosh', 0.3, 0.7], ['paper', FLIP + 0.05, 0.8], ['paper', BACK + 0.05, 0.6]],
  steps: [
    { t: 0.5, from: [1300, 750] },
    { t: 0.7, moveTo: '#btn-rez', dur: 1.2 },
    { t: 2.0, click: true },
    { t: 2.4, moveTo: { css: '.os-extra label', text: 'effect', inner: 'select' }, dur: 0.8 },
    { t: 3.3, click: true },
    { t: 3.45, select: '.os-extra select', value: 'page' },
    { t: 3.9, moveTo: [900, 300], dur: 0.8 },
    { t: FLIP, key: 'KeyT', label: 'T', caption: 'PAGE TURN' },
    { t: BACK, key: 'KeyT', label: 'T', caption: 'AND BACK' },
    { t: 12.2, hide: true },
  ],
  callouts: [
    { from: 3.3, to: 5.2, target: { css: '.os-extra label', text: 'effect', inner: 'select' }, text: 'TRANSITION: PAGE TURN', side: 'above' },
    { from: FLIP + 0.8, to: 9.8, target: { css: '.os-lane.os-stan', text: 'style' }, text: 'STYLE TRACK', side: 'left-above' },
  ],
};
