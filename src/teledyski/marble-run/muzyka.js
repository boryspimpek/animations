// Marble Run – no song: the sound is synthesised by narzedzia/bake.mjs from the marbles' contacts. The timeline still
// wants a "song" – a plain grid every 0.5 s (for snapping) and no lyrics; the audio player is the shared one.
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';
import { DURATION } from './playback.js';

const GRID = 0.5;
const timings = { duration: DURATION, beats: Array.from({ length: Math.floor(DURATION / GRID) + 1 }, (_, i) => i * GRID), lines: [] };
const song = createSong(timings, { url: asset('assets/marble-run/marble-run.mp3') });
export const { SONG, BEATS, LINES, nearestBeat, beatIndex, createAudioSync } = song;
