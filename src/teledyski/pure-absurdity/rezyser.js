// Reżyser kamery teledysku Pure Absurdity – wspólny moduł src/core/rezyser.js z plikiem ujęć dane/kamera.json.
import saved from './dane/kamera.json';
import backup from './dane/kamera-oryginal.json';
import { createDirector as createCoreDirector, MOVES } from '../../core/rezyser.js';

export { MOVES };

/** @param view – createView (kamera.js) */
export function createDirector(ctx, view) {
  return createCoreDirector(ctx, {
    saved,
    backup,
    saveUrl: '/__kamera',
    lsKey: 'kamera-teledysk',
    direct: (pos, look, fov, o) => view.direct(pos, look, fov, o),
  });
}
