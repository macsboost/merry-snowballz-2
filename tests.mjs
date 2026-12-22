import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { advance, arc, toss, dt, distance } from './src/physics.js';
import { setupTilt } from './src/tilt.js';
import fs from 'node:fs';
const v = (...a) => new Vector3(...a);
assert.equal(dt, 1 / 120);
let tests = 0;
for (const frequency of [60, 72, 90, 120]) {
  for (const dir of [v(0, 0, -1), v(0.3, 0.5, -1), v(-0.3, -0.15, -1)]) {
    let path = Array.from({ length: 9 }, (_, i) => ({
      t: (i * 1000) / frequency,
      p: dir.clone().multiplyScalar((i * 6) / frequency),
    }));
    let u = toss(path, 2, v(0, 0, -1));
    assert(u.distanceTo(dir.clone().multiplyScalar(12)) < 1e-6);
    assert(toss(path, 8, v()).length() <= 26.001);
    tests++;
  }
}
assert.equal(toss([], 2, v(0, 0, -1)).length(), 15);
assert.equal(distance(v(0, 0, -1), v(0, 0, 1), v(0, 0, 0)), 0);
for (const z of [1.28, 8.05]) {
  for (const target of [
    v(0, 4.75, -9.1),
    v(-6.45, 1.75, -7.02),
    v(6.45, 1.75, -7.02),
    v(-1.5, 1.16, -4.88),
  ]) {
    let p = v(0.41, 1.25, z - 0.81),
      u = arc(p, target, z > 5 ? 16 : 12.8),
      miss = Infinity;
    for (let i = 0; i < 300; i++) {
      advance(p, u);
      miss = Math.min(miss, p.distanceTo(target));
    }
    assert(miss < 0.45, 'miss ' + miss);
    tests++;
  }
}
const events = [],
  listeners = {};
global.window = {
  tilt: {
    start: () => events.push('start'),
    score: (n) => events.push(n),
    gameOver: (n) => events.push('end' + n),
    on: (k, f) => (listeners[k] = f),
  },
};
let bridge = setupTilt({
  pause: () => events.push('pause'),
  resume: () => events.push('resume'),
});
bridge.start();
bridge.start();
bridge.score(250);
bridge.score(250);
listeners.pause();
listeners.resume();
bridge.gameOver(500);
bridge.gameOver(500);
assert.deepEqual(events, ['start', 250, 'pause', 'resume', 500, 'end500']);
const m = JSON.parse(fs.readFileSync('tilt.json'));
assert.equal(m.vr, 'immersive');
assert.equal(m.hands, false);
console.log(
  tests +
    ' motion and trajectory cases passed, plus interception, host lifecycle and immersive manifest checks.',
);
import {ControllerGate} from './src/tracking.js';
const gate = new ControllerGate();
for (const key of ['fire','pause','gear','gift']) {
  assert.equal(gate.sample(false,{}),'missing');
  assert.equal(gate.sample(true,{[key]:true}),'release');
  assert.equal(gate.sample(true,{}),'ready');
  assert.equal(gate.sample(true,{[key]:true}),'live');
}
console.log('Controller recovery and neutral checks passed');
