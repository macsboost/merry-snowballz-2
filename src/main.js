import * as T from 'three';
import { G as g, step, shoot, shield, maps, bosses, start } from './combat.js';
import { logo } from './logo.js';
import { createView } from './view.js';
import { setupTilt } from './tilt.js';
import { setupXR } from './xr.js';
const $ = (id) => document.getElementById(id);
const tilt = setupTilt({
  pause: () => pause(),
  resume: () => resume(),
  viewChange: () => resize(),
});
if (tilt.embedded) document.body.classList.add('host');
const canvas = $('game'),
  hud = $('hud'),
  ret = $('ret'),
  ui = $('ui'),
  home = $('home');
let view,
  xr,
  state = 'menu',
  last = 0,
  hold = -1,
  aimX = innerWidth / 2,
  aimY = innerHeight / 2,
  throwID = -1,
  shieldID = -1,
  charge = 0,
  bossOnly = false,
  dirty = true;
const vec = new T.Vector3();
logo($('logo')).then(() => {
  const img = new Image();
  img.src = $('logo').toDataURL();
  img.id = 'logo';
  img.style.width = '100%';
  $('logo').replaceWith(img);
});
// Synthesized chimes, mitt swishes and impacts, cached in small polyphonic banks.
let audio,
  muted = false;
