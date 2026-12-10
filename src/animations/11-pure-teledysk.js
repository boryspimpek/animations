// Teledysk "Pure Absurdity" – całość na osi czasu piosenki.
// Parametry w adresie (do zrzutów): #11-pure-teledysk?styl=komiks&num=1
import { SONG, markers } from '../teledyski/pure-absurdity/muzyka.js';
import { createClip } from '../teledyski/pure-absurdity/klip.js';
import { asset } from '../core/tryb.js';

export const meta = { title: 'Pure Absurdity · music video', opis: 'A technical drawing comes alive: a walk through a city full of absurd gags.', order: 11, audio: asset('assets/pure-absurdity/pure-absurdity.mp3'), background: 0x0b1a33, frame: { width: 1920, height: 1080 }, duration: SONG, markers: markers() };

export default function setup(ctx) {
  return createClip(ctx);
}
