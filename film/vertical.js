// The vertical version (9:16, Instagram Reels / Shorts): which sheets, and which part of each 1920 × 1080 sheet
// goes into the frame (crop: [x, y, w, h] of the sheet, scaled to the full 1080 px width).
//   node film/vertical.mjs   → film/out/film-vertical.mp4
// The sheet pictures come without captions and title block (npm run film -- <sheet> --bare); the vertical frame
// (film/vertical.html) draws the narrator's captions big above the picture and the title block below it.
const WIDE = [0, 20, 1920, 860]; // sheets drawn across the whole paper (the captions' strip at the bottom left out)
const EDITOR = [190, 15, 1540, 866]; // the editor window with its dimension lines, 16 : 9

export const VERTICAL = [
  { id: 'cold-open', crop: WIDE },
  { id: 'driven-by-audio', crop: WIDE },
  { id: 'frame-your-shot', crop: EDITOR },
  { id: 'blueprint-comic', crop: EDITOR },
  { id: 'choreography', crop: EDITOR },
  { id: 'outro', crop: WIDE },
];

export const VFRAME = { w: 1080, h: 1920, top: 660, paper: '#163d74' };
/** height of a sheet's picture in the vertical frame */
export const picHeight = ([, , w, h]) => Math.round((VFRAME.w * h) / w / 2) * 2;
