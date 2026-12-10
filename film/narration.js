// The narrator of the film: ElevenLabs voice + word timings (piosenki/movie/timings.js, from the lyrics editor).
// A scene places pieces of the narration on its own time line:
//   narration: [[line, at], [line, at, firstWord, lastWord], …]
// – line = index in timings.lines, at = sheet time [s] when the first word starts, optional word range to split
// a sentence where the picture needs a pause. Captions and the audio track are both computed from this,
// so the words on screen always sit on the voice. Works in the browser and in node.

export const NARRATION = { timings: 'piosenki/movie/timings.js', audio: 'piosenki/movie/the_movie.mp3' };
// quiet music under the whole film (only in the assembled film and the preview): from 0, cut to the film's length,
// faded out over the last MUSIC.fade seconds; gain 1 = as the file is
export const MUSIC = { file: 'piosenki/movie/music_long.mp3', gain: 1, fade: 3 };

/** timings.js is a script (window.TIMINGS = {…};) – take the JSON out of it */
export function parseTimings(text) {
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

/** all words in reading order, with their line index */
function allWords(T) {
  return T.lines.flatMap((l, li) => l.words.map((w, wi) => ({ w: w.word, s: w.start, e: w.end, li, wi })));
}

/**
 * pieces of the narration in a scene: { words: [{ w, t, e }], src: [from, to], at } – src is the cut in the
 * voice file (in the silence around the words), at = sheet time where that cut starts playing
 */
export function scenePieces(S, T) {
  const all = allWords(T);
  return (S.narration ?? []).map(([li, at, a = 0, b = Infinity]) => {
    const ws = all.filter((w) => w.li === li && w.wi >= a && w.wi <= b);
    const first = all.indexOf(ws[0]);
    const last = all.indexOf(ws.at(-1));
    const prevEnd = all[first - 1]?.e ?? 0;
    const nextStart = all[last + 1]?.s ?? ws.at(-1).e + 1;
    const pre = Math.min(0.12, (ws[0].s - prevEnd) / 2);
    const post = Math.min(0.35, (nextStart - ws.at(-1).e) / 2);
    const shift = at - ws[0].s;
    return {
      at: at - pre,
      src: [ws[0].s - pre, ws.at(-1).e + post],
      words: ws.map((w) => ({ w: w.w, t: w.s + shift, e: w.e + shift })),
    };
  });
}

/** words for the captions: [word, t, e] with '*' for highlighted words (S.highlight, compared without punctuation) */
export function sceneWords(S, T) {
  const hl = new Set((S.highlight ?? []).map((w) => w.toLowerCase()));
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'-]/g, '');
  return scenePieces(S, T).flatMap((p) => p.words.map((w, i) => {
    const last = i === p.words.length - 1;
    // every piece ends its caption phrase ('/'); the overlay also breaks after sentence marks and long comma phrases
    return [`${hl.has(bare(w.w)) ? '*' : ''}${w.w}${last ? '/' : ''}`, w.t, w.e];
  }));
}

/**
 * sound effects of a scene (film/sfx/<name>.wav, made by film/sfx.py): [{ name, at, gain }] –
 * the scene's own list (S.sfx: [[name, t, gain?], …] or a function of the capture log returning one) plus a click for every click and key press in the editor log
 */
export const SFX_DIR = 'film/sfx';
export function sceneSfx(S, log) {
  const list = typeof S.sfx === 'function' ? S.sfx(log) : S.sfx ?? [];
  const own = list.map(([name, at, gain = 1]) => ({ name, at, gain }));
  const editor = [
    ...(log?.clicks ?? []).map((c) => ({ name: 'click', at: c.T, gain: 0.5 })),
    ...(log?.keys ?? []).map((k) => ({ name: 'click', at: k.T, gain: 0.8 })),
  ];
  return [...own, ...editor];
}
