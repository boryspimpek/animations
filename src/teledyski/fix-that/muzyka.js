// Muzyka "Fix That": beaty (ok. 0,403 s), 27 linijek ze słowami, obwiednia wokalu (dane/wokal.json – scripts/obwiednia.py)
// + odtwarzanie zsynchronizowane z czasem animacji (wspólny moduł src/core/piosenka.js).
import timings from './dane/timings.json';
import wokal from './dane/wokal.json';
import pianino from './dane/pianino.json'; // nuty pianina (scripts/nuty.py) – klawisze pianoli
import dety from './dane/dety.json'; // kiedy grają dęciaki (scripts/dety.py) – sekcja dęta na scenie
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/fix-that/fix-that.mp3'), wokal });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, vocal, markers, createAudioSync } = song;

/** Przybliżone nuty pianina: [[t, midi, v, dur], ...] */
export const PIANO_NOTES = pianino.notes;

/** Sekcja dęta: { fps, act: { puzon, saks, trabka } (0..1), ataki: { … } } */
export const BRASS = dety;
