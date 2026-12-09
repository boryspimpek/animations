// Muzyka „Roast”: słowa z dane/timings.json (czas utworu = długość mp3 z ostatnim śmiechem, głos kończy się ok. 88 s)
// i obwiednia głosu dane/wokal.json (scripts/obwiednia.py). Beaty wykryte automatycznie – tekst jest mówiony,
// beatów prawie się nie używa. Śmiech widowni – ścieżka „😂 widownia” na osi czasu (publicznosc.js).
import timings from './dane/timings.json';
import wokal from './dane/wokal.json';
import { createSong } from '../../core/piosenka.js';
import { asset } from '../../core/tryb.js';

const song = createSong(timings, { url: asset('assets/roast/roast.mp3'), wokal });
export const { SONG, BEATS, BEAT_SEC, LINES, beatPos, beat, beatTime, nearestBeat, beatIndex, wordTime, wordAt, lineAt, vocal, markers, createAudioSync } = song;