const clips = [];
function initAudio() {
  try {
    if (!audio) {
      audio = new AudioContext();
      const notes = [760, 660, 340, 210, 460, 950, 1175, 1530, 170, 90];
      for (let j = 0; j < 10; j++) {
        const len = j === 9 ? 0.84 : j === 1 ? 1.25 : j === 6 ? 0.42 : 0.24;
        let buf = audio.createBuffer(1, len * 24000, 24000),
          a = buf.getChannelData(0),
          p = 0;
        if (j === 1) {
          // A four-note sleigh bell pickup for each incoming wave.
          for (const [beat, pitch] of [
            [0, 784],
            [0.155, 988],
            [0.31, 1175],
            [0.62, 1568],
          ]) {
            for (let i = 0; i < 14400; i++) {
              const t = i / 24000,
                p = 2 * Math.PI * pitch * t;
              a[Math.round(beat * 24000) + i] +=
                (0.105 * Math.sin(p) +
                  0.061 * Math.sin(2.01 * p) +
                  0.024 * Math.sin(3.97 * p)) *
                Math.exp(-8 * t) *
                Math.min(1, t * 240);
            }
          }
        } else
          for (let i = 0; i < a.length; i++) {
            const f = i / a.length,
              t = i / 24000,
              bell = j === 1 || j === 6 || j === 7 || j === 0;
            p +=
              ((Math.PI * 2 * notes[j]) / 24000) *
              (bell ? (f > 0.35 ? 1.5 : 1) : 1 - f * 0.78);
            a[i] =
              (0.15 * Math.sin(p) +
                0.065 * Math.sin(2.001 * p) +
                (Math.random() - 0.5) *
                  (bell ? 0.005 : j === 9 ? 0.48 : 0.18)) *
              Math.min(1, t * 160) *
              Math.pow(1 - f, 2);
          }
        clips.push(buf);
      }
    }
    audio.resume();
  } catch {}
}
g.sound = (i) => {
  if (muted || !audio || !clips[i]) return;
  const src = audio.createBufferSource();
  src.buffer = clips[i];
  src.connect(audio.destination);
  src.start();
};
function soundIcon() {
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2Z"/><path stroke="white" stroke-width="2" fill="none" d="' +
    (muted ? 'M15 9l7 7m0-7-7 7' : 'M15 8q4 4 0 8m3-11q7 7 0 14') +
    '"/></svg>';
}
soundIcon();
$('sound').onclick = () => {
  initAudio();
  muted = !muted;
  soundIcon();
  g.sound(0);
};
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function clear() {
  shield(false);
  hold = throwID = shieldID = -1;
  charge = 0;
}
function screen(s) {
  state = s;
  clear();
  dirty = true;
  ui.hidden = s === 'play' || s === 'menu';
  home.hidden = s === 'play' || s === 'paused' || s === 'results';
  hud.hidden = s !== 'play';
  $('hurt').style.opacity = 0;
  $('pause').hidden = s !== 'play';
  $('sound').hidden = $('full').hidden = true;
  $('tools').hidden = !ui.hidden;
  if (s === 'menu') {
    $('sound').hidden = false;
    $('full').hidden = !document.fullscreenEnabled;
  }
  $('vr').hidden = !canVR || (s !== 'menu' && s !== 'play');
  canvas.style.cursor = s === 'play' ? 'none' : 'auto';
}
function panel(html, actions) {
  $('panel').innerHTML = html;
  for (let i = 0; i < actions.length; i++) {
    const el = document.createElement('button');
    el.textContent = actions[i][0];
    el.onclick = actions[i][1];
    if (i === 0) el.className = 'main';
    $('panel').append(el);
  }
}
function menu() {
  screen('menu');
  stop();
  if (tilt.view === 'vr') begin(1);
}
function levels() {
  screen('levels');
  panel(
    '<h1>Level select</h1><div class="grid">' +
      maps
        .map(
          (n, i) =>
            '<button data-level="' +
            (i + 1) +
            '"><b>' +
            (i + 1) +
            '</b> ' +
            n +
            '<small>' +
            bosses[i] +
            '</small></button>',
        )
        .join('') +
      '</div>',
    [
      ['Fight Bad Santa', () => begin(8, true)],
      ['Back', menu],
    ],
  );
  for (const el of document.querySelectorAll('[data-level]'))
    el.onclick = () => begin(+el.dataset.level);
}
$('help').onclick = () => {
  screen('help');
  panel(
    '<h1>How to play</h1><p><b>Throw</b> · Aim, then click or tap. Hold until the ring turns gold for double damage. Drag to adjust.</p><p><b>Block</b> · Hold right click, Space, or the shield. Raise it just before impact to return the shot. Lower it to throw.</p><p><b>VR</b> · Hold the right trigger, swing and release. Lift the left lid to guard. Squeeze the left grip to pause.</p><p><b>Waves</b> · Red marks warn of throws. Clear four waves and a boss. On levels 6–8 hit the marked banks three times to bury enemies.</p>',
    [
      ['Play', () => begin(1)],
      ['Back', menu],
    ],
  );
};
$('select').onclick = levels;
$('play').onclick = () => begin(1);
$('pause').onclick = () => pause();
function prepare() {
  if (view) return;
  view = createView(canvas);
  xr = setupXR(view, {
    get state() {
      return state;
    },
    pause,
    resume,
    begin,
    clear,
  });
  g.pulse = (s, t, h) => {
    tilt.haptics(s, t, h);
    xr.pulse(s, t, h);
  };
}
function begin(l, only = false) {
  initAudio();
  try {
    prepare();
  } catch (err) {
    console.error(err);
    screen('error');
    panel(
      '<h1>WebGL 2 needed</h1><p>Open this game in a browser with hardware acceleration enabled.</p>',
      [['Back', menu]],
    );
    return;
  }
  bossOnly = only;
  view.load(l);
  start(l, only);
  screen('play');
  aimX = innerWidth / 2;
  aimY = innerHeight / 2;
  tilt.start();
  run();
}
function pause() {
  if (state !== 'play') return;
  screen('paused');
  panel('<h1>Paused</h1><p>' + maps[g.level - 1] + '</p>', [
    ['Resume', resume],
    ['Restart', () => begin(g.level, bossOnly)],
    ['Menu', menu],
  ]);
  if (xr.active || tilt.view === 'vr') render(0, 0);
  stop();
}
function resume() {
  if (state === 'paused') {
    screen('play');
    run();
  }
}
function finish() {
  let won = g.done === 1;
  tilt.gameOver(g.score);
  screen('results');
  g.sound(won ? 6 : 8);
  const a = [
    ['Retry', () => begin(g.level, bossOnly)],
    ['Levels', levels],
    ['Menu', menu],
  ];
  if (won && g.level < 8) a.unshift(['Next level', () => begin(g.level + 1)]);
  panel(
    '<h1>' +
      (won
        ? g.level === 8
          ? 'Santa defeated!'
          : 'Level clear!'
        : 'Snowed in!') +
      '</h1><b>' +
      maps[g.level - 1] +
      ' · ' +
      g.score +
      ' points</b><p>' +
      g.hits +
      ' hits &nbsp; ' +
      g.blocks +
      ' blocks &nbsp; ' +
      g.slides +
      ' avalanches</p>',
    a,
  );
  if (xr.active || tilt.view === 'vr') render(0, 0);
  stop();
}
function aim(e) {
  aimX = e.clientX;
  aimY = e.clientY;
}
canvas.onpointerdown = (e) => {
  if (tilt.view === 'vr' && state === 'results') {
    begin(g.level);
    return;
  }
  if (state !== 'play') return;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {}
  if (
    e.button === 2 ||
    (tilt.view === 'vr' &&
      e.clientX < innerWidth * 0.18 &&
      e.clientY > innerHeight * 0.72)
  ) {
    shieldID = e.pointerId;
    shield(true);
  } else if (throwID === -1 && e.button === 0) {
    throwID = e.pointerId;
    hold = g.time;
    aim(e);
  }
};
canvas.onpointermove = (e) => {
  if (e.pointerId === throwID || e.pointerType === 'mouse') aim(e);
};
$('shield').onpointerdown = (e) => {
  shieldID = e.pointerId;
  shield(true);
  try {
    e.target.setPointerCapture(e.pointerId);
  } catch {}
};
window.addEventListener('pointerup', (e) => {
  if (state !== 'play') return;
  if (e.pointerId === shieldID) {
    shieldID = -1;
    shield(false);
  }
  if (e.pointerId === throwID) {
    aim(e);
    view.camera.updateMatrixWorld();
    vec
      .set((aimX / innerWidth) * 2 - 1, 1 - (aimY / innerHeight) * 2, 0.5)
      .unproject(view.camera)
      .sub(view.camera.position)
      .normalize();
    shoot(view.camera.position, vec, Math.min(1, (g.time - hold) / 0.64));
    throwID = hold = -1;
  }
});
window.onpointercancel = clear;
window.oncontextmenu = (e) => e.preventDefault();
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP')
    state === 'paused' ? resume() : pause();
  if (e.code === 'Space' && state === 'play') {
    e.preventDefault();
    shield(true);
  }
  if (e.code === 'Enter' && state === 'menu') begin(1);
  if (e.code === 'KeyM') $('sound').click();
};
window.onkeyup = (e) => {
  if (e.code === 'Space') shield(false);
};
function resize() {
  if (view) {
    view.resize();
    dirty = true;
    if (state === 'paused') render(0, 0);
  }
}
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', () => {
  if (!xr?.active && !tilt.embedded) pause();
});
let canVR = false;
if (!tilt.embedded && navigator.xr)
  navigator.xr
    .isSessionSupported('immersive-vr')
    .then((ok) => {
      canVR = ok;
      $('vr').hidden = !ok || !ui.hidden;
    })
    .catch(() => {});
