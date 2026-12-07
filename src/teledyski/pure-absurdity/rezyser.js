// Reżyser kamery teledysku Pure Absurdity – wspólny moduł src/core/rezyser.js z plikiem ujęć dane/kamera.json.
import saved from './dane/kamera.json';
import { createDirector as createCoreDirector, MOVES } from '../../core/rezyser.js';

export { MOVES };

/** @param view – createView (kamera.js); anchorAt, propose – jak w src/core/rezyser.js */
export function createDirector(ctx, view, { anchorAt, propose }) {
  return createCoreDirector(ctx, {
    saved,
    saveUrl: '/__kamera',
    lsKey: 'kamera-teledysk',
    direct: (pos, look, fov, o) => view.direct(pos, look, fov, o),
    anchorAt,
    propose,
  });
}
