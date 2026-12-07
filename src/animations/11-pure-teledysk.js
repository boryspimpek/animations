// Teledysk "Pure Absurdity" – całość na osi czasu piosenki (w budowie, gag po gagu).
// Parametry w adresie (do zrzutów): #11-pure-teledysk?kam=bok&styl=blueprint
import { SONG, markers } from '../teledyski/pure-absurdity/muzyka.js';
import { createClip } from '../teledyski/pure-absurdity/klip.js';

export const meta = { title: 'Pure Absurdity · teledysk', order: 11, audio: '/assets/pure-absurdity/pure-absurdity.mp3', background: 0x0b1a33, frame: { width: 1920, height: 1080 }, duration: SONG, markers: markers() };

export default function setup(ctx) {
  return createClip(ctx);
}
