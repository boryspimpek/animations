// SHEET 06 · FRAME YOUR SHOT – pause, move the camera with the mouse, K, a second keyframe, play → one smooth move.
// Times in seconds from the start of this scene (T). The music video's own time runs from window.from until paused.
//
// narration – pieces of the narrator (film/narration.js): [line, at, firstWord?, lastWord?]; highlight – words in yellow.
//   '/' after a word = the caption breaks into a new phrase there (besides . … ! ? :).
// steps – what the cursor and keyboard do in the real editor (film/film.mjs performs them in the browser):
//   { t, from: [x, y] }                        – cursor appears here
//   { t, moveTo: selector | [x, y], dur }      – cursor travels to the target (element centre), arrives at t + dur
//   { t, moveToTime: 23.4, dur }               – cursor travels over the player bar to that moment of the video
//   { t, click: true }                         – click where the cursor is
//   { t, tap: true }                           – a click shown on the film only (nothing is clicked in the page)
//   { t, select: 'css', value }                – pick a value in a <select> (its native list would not show)
//   { t, input: target, value }                – set an input (e.g. a colour in ⚙), as if chosen in its dialog
//   targets: a CSS selector, { css, text, inner? } (last match containing text) or { css, name } (⚙ row by its name)
//   { t, drag: [dx, dy], dur, button? }        – drag (left = orbit the camera, 'right' = pan)
//   { t, wheel: dy, dur }                      – mouse wheel (zoom)
//   { t, key: 'KeyK', label: 'K', caption }    – key press + key cap on the film
//   { t, hide: true }                          – cursor leaves the picture
// callouts – arrows with a label pointing at editor elements: { from, to, target, text, side }
// ends ~5 s after play: the move and the last line (the closing PAUSE · FRAME · K · PLAY card was dropped 11.12)
const DUR = 21;

export default {
  dur: DUR,
  sheet: { no: '06', title: 'FRAME YOUR SHOT' },
  windows: [
    {
      editor: true,
      video: '11-pure-teledysk',
      from: 20.6,
      size: [1440, 810],
      at: [240, 60],
      label: 'THE EDITOR · LIVE',
      dims: true,
      frameIn: [0.05, 1.0],
      reveal: [0.45, 1.25],
      conceal: [DUR - 1.3, DUR - 0.6],
      // data only inside the recording browser: without two of the author's keyframes here, so the move goes through the new ones
      data: {
        'pure-absurdity/dane/os.json': (os) => ({ ...os, kamera: os.kamera.filter((s) => s.t !== 26.043 && s.t !== 29.746) }),
      },
    },
  ],
  narration: [[12, 0.15], [13, 3.95], [14, 9.2], [15, 12.6], [16, 16.6]],
  highlight: ['direct', 'timeline', 'pause', 'shot', 'k', 'skip', 'another', 'smoothly', 'two', 'frames'],
  sfx: [['whoosh', 0.4, 0.7]],
  steps: [
    { t: 0.8, from: [1500, 900] },
    { t: 1.5, moveTo: '#btn-rez', dur: 1.7 },
    { t: 3.4, click: true },
    { t: 3.8, moveTo: '#play', dur: 0.75 },
    { t: 4.6, click: true },
    { t: 4.9, moveTo: [820, 330], dur: 0.6 },
    { t: 5.55, drag: [-75, -22], dur: 1.5 },
    { t: 7.2, wheel: -700, dur: 0.6 },
    { t: 8.25, key: 'KeyK', label: 'K', caption: 'SAVE FRAME' },
    { t: 9.7, key: 'ArrowRight', label: '→', caption: '+2 S' },
    { t: 10.05, key: 'ArrowRight', label: '→', caption: '+4 S' },
    { t: 10.4, moveTo: [640, 330], dur: 0.5 },
    { t: 10.95, drag: [70, 26], dur: 1.4 },
    { t: 12.5, wheel: 300, dur: 0.5 },
    { t: 13.3, key: 'KeyK', label: 'K', caption: 'SAVE FRAME' },
    { t: 13.9, moveToTime: 23.4, dur: 0.7 },
    { t: 14.65, click: true },
    { t: 14.95, moveTo: '#play', dur: 0.5 },
    { t: 15.5, click: true },
    { t: 16.2, moveTo: [1340, 140], dur: 1.2 },
    { t: DUR - 1.4, hide: true },
  ],
  callouts: [
    { from: 2.2, to: 4.0, target: '#btn-rez', text: 'DIRECTOR MODE', side: 'left-below' },
    { from: 3.7, to: 5.6, target: '.os-lane.os-kamera', text: 'CAMERA TRACK', side: 'left-above' },
    { from: 8.35, to: 9.6, target: '.os-lane.os-kamera .os-kadr.sel', text: 'FRAME 1', side: 'above' },
    { from: 13.4, to: 14.6, target: '.os-lane.os-kamera .os-kadr.sel', text: 'FRAME 2', side: 'above' },
    { from: 15.8, to: DUR - 1.5, target: '.os-lane.os-kamera', text: 'ONE SMOOTH MOVE', side: 'left-above' },
  ],
};
