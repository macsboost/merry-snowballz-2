import assert from 'node:assert/strict';
import { G as g, step, shoot, shield, start } from './src/combat.js';
Object.assign(g, { span: 0.58, pulse() {}, burst() {}, sound() {} });
const dt = 1 / 120,
  eye = { x: 0, y: 1.65, z: 0 };
function aim(x, y, z, power = 0) {
  y -= eye.y;
  const l = Math.hypot(x, y, z);
  shoot(eye, { x: x / l, y: y / l, z: z / l }, power);
}
function advance(t) {
  for (let i = 0; i < Math.round(t * 120); i++) step(dt);
}
start(1);
advance(50);
assert.equal(g.done, -1);
start(1);
shield(true);
advance(10);
assert(g.blocks > 1 && g.hp === 6);
aim(0, 1, -10);
assert.equal(g.shots, 0);
start(1);
advance(3.94);
shield(true);
advance(0.65);
assert(g.blocks && g.score >= 75);
for (let l = 1; l <= 8; l++) {
  start(l);
  const p = g.banks[1];
  aim(p.x, p.y, p.z, 1);
  advance(0.59);
  aim(p.x, p.y, p.z);
  advance(1.45);
  assert.equal(g.slides, l >= 6 ? 1 : 0);
  if (l >= 6) assert(p.cover > 0);
}
for (const width of [0.58, 0.24])
  for (let l = 1; l <= 8; l++) {
    g.span = width;
    start(l);
    let next = 0,
      phases = new Set();
    for (let i = 0; i < 120 * 150 && !g.done; i++) {
      let e = g.enemies.find((e) => e.active && !e.dead && e.y > -0.1);
      if (e?.boss) phases.add(e.phase);
      let danger = g.balls.some((b) => b.active && b.owner >= 0 && b.z > -1.7);
      shield(danger);
      if (e && !danger && g.time > next) {
        aim(e.x, e.y + 1.1 * e.scale, e.z, +(e.hp > 1));
        next = g.time + (e.hp > 1 ? 0.67 : 0.43);
      }
      step(dt);
    }
    console.log(
      width,
      l,
      g.done,
      g.wave,
      g.time.toFixed(1),
      'sec',
      g.hp,
      'hearts',
      g.hits + '/' + g.shots,
      'hits',
      g.blocks,
      'blocks',
    );
    assert.equal(g.done, 1);
    if (l === 8) assert.equal(phases.size, 3);
  }
// Exercise XR input and event wiring with synthetic grip poses. No physical
// tracking, graphics driver or display timing is assumed here.
import * as T from 'three';
import { setupXR } from './src/xr.js';
const session = new EventTarget();
const grips = [
  { handedness: 'left', gripSpace: { x: -0.2, y: 0.95, z: -0.4 } },
  { handedness: 'right', gripSpace: { x: 0.2, y: 1.3, z: -0.12 } },
];
session.inputSources = grips;
Object.defineProperty(globalThis, 'navigator', {
  value: { xr: { requestSession: async () => session } },
  configurable: true,
});
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const camera = new T.PerspectiveCamera(),
  scene = new T.Scene(),
  hand = new T.Group(),
  lid = new T.Group();
const renderer = {
  xr: {
    setReferenceSpaceType() {},
    setFramebufferScaleFactor() {},
    setSession() {},
    getReferenceSpace() {},
  },
};
const xr = setupXR({ renderer, camera, scene, hand, lid }, { state: 'play' });
const frame = {
  getPose: (position) => ({
    transform: { position, orientation: new T.Quaternion() },
  }),
  getViewerPose: () => ({ transform: { position: eye } }),
};
const event = (type) =>
  session.dispatchEvent(
    Object.assign(new Event(type), { inputSource: grips[1] }),
  );
start(2);
await xr.enter();
xr.update(frame, 100);
event('selectstart');
grips[1].gripSpace.z -= 0.12;
xr.update(frame, 117);
event('selectend');
assert.equal(g.shots, 1);
assert(g.balls.some((b) => b.active && b.vz < -20));
grips[0].gripSpace.y = 1.45;
xr.update(frame, 134);
assert(g.block);
grips[0].gripSpace.y = 0.7;
xr.update(frame, 151);
assert(!g.block);
console.log('Synthetic XR swing, release and lid tests passed.');
