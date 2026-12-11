// SHEET 07 · FREE CAM – in Roast the free camera is switched on and the mouse flies round the stage (behind the
// robot – the room as the comic sees it, then low by the stage), then a cut to Pure Absurdity where the camera flies
// off down the street. (Until 11.12 this was Fix That – a CENSORED card and black shots behind the curtains.)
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

// the club: one wide shot only in this recording, so the free cam starts from the whole stage
const wide = (os) => ({ ...os, kamera: [{ t: 0, pos: [0, 4.6, 13], look: [0, 2.9, 0], fov: 40, move: 'stop' }] });

export default {
  dur: DUR,
  sheet: { no: '07', title: 'FREE CAM' },
  windows: [
    {
      editor: true,
      video: '31-roast-teledysk',
      from: 19.0, // the IKEA joke and the pizza one, laughs at 21.8 and 26.7 s (16.6 s has an uncensored swear word)
      data: { 'roast/dane/os.json': wide },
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
  narration: [[17, 1.0, 0, 13], [17, 6.0, 14, 14], [17, 8.0, 15, 17], [17, 10.3, 18]],
  highlight: ['free', 'cam', 'backstage', 'under', 'stage', 'street'],
  sfx: [['whoosh', 0.3, 0.7], ['whoosh', CUT - 0.2, 0.8]],
  steps: [
    { t: 0.6, from: [1400, 700] },
    { t: 0.8, moveTo: '#btn-free', dur: 1.3 },
    { t: 2.3, click: true },
    { t: 2.6, moveTo: [520, 420], dur: 0.6 },
    { t: 3.2, wheel: -350, dur: 0.7 }, // closer first, so the orbit stays inside the room
    { t: 4.0, drag: [600, 0], dur: 2.7 }, // round the robot to the back of the stage: the room as the comic sees it
    { t: 6.9, drag: [-600, -15], dur: 2.1 }, // back to the front, a little lower: up at the stage
    { t: 9.6, hide: true },
  ],
  callouts: [
    { from: 2.4, to: 4.4, target: '#btn-free', text: 'FREE CAM', side: 'left-below' },
  ],
};
