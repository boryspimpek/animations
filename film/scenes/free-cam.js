// SHEET 07 · FREE CAM – in Fix That the free camera is switched on and the mouse flies round the stage (backstage,
// low under the stage), then a cut to Pure Absurdity where the camera flies off down the street.
// Steps and targets: see frame-your-shot.js.
const DUR = 14;
const CUT = 9.8; // editor → the street

// the street: one long move only in this recording (two keyframes) – from the hero out along the street
const flight = (os) => ({
  ...os,
  kamera: [
    { t: 33, pos: [16, 1.5, 5.5], look: [36, 1.6, -1], fov: 40, move: 'stop' },
    { t: 37.6, pos: [58, 5, 6.5], look: [96, 2.4, -1], fov: 40, move: 'stop' },
  ],
});

export default {
  dur: DUR,
  sheet: { no: '07', title: 'FREE CAM' },
  windows: [
    {
      editor: true,
      video: '21-fixthat-teledysk',
      from: 41.2,
      T1: CUT,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 0.9],
      reveal: [0.3, 1.0],
      conceal: null,
    },
    {
      video: '11-pure-teledysk',
      from: 33,
      T0: CUT,
      size: [1440, 810],
      at: [240, 60],
      label: 'FREE CAM · DOWN THE STREET',
      dims: true,
      frameIn: [CUT - 0.01, CUT],
      reveal: [CUT - 0.001, CUT],
      conceal: [DUR - 1.1, DUR - 0.4],
      data: { 'pure-absurdity/dane/os.json': flight },
    },
  ],
  narration: [[14, 1.0, 0, 13], [14, 6.0, 14, 14], [14, 8.0, 15, 17], [14, 10.3, 18]],
  highlight: ['free', 'cam', 'backstage', 'under', 'stage', 'street'],
  sfx: [['whoosh', 0.3, 0.7], ['whoosh', CUT - 0.2, 0.8]],
  steps: [
    { t: 0.6, from: [1400, 700] },
    { t: 0.8, moveTo: '#btn-free', dur: 1.3 },
    { t: 2.3, click: true },
    { t: 2.6, moveTo: [720, 380], dur: 0.6 },
    { t: 3.3, drag: [-330, 0], dur: 2.2 }, // orbit round the stage
    { t: 5.7, drag: [-220, 30], dur: 1.6 }, // on round to the back
    { t: 6.2, wheel: -500, dur: 0.8 },
    { t: 7.6, drag: [0, -180], dur: 1.6 }, // down, under the stage
    { t: 9.6, hide: true },
  ],
  callouts: [
    { from: 2.4, to: 4.4, target: '#btn-free', text: 'FREE CAM', side: 'left-below' },
  ],
};
