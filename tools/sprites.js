import * as T from 'three';
import { world, setup, flakes, houses, roofs } from '../src/art.js';
import { makeKids, rivals, pose } from '../src/kids.js';
const r = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
  alpha: true,
});
setup();
makeKids();
for (let e of rivals)
  e.root.visible = e.bank.visible = e.shadow.visible = false;
flakes.visible = false;
for (let h of houses) h.mark.visible = false;
for (let h of roofs) h.obj.visible = false;
function capture() {
  return r.domElement.toDataURL('image/webp', 0.94).split(',')[1];
}
window.bg = (portrait) => {
  let [w, h] = portrait ? [880, 1780] : [1860, 1240];
  const cam = new T.PerspectiveCamera(
    portrait ? 92 : (2 * Math.atan(1.12 / (w / h)) * 180) / Math.PI,
    w / h,
    0.03,
    95,
  );
  cam.position.set(0, 1.59, portrait ? 7.2 / cam.aspect / 1.035 - 7 : 1.28);
  cam.rotation.x = 0.027;
  r.setSize(w, h);
  r.render(world, cam);
  return capture();
};
window.cast = () => {
  world.background = null;
  for (let o of world.children) o.visible = !!o.isLight;
  let cam = new T.OrthographicCamera(-1.15, 1.15, 2.28, -0.02, 0.1, 12);
  cam.position.z = 6;
  let size = 220;
  r.setSize(size, size);
  let sheet = document.createElement('canvas');
  sheet.width = size * 10;
  sheet.height = size * 5;
  let c = sheet.getContext('2d');
  for (let e of rivals) {
    e.root.visible = true;
    e.head.visible = true;
    for (let col = 0; col < 10; col++) {
      let state = [
        'peek',
        'pack',
        'aim',
        'aim',
        'aim',
        'release',
        'hit',
        'run',
        'run',
        'run',
      ][col];
      Object.assign(e, {
        state,
        age: [0, 0.3, 0.23, 0.6, 0.91, 0.6, 0.49, 0.14, 0.46, 0.8][col],
        len: 1,
        x: 0,
        y: 0,
        z: -2,
        to: 1,
      });
      pose(e, col * 0.119);
      e.root.rotation.y = -0.13;
      e.root.position.z = 0;
      r.render(world, cam);
      c.drawImage(r.domElement, col * size, e.i * size);
    }
    e.root.visible = false;
  }
  return sheet.toDataURL('image/webp', 0.94).split(',')[1];
};
