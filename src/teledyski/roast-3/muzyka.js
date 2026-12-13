// "Roast 3" (Talk in Progress) audio: public/assets/roast-3/roast-3.mp3 = the voices (later the final mix with the
// crowd), padded to the film length – the applause at the end goes after the last line.
// A dialogue with three voices – host (the robot), guest (Helpy, the smart speaker) and a woman in the audience.
// dane/timings.json: one list of lines for the whole dialogue, each with `speaker` (host | guest | woman) –
// narzedzia/role.mjs adds them from the script with roles.
// Voice loudness: dane/wokal.json (scripts/obwiednia.py on the voice-only file) – one recording for all voices, so it
// is split by `owner`: a line belongs to its speaker, the gap after it too (a laugh, a breath), unless the script puts
// a heard sound (soundBefore: [laughing], [clears throat]) only at the start of the next line – then the gap is the
// next speaker's; sounds on both sides – split in the middle. A separate dane/wokal-<speaker>.json, if there is one,
// wins. Without any – the mouth / glow comes from the words.
import timings from './dane/timings.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/roast-3/roast-3.mp3') });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, markers, createAudioSync } = song;

// Stretched words in the script ("Claaassic!", "Stiiiiiill her!", "Iiii'm fiiiine.") are spelled so only to make the
// voice generator drag them out – on screen (bubbles, the player's line) they read as normal words: a run of three or
// more of the same letter becomes one (user 13.12). The timings stay as they are.
const plain = (s) => s.replace(/([a-z])\1{2,}/gi, '$1');
for (const l of LINES) {
  l.text = plain(l.text);
  for (const w of l.words) w.word = plain(w.word);
}

export const SPEAKERS = ['host', 'guest', 'woman'];
/** who says line i */
export const SPEAKER = timings.lines.map((l) => l.speaker ?? 'host');
LINES.forEach((l, i) => (l.speaker = SPEAKER[i]));

const envelopes = import.meta.glob('./dane/wokal*.json', { eager: true, import: 'default' });
const ALL = envelopes['./dane/wokal.json'] ?? null;
const OWN = Object.fromEntries(SPEAKERS.map((s) => [s, envelopes[`./dane/wokal-${s}.json`] ?? null]));

// where each gap changes hands (see above); the gap after the last line belongs to its speaker
const SPLIT = LINES.map((l, i) => {
  const n = LINES[i + 1];
  if (!n) return Infinity;
  if (n.soundBefore && l.soundAfter) return (l.end + n.start) / 2;
  if (n.soundBefore) return l.end + 0.05;
  return n.start - 0.08;
});
/** line index whose voice it is at t (its words or the gap it owns), -1 before the dialogue */
function ownerIndex(t) {
  if (t < LINES[0].start) return LINES[0].soundBefore && t > LINES[0].start - 1.5 ? 0 : -1;
  let k = 0;
  while (k < LINES.length - 1 && t >= SPLIT[k]) k++;
  return k;
}
/** whose voice it is at t (host | guest | woman | null) */
export function owner(t) {
  const k = ownerIndex(t);
  return k >= 0 ? SPEAKER[k] : null;
}
/** the heard sound in a gap at t from the script: { who, kind: 'laugh' | 'sound' } or null (in a line – null) */
export function gapSound(t) {
  const k = ownerIndex(t);
  if (k < 0) return null;
  const l = LINES[k];
  if (t >= l.start - 0.05 && t <= l.end + 0.05) return null;
  const kind = t < l.start ? l.soundBefore : l.soundAfter;
  return kind ? { who: SPEAKER[k], kind } : null;
}

/** mouth from the words of one speaker (soft in and out, a little wobble) */
function fromWords(who, t) {
  for (const l of LINES) {
    if (l.speaker !== who || t < l.start - 0.05 || t > l.end + 0.05) continue;
    for (const w of l.words) {
      if (t < w.start || t > w.end) continue;
      const a = Math.min(1, (t - w.start) / 0.06, (w.end - t) / 0.06);
      return Math.max(0, a) * (0.75 + 0.25 * Math.sin((t - w.start) * 30));
    }
  }
  return 0;
}

function sample(e, t) {
  const x = t * e.fps;
  const i = Math.floor(x);
  if (i < 0 || i >= e.data.length - 1) return 0;
  const f = x - i;
  return (e.data[i] * (1 - f) + e.data[i + 1] * f) / 255;
}

/** loudness 0..1 of one speaker's voice at t */
export function voice(who, t) {
  if (OWN[who]) return sample(OWN[who], t);
  if (ALL) return owner(t) === who ? sample(ALL, t) : 0;
  return fromWords(who, t);
}

/** all voices together (the PA speaker cones) */
export const vocal = (t) => (ALL && !Object.values(OWN).some(Boolean) ? sample(ALL, t) : Math.max(voice('host', t), voice('guest', t), voice('woman', t)));
