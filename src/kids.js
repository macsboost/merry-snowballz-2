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
  shade,
} from './art.js';
export const rivals = [];
export function makeKids() {
  for (let i = 0; i < 5; i++) {
    let root = group(),
      torso = group(root, 0, 0.43, 0),
      head = group(torso, 0, 0.74, 0),
      arms = [],
      feet = [];
    let skin = [0xffad78, 0xb56443, 0xf7945e, 0xffc28b, 0x995035][i],
      coat = [red, 0x7942cb, 0xff9014, teal, 0x2460de][i],
      scarf = [gold, 0xf9497a, teal, red, 0x82dc91][i],
      hair = [0x5e2118, 0x30162b, 0x7c3618, 0xe6a239, 0x231626][i];
    let body = group(torso);
    for (let j = 0; j < 4; j++)
      ball(body, coat, 0, 0.014 + j * 0.136, 0, 0.659 - j * 0.014, 0.34, 0.591);
    box(body, ink, 0, 0.24, 0.297, 0.026, 0.5, 0.026);
    for (let j = 0; j < 3; j++)
      ball(body, gold, 0, 0.055 + j * 0.128, 0.316, 0.041, 0.041, 0.032, true);
    ball(body, scarf, 0, 0.49, 0, 0.79, 0.27, 0.73);
    for (let j = 0; j < 5; j++)
      box(
        body,
        j % 2 ? scarf : 0xffefc3,
        0.23 + j * 0.016,
        0.46 - 0.068 * j,
        0.309,
        0.147,
        0.077,
        0.09,
      ).rotation.z = 0.22;
    bake(body);
    ball(head, hair, 0, 0.132, -0.056, 0.865, 0.794, 0.788);
    ball(head, skin, 0, 0.109, 0.07, 0.772, 0.697, 0.71);
    for (let j of [-1, 1]) {
      ball(head, skin, j * 0.365, 0.092, 0.054, 0.148, 0.203, 0.144);
      ball(head, 0xf17463, j * 0.205, 0.044, 0.356, 0.13, 0.075, 0.045);
      ball(head, snow, j * 0.133, 0.139, 0.391, 0.146, 0.166, 0.069);
      ball(head, hair, j * 0.125, 0.133, 0.425, 0.099, 0.126, 0.035);
      ball(head, ink, j * 0.123, 0.136, 0.44, 0.068, 0.092, 0.031);
      ball(
        head,
        snow,
        j * 0.123 - 0.013,
        0.162,
        0.458,
        0.032,
        0.034,
        0.02,
        true,
      );
      for (let k = 0; k < 3; k++)
        ball(
          head,
          0xb05442,
          j * (0.165 + k * 0.032),
          0.049 + 0.011 * (k % 2),
          0.383,
          0.012,
          0.015,
          0.012,
        );
      ball(
        head,
        hair,
        j * 0.138,
        0.246,
        0.393,
        0.162,
        0.047,
        0.041,
      ).rotation.z = j * (i % 2 ? 0.29 : -0.09);
      for (let k = 0; k < 3; k++)
        ball(
          head,
          hair,
          j * (0.282 + 0.042 * k),
          0.302 - k * 0.079,
          0.257 - k * 0.022,
          0.162,
          0.162,
          0.179,
        );
      let a = group(torso, j * 0.281, 0.416, 0);
      arms.push(a);
      for (let k = 0; k < 3; k++)
        ball(a, coat, j * 0.025, -0.077 - k * 0.11, 0, 0.247, 0.25, 0.258);
      cyl(a, scarf, j * 0.025, -0.339, 0, 0.239, 0.075, 0.24);
      ball(a, ink, j * 0.025, -0.465, 0, 0.223, 0.262, 0.24);
      ball(a, ink, -j * 0.072, -0.425, 0.056, 0.128, 0.158, 0.138);
      bake(a);
      let leg = group(root, j * 0.161, 0.414, 0);
      feet.push(leg);
      cyl(leg, ink, 0, -0.132, 0, 0.215, 0.35, 0.22);
      cyl(leg, scarf, 0, -0.21, 0, 0.258, 0.074, 0.26);
      ball(leg, 0x492c39, 0, -0.32, 0.066, 0.255, 0.19, 0.392);
      bake(leg);
    }
    ball(head, skin, 0, 0.061, 0.43, 0.079, 0.068, 0.059);
    ball(head, 0x631b35, 0, -0.012, 0.396, 0.164, 0.077, 0.042);
    ball(head, snow, 0, 0.002, 0.416, 0.109, 0.026, 0.011);
    let hat = group(head, 0, 0.355, -0.012);
    hat.rotation.z = (i - 2) * 0.064;
    ball(hat, coat, 0, 0.048, 0, 0.921, 0.699, 0.904);
    cyl(hat, coat, 0, 0.006, 0, 0.928, 0.146, 0.934);
    for (let j = 0; j < 30; j++) {
      let a = (j * Math.PI) / 15;
      let stitch = box(
        hat,
        i % 2 ? scarf : snow,
        0.458 * Math.sin(a),
        0.021,
        0.463 * Math.cos(a),
        0.043,
        0.084,
        0.024,
      );
      stitch.rotation.order = 'YXZ';
      stitch.rotation.y = a;
      stitch.rotation.z = j % 2 ? 0.75 : -0.75;
    }
    for (let j of [-1, 1])
      if (i === 0 || i === 3) {
        for (let [color, d, z] of [
          [gold, 0.316, 0.395],
          [ink, 0.269, 0.428],
          [0x0d7ab0, 0.229, 0.451],
        ]) {
          let m = ball(hat, color, j * 0.155, 0.166, z, d, d * 0.78, 0.106);
          m.rotation.z = 0.15 * j;
        }
        ball(
          hat,
          0xa4fbff,
          j * 0.16,
          0.194,
          0.501,
          0.096,
          0.043,
          0.016,
          true,
        ).rotation.z = 0.42;
      }
    if (i === 2)
      for (let j of [-1, 1])
        ball(hat, coat, 0.338 * j, 0.311, 0.01, 0.22, 0.39, 0.204).rotation.z =
          -j * 0.4;
    else
      ball(
        hat,
        i === 4 ? scarf : snow,
        0.047,
        0.427,
        0.013,
        0.249,
        0.256,
        0.248,
      );
    bake(head);
    let hand = ball(arms[0], snow, 0, -0.565, 0, 0.256, 0.256, 0.256),
      mask = ball(head, snow, 0, 0.138, 0.438, 0.637, 0.524, 0.216);
    let bank = group();
    ball(bank, 0x8ba9dc, 0, 0.07, 0, 2.12, 0.95, 1.06);
    for (let j = -2; j <= 2; j++)
      ball(
        bank,
        snow,
        0.263 * j,
        0.192 - 0.028 * Math.abs(j),
        0.012,
        1.081,
        0.675 + 0.08 * Math.cos(j * 5 + i),
        0.998,
      );
    bake(bank);
    let shadow = shade(world, 2.41, 1.12);
    rivals.push({ root, torso, head, arms, feet, hand, mask, bank, shadow, i });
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
  head.rotation.z = 0.09 * sway;
  head.rotation.x = 0.09 * Math.cos(4 * t) + 0.55 * (state === 'pack');
  torso.rotation.y = wind ? 0.44 * r : throwing ? 0.58 * (1 - r) : 0;
  torso.rotation.x = hit
    ? -1.34 * Math.sin(r * 2.1)
    : state === 'pack'
      ? 0.51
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
  arms[0].rotation.z = wind ? -0.74 : -0.29;
  arms[1].rotation.z = 0.32;
  mask.visible = hit;
  hand.visible = wind || state === 'pack';
}
