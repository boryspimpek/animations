// SHEET 10 · CHOREOGRAPHY – Fix That with the timeline open: a move is picked in "move (M)" and M puts it at the
// current moment – charleston, shimmy, can-can, pirouette, each on its word.
// Only in this recording: the author's moves after 44 s are taken out (so the new ones last) and the camera
// holds one shot of the diva.
// Steps and targets: see frame-your-shot.js.
const DUR = 13;
const MOVES = [
  ['charleston', 3.2, 'CHARLESTON'],
  ['shimmy', 5.0, 'SHIMMY'],
  ['kankan', 7.2, 'CAN-CAN'],
  ['piruet', 9.4, 'PIROUETTE'],
];
const SELECT = { css: '.os-choices label', text: 'move', inner: 'select' };

const stage = (os) => ({
  ...os,
  kamera: [{ t: 0, pos: [0, 1.45, 3.3], look: [0, 0.75, -1.0], fov: 36, move: 'stop' }],
  stan: { ...os.stan, diwa: { ...os.stan.diwa, znaczniki: os.stan.diwa.znaczniki.filter((m) => m.t < 44 || m.t > 60) } },
});

export default {
  dur: DUR,
  sheet: { no: '10', title: 'CHOREOGRAPHY' },
  windows: [
    {
      editor: true,
      video: '21-fixthat-teledysk', // the club; the typewriter scene starts at 56.5 s
      from: 44.2,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 0.9],
      reveal: [0.3, 1.0],
      conceal: [DUR - 1.1, DUR - 0.4],
      data: { 'fix-that/dane/os.json': stage },
    },
  ],
  narration: [[16, 1.0, 7, 12], [16, 5.0, 13, 13], [16, 7.2, 14, 14], [16, 9.4, 15]],
  highlight: ['dance', 'moves', 'charleston', 'shimmy', 'can-can', 'pirouette'],
  sfx: [['whoosh', 0.3, 0.7]],
  steps: [
    { t: 0.4, from: [1300, 700] },
    { t: 0.6, moveTo: '#btn-rez', dur: 1.0 },
    { t: 1.7, click: true },
    { t: 2.0, moveTo: SELECT, dur: 0.7 },
    ...MOVES.flatMap(([value, t, label], i) => [
      ...(i ? [{ t: t - 0.5, moveTo: SELECT, dur: 0.25 }] : []),
      { t: t - 0.35, click: true },
      { t: t - 0.25, select: '.os-choices select', value },
      { t, key: 'KeyM', label: 'M', caption: label },
    ]),
    { t: 10.0, moveTo: [1100, 250], dur: 1.0 },
    { t: 12.2, hide: true },
  ],
  callouts: [
    { from: 2.3, to: 3.1, target: SELECT, text: 'MOVE', side: 'above' },
    { from: 3.4, to: 4.6, target: { css: '.os-lane.os-stan', text: 'diva' }, text: 'DIVA TRACK', side: 'left-above' },
  ],
};
