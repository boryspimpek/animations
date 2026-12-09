// Muzyka „__TYTUL__”: beaty i słowa z dane/timings.json + odtwarzanie zsynchronizowane z czasem animacji
// (wspólny moduł src/core/piosenka.js). Głośność wokalu: python scripts/obwiednia.py --utwor __UTWOR__ → dane/wokal.json,
// potem odkomentuj import i dopisz wokal do createSong (bez niej vocal(t) = otwarcie ust liczone ze słów).
import timings from './dane/timings.json';
// import wokal from './dane/wokal.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/__UTWOR__/__UTWOR__.mp3') });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, vocal, markers, createAudioSync } = song;
