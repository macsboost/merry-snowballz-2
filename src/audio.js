// The three cues are local stereo recordings of the score. SFX use noise grains,
// resonators and pitch glides so repeated hits never play the same sample.
let ac,
  noise,
  reverb,
  master,
  musicBus,
  buses = {},
  songs = [],
  sources = [],
  act = -1,
  duck = 0;
const range = (a, b) => a + Math.random() * (b - a);
function connect(node, out) {
  node.connect(out);
  return node;
}
function gain(out, v = 1) {
  let g = connect(ac.createGain(), out);
  g.gain.value = v;
  return g;
}
function randomBuffer(sec, ch, decay) {
  let b = ac.createBuffer(ch, Math.floor(ac.sampleRate * sec), ac.sampleRate);
  for (let k = 0; k < ch; k++) {
    const s = b.getChannelData(k);
    for (let i = 0; i < s.length; i++)
      s[i] = range(-1, 1) * Math.pow(1 - i / s.length, decay);
  }
  return b;
}
function load(i) {
  const bytes = atob(document.getElementById('cue' + i).textContent.trim()),
    buf = new Uint8Array(bytes.length);
  for (let j = 0; j < bytes.length; j++) buf[j] = bytes.charCodeAt(j);
  ac.decodeAudioData(
    buf.buffer,
    (b) => (songs[i] = b),
    () => console.warn('Music unavailable for act ' + i),
  );
}
function init() {
  let Engine = window.AudioContext || window.webkitAudioContext;
  if (!Engine) return;
  ac = new Engine();
  master = connect(ac.createDynamicsCompressor(), ac.destination);
  master.threshold.value = -12;
  master.knee.value = 12;
  master.ratio.value = 5;
  master.attack.value = 0.004;
  for (let name of ['music', 'effects', 'voices', 'wind']) {
    const slider = document.getElementById(name),
      b = (buses[name] = gain(master));
    const apply = () =>
      b.gain.setTargetAtTime(+slider.value * 0.009, ac.currentTime, 0.02);
    slider.oninput = apply;
    apply();
  }
  musicBus = gain(buses.music, 0.88);
  noise = randomBuffer(3, 1, 0);
  reverb = connect(ac.createConvolver(), gain(buses.effects, 0.145));
  reverb.buffer = randomBuffer(0.62, 2, 3);
  let wind = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    mod = ac.createOscillator();
  wind.buffer = noise;
  wind.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 342;
  mod.frequency.value = 0.128;
  mod.connect(gain(filter.frequency, 121));
  mod.start();
  wind.connect(filter).connect(gain(buses.wind, 0.16));
  wind.start();
  [0, 1, 2].forEach(load);
}
export function audio() {
  try {
    if (!ac) init();
    if (ac) ac.resume().catch(() => {});
  } catch (e) {
    console.warn('Audio startup', e);
  }
}
export function hush() {
  ac?.suspend().catch(() => {});
}
function fade() {
  for (let { node, vol } of sources) {
    let t = ac.currentTime;
    vol.gain.cancelScheduledValues(t);
    vol.gain.setTargetAtTime(0, t, 0.14);
    node.stop(t + 0.82);
  }
  sources = [];
  act = -1;
}
export function music(camera, w, danger) {
  if (!musicBus || ac.state !== 'running') return;
  let i = Math.min(2, Math.floor((w - 1) / 3)),
    t = ac.currentTime;
  if (i !== act && songs[i]) {
    fade();
    act = i;
    let vol = gain(musicBus, 0),
      node = connect(ac.createBufferSource(), vol);
    node.buffer = songs[i];
    node.loop = true;
    node.loopEnd = Math.min(node.buffer.duration, 3840 / [112, 128, 148][i]);
    vol.gain.setTargetAtTime(0.89, t, 0.16);
    node.start();
    sources.push({ node, vol });
  }
  let p = camera.position,
    d = camera.getWorldDirection(p.clone()),
    l = ac.listener;
  if (l.positionX) {
    for (let key of ['X', 'Y', 'Z']) {
      l['position' + key].value = p[key.toLowerCase()];
      l['forward' + key].value = d[key.toLowerCase()];
    }
  } else {
    l.setPosition?.(p.x, p.y, p.z);
    l.setOrientation?.(d.x, d.y, d.z, 0, 1, 0);
  }
  musicBus.gain.setTargetAtTime(
    t < duck ? 0.32 : danger ? 0.66 : 0.93,
    t,
    0.06,
  );
}
let recent = {};
export function fx(type, pos, variant = 1) {
  if (!noise || !reverb) return;
  let now = ac.currentTime,
    rate = range(0.94, 1.06);
  if (type === 'hit' && now - (recent[type] ?? -1) < 0.036) return;
  recent[type] = now;
  let out = type === 'voice' ? buses.voices : buses.effects;
  if (pos) {
    let spatial = connect(ac.createPanner(), out);
    spatial.panningModel = 'HRTF';
    spatial.refDistance = 4;
    spatial.rolloffFactor = 0.56;
    if (spatial.positionX) {
      spatial.positionX.value = pos.x;
      spatial.positionY.value = pos.y;
      spatial.positionZ.value = pos.z;
    } else spatial.setPosition?.(pos.x, pos.y, pos.z);
    out = spatial;
  }
  let g = gain(out);
  if (type !== 'voice') g.connect(reverb);
  function wave(kind, delay, f, target, level, attack, length, q = 1) {
    let t = now + delay,
      env = gain(g, 0),
      src,
      ctrl;
    if (kind === 'grain') {
      src = ac.createBufferSource();
      src.buffer = noise;
      let band = ac.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = q;
      ctrl = band.frequency;
      src.connect(band).connect(env);
      src.start(t, Math.random() * 0.62);
    } else {
      src = connect(ac.createOscillator(), env);
      src.type = kind;
      ctrl = src.frequency;
      src.start(t);
    }
    ctrl.setValueAtTime(f, t);
    ctrl.exponentialRampToValueAtTime(target, t + length);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + length);
    src.stop(t + length + 0.02);
  }
  function air(f, end, v, d, delay = 0, a = 0.008, q = 0.72) {
    wave('grain', delay, f * rate, end * rate, v, a, d, q);
  }
  function thud(f, end, v, d, delay = 0) {
    wave('sine', delay, f * rate, end * rate, v, 0.003, d);
  }
  function chime(n, t, v) {
    let f = 440 * 2 ** ((n - 69) / 12);
    for (let [r, p] of [
      [1, 1],
      [2.005, 0.26],
      [2.733, 0.13],
      [5.23, 0.1],
    ])
      wave('sine', t, f * r, f * r, v * p, 0.006, 1.09 / Math.sqrt(r));
  }
  switch (type) {
    case 'voice':
      for (let i = 0; i < 2; i++) {
        wave(
          'triangle',
          i * 0.129,
          (520 - 86 * i) * variant,
          252 * variant,
          0.143,
          0.025,
          0.186,
        );
        air(930, 570, 0.061, 0.196, i * 0.131);
      }
      break;
    case 'gift':
    case 'unlock':
    case 'win':
    case 'lost': {
      if (type === 'win' || type === 'lost') fade();
      let notes = {
        gift: [78, 81, 86],
        unlock: [62, 69, 74],
        win: [62, 66, 69, 74, 78, 81, 86],
        lost: [74, 69, 65, 62],
      }[type];
      notes.forEach((n, i) =>
        chime(n, i * (type === 'lost' ? 0.189 : 0.089), 0.149),
      );
      break;
    }
    case 'pack':
      for (let i = 0; i < 9; i++)
        air(range(1250, 4700), 456, 0.097, 0.107, i * 0.017);
      air(401, 204, 0.234, 0.21);
      break;
    case 'throw':
      air(350, 3500, 0.33, 0.265, 0, 0.048);
      air(2360, 350, 0.133, 0.205, 0.066);
      break;
    case 'incoming':
      duck = now + 0.8;
      air(320, 2600, 0.56, 0.72, 0, 0.38, 1.8);
      wave('sine', 0.062, 715, 365, 0.092, 0.27, 0.62);
      break;
    case 'parry':
    case 'block':
      thud(206, 83, 0.42, 0.27);
      air(1120, 346, 0.41, 0.158);
      for (let f of [341, 581, 884]) thud(f, f * 0.923, 0.089, 0.265);
      if (type === 'parry') {
        chime(81, 0, 0.17);
        chime(86, 0.061, 0.159);
      }
      break;
    case 'slide':
      duck = now + 1.3;
      air(3100, 145, 0.6, 0.19);
      air(620, 120, 0.83, 1.59, 0.1, 0.59);
      air(137, 69, 1.3, 1.72, 0.12, 0.84);
      for (let i = 0; i < 9; i++)
        air(range(1033, 5500), 535, 0.22, 0.31, 0.54 + Math.random() * 0.67);
      thud(119, 42, 0.49, 0.58, 0.99);
      break;
    case 'fire': {
      const k = Math.round((variant - 1) / 0.064);
      air(2500, 222, 0.58, 0.223);
      thud(
        k === 8 ? 140 : 432,
        k === 8 ? 34 : 98,
        0.25,
        k === 8 ? 0.52 : 0.165,
      );
      air(2310, 3600, 0.19, 0.112, 0.061);
      if (k === 5)
        for (let i = 0; i < 4; i++) chime(95 + i * 2, 0.03 * i, 0.061);
      if (k === 4 || k === 6) air(1400, 360, 0.46, 0.23, 0.054);
      if (k === 7) thud(812, 302, 0.14, 0.091);
      if (k === 8) air(236, 88, 1, 0.61);
      break;
    }
    case 'hurt':
      duck = now + 1;
      thud(287, 49, 0.56, 0.45);
      air(1290, 120, 0.75, 0.43);
      break;
    case 'step':
      air(1600, 356, 0.21, 0.119);
      air(380, 182, 0.14, 0.156);
      break;
    default:
      air(934, 232, 0.6, 0.225);
      thud(146, 66, 0.26, 0.149);
      for (let i = 0; i < 4; i++) air(3920, 883, 0.108, 0.136, 0.014 * i);
  }
}
