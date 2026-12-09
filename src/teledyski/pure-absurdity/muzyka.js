// Muzyka "Pure Absurdity": beaty, linijki i słowa z dane/timings.json + odtwarzanie zsynchronizowane z czasem animacji
// (wspólny moduł src/core/piosenka.js). BEAT_SEC ≈ 0,406 s – 73,9 BPM liczone w podwójnym podziale.
import timings from './dane/timings.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/pure-absurdity/pure-absurdity.mp3') });
export const { SONG, BEATS, STRENGTH, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, markers, createAudioSync } = song;
