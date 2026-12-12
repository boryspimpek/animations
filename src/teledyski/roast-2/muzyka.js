// "Roast 2" audio: public/assets/roast-2/roast-2.mp3 = the spoken set (piosenki/roast 2/roast_2.mp3, 83.3 s) mixed with
// the laughs (laugh.mp3, 91.03 s) – both start at 0, the film ends with the laughs (ffmpeg amix, normalize=0, limiter at
// -1 dB). Words: dane/timings.json (from roast_2_timings.json, duration = 91.029); voice envelope dane/wokal.json
// (scripts/obwiednia.py --wokal "piosenki/roast 2/roast_2_vocals.wav"). Beats detected automatically – speech, hardly used.
// Śmiech widowni – ścieżka „😂 widownia” na osi czasu (first version from laugh.mp3: scripts/smiech.py).
import timings from './dane/timings.json';
import wokal from './dane/wokal.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/roast-2/roast-2.mp3'), wokal });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, vocal, markers, createAudioSync } = song;
