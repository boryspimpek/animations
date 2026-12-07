// Warsztat gagów: wybrany gag w pętli, kamera swobodna wokół niego (myszka). Ta sama scena co teledysk.
// Parametry w adresie (do zrzutów): #13-pure-gagi?gag=neon&kam=bok
import { createClip } from '../teledyski/pure-absurdity/klip.js';

export const meta = { title: 'Pure Absurdity · warsztat gagów', order: 13, background: 0x0b1a33 };

export default function setup(ctx) {
  return createClip(ctx, { workshop: true });
}
