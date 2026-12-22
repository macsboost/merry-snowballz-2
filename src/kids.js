import {
  group,
  ball,
  box,
  cyl,
  bake,
  ink,
  gold,
  teal,
  red,
  snow,
  world,
} from './art.js';
export const rivals = [];
export function makeKids() {
  for (let i = 0; i < 5; i++) {
    let root = group(),
      torso = group(root, 0, 0.44, 0),
      head = group(torso, 0, 0.7, 0),
      coat = [red, teal, 0xffab19, 0x963af7, 0x3973ef][i],
      skin = [0xffb898, 0x9e5438, 0xdf8256, 0xffcdab, 0xa26554][i],
      trim = [gold, red, teal, 0xff6899, gold][i],
      arms = [],
      feet = [];
    let body = group(torso);
    ball(body, coat, 0, 0.22, 0, 0.65, 0.77, 0.59);
    cyl(body, trim, 0, 0.52, 0, 0.63, 0.16, 0.63);
    for (let j = 0; j < 3; j++)
      ball(body, ink, 0, 0.32 - 0.13 * j, 0.296, 0.05, 0.05, 0.05);
    bake(body);
    ball(head, skin, 0, 0.14, 0, 0.71, 0.71, 0.69);
    for (let j of [-1, 1]) {
      ball(head, ink, j * 0.119, 0.16, 0.324, 0.068, 0.106, 0.063);
      ball(head, snow, j * 0.119, 0.185, 0.357, 0.025, 0.025, 0.02, true);
      ball(head, 0xef796d, j * 0.199, 0.067, 0.287, 0.114, 0.067, 0.049);
      box(head, ink, j * 0.127, 0.245, 0.327, 0.097, 0.028, 0.034).rotation.z =
        j * 0.2;
      let a = group(torso, j * 0.29, 0.4, 0);
      arms.push(a);
      ball(a, coat, 0, -0.172, 0, 0.235, 0.48, 0.23);
      cyl(a, trim, 0, -0.32, 0, 0.22, 0.08, 0.22);
      ball(a, ink, 0, -0.444, 0, 0.237, 0.26, 0.27);
      bake(a);
      let f = group(root, j * 0.16, 0.4, 0);
      feet.push(f);
      cyl(f, ink, 0, -0.148, 0, 0.23, 0.35, 0.22);
      ball(f, trim, 0, -0.32, 0.05, 0.26, 0.2, 0.37);
      bake(f);
    }
    ball(head, ink, 0, 0.02, 0.328, 0.129, 0.052, 0.03);
    ball(head, coat, 0, 0.377, 0, 0.767, 0.58, 0.775);
    cyl(head, trim, 0, 0.334, 0, 0.82, 0.131, 0.82);
    ball(head, snow, 0.063, 0.681, 0, 0.22, 0.22, 0.22);
    bake(head);
    let hand = ball(arms[0], snow, 0, -0.56, 0, 0.24, 0.24, 0.24),
      mask = ball(head, snow, 0, 0.14, 0.31, 0.61, 0.47, 0.27);
    let bank = group();
    for (let j = -2; j <= 2; j++)
      ball(bank, snow, j * 0.29, 0, 0, 0.93, 0.98 + Math.random() * 0.31, 0.93);
    bake(bank);
    let shadow = ball(world, 0x80a1d5, 0, 0.012, 0, 1.23, 0.021, 0.67);
    rivals.push({ root, head, torso, arms, feet, hand, mask, bank, shadow, i });
  }
}
export function pose(e, t) {
  let { root, arms, feet, head, torso, hand, mask, shadow, state, x, z, y, i } =
      e,
    r = e.age / e.len,
    run = state === 'run',
    wind = state === 'aim',
    hit = state === 'hit',
    throwing = state === 'release',
    sway = Math.sin(t * 4 + i),
    stride = run ? Math.sin(t * 15) : 0;
  shadow.position.set(x, 0.012, z);
  root.position.set(x, y + 0.08 * Math.abs(stride), z);
  root.rotation.y = Math.atan2(-x, -z) + sway * 0.09;
  head.rotation.z = 0.11 * sway;
  head.rotation.x = 0.09 * Math.cos(4 * t) + 0.55 * (state === 'pack');
  torso.rotation.y = wind ? -0.87 * r : throwing ? 0.58 * (1 - r) : 0;
  torso.rotation.x = hit
    ? -1.34 * Math.sin(r * 2.1)
    : state === 'pack'
      ? 0.8
      : run
        ? 0.23
        : throwing
          ? 0.45 * (1 - r)
          : 0;
  root.rotation.z = hit
    ? (i % 2 ? 1 : -1) * r * 0.86
    : run
      ? -0.13 * Math.sign(e.to - x)
      : sway * 0.043;
  feet[0].rotation.x = stride * 0.76;
  feet[1].rotation.x = -stride * 0.76;
  arms[0].rotation.x = wind
    ? -r * 2.92
    : throwing
      ? -4.6 - r
      : hit
        ? 2.8
        : 0.3 - stride * 0.63;
  arms[1].rotation.x = wind ? 1.36 : hit ? 2.8 : 0.19 + stride * 0.63;
  arms[0].rotation.z = -0.28;
  arms[1].rotation.z = 0.32;
  mask.visible = hit;
  hand.visible = wind || state === 'pack';
}
