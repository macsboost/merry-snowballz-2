let ac,
  bus = {},
  noise,
  beat = 0,
  next = 0,
  duck = 0;
export function audio() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    let lim = ac.createDynamicsCompressor();
    lim.connect(ac.destination);
    for (let name of ['music', 'wind', 'effects', 'voices']) {
      let input = document.getElementById(name),
        g = (bus[name] = ac.createGain());
      g.connect(lim);
      (input.oninput = () =>
        g.gain.setTargetAtTime(input.value * 0.006, ac.currentTime, 0.02))();
    }
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    let b = noise.getChannelData(0);
    for (let j = 0; j < b.length; j++) b[j] = 2 * Math.random() - 1;
    let src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      g = ac.createGain();
    src.buffer = noise;
    src.loop = true;
    filter.frequency.value = 370;
    g.gain.value = 0.23;
    src.connect(filter).connect(g).connect(bus.wind);
    src.start();
  }
  ac.resume().catch(() => {});
}
export function hush() {
  ac?.suspend().catch(() => {});
}
function tone(out, hz, vol, len, shape = 'sine', end = hz, delay = 0) {
  let t = ac.currentTime + delay,
    g = ac.createGain(),
    src;
  if (shape === 'noise') {
    src = ac.createBufferSource();
    src.buffer = noise;
    let f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.frequency.exponentialRampToValueAtTime(end, t + len);
    src.connect(f).connect(g);
  } else {
    src = ac.createOscillator();
    src.type = shape;
    src.frequency.value = hz;
    src.frequency.exponentialRampToValueAtTime(end, t + len);
    src.connect(g);
  }
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(out);
  src.start(t);
  src.stop(t + len + 0.01);
}
export function fx(type, pos, pitch = 1) {
  if (!ac) return;
  let g = bus.effects;
  if (pos) {
    let p = ac.createPanner();
    p.panningModel = 'HRTF';
    p.refDistance = 4;
    p.rolloffFactor = 0.6;
    p.setPosition(pos.x, pos.y, pos.z);
    p.connect(type === 'voice' ? bus.voices : g);
    g = p;
  }
  let k = pitch * (0.94 + Math.random() * 0.12);
  switch (type) {
    case 'voice':
      for (let i = 0; i < 2; i++)
        tone(g, (425 + i * 80) * k, 0.16, 0.23, 'triangle', 315 * k, i * 0.13);
      break;
    case 'gift':
    case 'win':
    case 'unlock':
      [523, 659, 784, 1047, 1318]
        .slice(0, type === 'win' ? 5 : 3)
        .forEach((f, i) => tone(g, f, 0.34, 0.78, 'sine', f, i * 0.084));
      break;
    case 'pack':
      tone(g, 3300, 0.37, 0.4, 'noise', 410);
      break;
    case 'incoming':
      duck = ac.currentTime + 0.7;
      tone(g, 590, 0.21, 0.46, 'sine', 215);
      tone(g, 3800, 0.28, 0.49, 'noise', 740);
      break;
    case 'parry':
    case 'block':
      tone(g, 260, 0.57, 0.27, 'triangle', 78);
      tone(g, 860, 0.57, 0.19, 'noise', 153);
      if (type === 'parry') tone(g, 1410, 0.33, 0.55);
      break;
    case 'slide':
      for (let i = 0; i < 7; i++) {
        tone(g, 900 - i * 104, 0.84, 0.86, 'noise', 100, i * 0.115);
        tone(g, 101, 0.21, 0.59, 'sine', 44, i * 0.13);
      }
      break;
    case 'fire':
      tone(g, 530 * k, 0.27, 0.13, 'triangle', 103 * k);
      tone(g, 2900 * k, 0.52, 0.2, 'noise', 406);
      break;
    case 'throw':
      tone(g, 840, 0.34, 0.32, 'noise', 3170);
      break;
    case 'hurt':
      duck = ac.currentTime + 1;
      tone(g, 350, 0.31, 0.43, 'triangle', 84);
    default:
      tone(g, 145 * k, 0.48, 0.23, 'sine', 49);
      tone(g, 1800, 0.63, 0.35, 'noise', 360);
      break;
  }
}
const motif = [
  76, 79, 83, 81, 79, 0, 76, 74, 72, 0, 67, 72, 76, 0, 74, 0, 77, 81, 84, 83,
  81, 0, 79, 77, 76, 74, 72, 71, 69, 0, 71, 74,
];
export function music(camera, w, danger) {
  if (!ac || ac.state !== 'running') return;
  let p = camera.position,
    d = camera.getWorldDirection(camera.position.clone()),
    l = ac.listener;
  l.setPosition(p.x, p.y, p.z);
  l.setOrientation(d.x, d.y, d.z, 0, 1, 0);
  if (next < ac.currentTime) next = ac.currentTime;
  while (next < ac.currentTime + 0.09) {
    let m = beat % 32,
      n = motif[m],
      b = [48, 45, 41, 43][m >> 3],
      v = next < duck ? 0.32 : 1,
      dt = next - ac.currentTime;
    function note(n, a, h, type = 'sine') {
      let f = 440 * 2 ** ((n - 69) / 12);
      tone(bus.music, f, a * v, h, type, f, dt);
    }
    if (n) {
      note(n, 0.16, 0.47);
      note(n + 12, 0.05, 0.31);
      note(n + 19, 0.022, 0.16);
    }
    if (!(m % 4)) note(b, 0.17, 0.51, 'triangle');
    if (m % 4 === 2) {
      note(b + 19, 0.064, 0.2, 'triangle');
      tone(bus.music, 7900, 0.16 * v, 0.145, 'noise', 5100, dt);
    }
    if (w > 2 && m % 2)
      note(b + 12 + [0, 7, 12, 7][(m >> 1) & 3], 0.067, 0.18, 'triangle');
    if (w > 5 || danger) tone(bus.music, 180, 0.12 * v, 0.18, 'sine', 70, dt);
    next += 30 / (112 + w * 3 + (danger ? 12 : 0));
    beat++;
  }
}