$('vr').onclick = async () => {
  try {
    prepare();
    initAudio();
    await xr.enter();
    if (state === 'menu') begin(1);
    else if (state === 'play') run();
    else resume();
  } catch (e) {
    console.warn(e);
    $('vr').textContent = 'VR unavailable';
  }
};
let oldX,
  oldY,
  oldCharge,
  oldFlash,
  oldConfirm,
  oldBlock,
  prevHP,
  prevScore,
  prevWave,
  prevBoss,
  prevText,
  prevHint;
function render(dt, real) {
  charge = hold >= 0 ? Math.min(1, (g.time - hold) / 0.64) : 0;
  const boss = g.enemies[0];
  if (dirty || prevHP !== g.hp) {
    $('life').textContent = '♥'.repeat(g.hp) + '♡'.repeat(6 - g.hp);
    prevHP = g.hp;
  }
  if (dirty || prevScore !== g.score) {
    $('points').textContent = String(g.score).padStart(6, '0');
    tilt.score(g.score);
    prevScore = g.score;
  }
  if (dirty || prevWave !== g.wave || prevBoss !== boss.hp) {
    $('wave').textContent =
      g.wave === 5
        ? bosses[g.level - 1] + '  ' + boss.hp + '/' + boss.max
        : 'WAVE  ' + Math.max(1, g.wave) + ' / 5';
    prevWave = g.wave;
    prevBoss = boss.hp;
  }
  let text = g.time < g.until ? g.notice : '';
  if (dirty || prevText !== text) {
    $('notice').textContent = text;
    prevText = text;
  }
  let hint = g.block
    ? 'Blocking'
    : charge > 0.78
      ? 'Power throw!'
      : g.level >= 6 && g.time < 8
        ? 'Hit the marked snowbanks to start an avalanche'
        : g.time < 6
          ? navigator.maxTouchPoints
            ? 'Hold to charge   •   Tap shield to block'
            : 'Hold to charge   •   Right click or Space to block'
          : '';
  if (dirty || hint !== prevHint) {
    $('hint').textContent = hint;
    prevHint = hint;
  }
  if (dirty || oldFlash !== g.flash) {
    $('hurt').style.opacity = g.flash * 0.8;
    oldFlash = g.flash;
  }
  if (dirty || oldX !== aimX || oldY !== aimY) {
    ret.style.left = aimX + 'px';
    ret.style.top = aimY + 'px';
    oldX = aimX;
    oldY = aimY;
  }
  if (dirty || oldCharge !== charge || oldBlock !== g.block) {
    ret.style.borderColor =
      charge > 0.78 ? '#ffc224' : g.block ? '#66dfff' : 'white';
    ret.style.setProperty('--charge', 1 + charge * 0.25);
    oldCharge = charge;
    oldBlock = g.block;
  }
  if (dirty || oldConfirm !== g.confirm) {
    const mark = $('hit');
    mark.style.opacity = g.confirm;
    if (g.confirm > 0) {
      mark.style.left = aimX + 'px';
      mark.style.top = aimY + 'px';
    }
    oldConfirm = g.confirm;
  }
  dirty = false;
  if (xr.active || tilt.view === 'vr') xr.hud(tilt.view === 'vr', aimX, aimY);
  else xr.hide();
  view.draw(dt, real, charge);
}
let running = false;
function stop() {
  running = false;
  if (view && !xr.active) view.renderer.setAnimationLoop(null);
}
function run() {
  last = 0;
  running = true;
  if (xr.active) view.renderer.xr.setAnimationLoop(frame);
  else view.renderer.setAnimationLoop(frame);
}
function frame(t, frame) {
  if (!running || document.hidden || (xr.active && !frame)) return;
  let real = last ? Math.max(0, (t - last) / 1000) : 0.016;
  last = t;
  if (frame) xr.update(frame, t);
  let dt = Math.min(real, 0.075),
    n = Math.ceil(dt * 120);
  for (let i = 0; i < n; i++) step(dt / n);
  render(dt, real);
  if (g.done) finish();
}
if (tilt.view === 'vr') begin(1);
