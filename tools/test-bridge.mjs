import assert from 'node:assert/strict';
import { setupTilt } from '../src/tilt.js';

const standalone = setupTilt();
assert.equal(standalone.embedded, false);
standalone.start();
standalone.score(20);
standalone.haptics(0.3, 15, 'both');
standalone.gameOver(30);

const handlers = {};
const received = [];
globalThis.window = {
  tilt: {
    mode: 'screen',
    capabilities: { view: 'fullscreen' },
    on(type, callback) { handlers[type] = callback; },
    start() { received.push('start'); },
    score(n) { received.push(n); },
    haptics(p) { received.push(p.hand); },
    gameOver(n) { received.push('over ' + n); }
  }
};
const bridge = setupTilt({
  viewChange: view => received.push(view),
  pause: () => received.push('pause'),
  resume: () => received.push('resume')
});
assert(bridge.embedded);
assert.equal(bridge.view, 'fullscreen');
bridge.start();
bridge.start();
bridge.score(100.5);
bridge.score(100.9);
window.tilt.capabilities.view = 'cabinet';
handlers.capabilities();
assert.equal(bridge.view, 'cabinet');
window.tilt.mode = 'cabinet';
handlers.init();
assert.equal(bridge.view, 'vr');
handlers.pause();
handlers.pause();
bridge.haptics(0.3, 15, 'left');
handlers.resume();
handlers.resume();
bridge.haptics(0.4, 35, 'right');
bridge.gameOver(201);
bridge.gameOver(999);
bridge.start();
bridge.score(2000);
assert.deepEqual(received, ['start', 100, 'cabinet', 'vr', 'pause', 'resume', 'right', 201, 'over 201']);
delete globalThis.window;
console.log('Tilt bridge tests passed with local and simulated arcade launches.');
