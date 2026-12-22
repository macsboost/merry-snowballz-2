import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (...a) => new T.Vector3(...a),
  world = new T.Scene(),
  snow = 0xe0f6ff,
  red = 0xf52846,
  ink = 0x192247,
  teal = 0x0cadb1,
  gold = 0xffcb42;
const mats = new Map(),
  cube = new T.BoxGeometry(),
  orb = new T.SphereGeometry(0.5, 16, 10),
  bead = new T.SphereGeometry(0.5, 6, 4),
  cone = new T.ConeGeometry(0.5, 1, 12),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 16);
export function group(p = world, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
function solid(geo, p, c, x, y, z, w, h, d, lit = false) {
  let k = c + ':' + lit;
  if (!mats.has(k))
    mats.set(
      k,
      new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ color: c }),
    );
  let m = new T.Mesh(geo, mats.get(k));
  p.add(m);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  return m;
}
export const box = (...a) => solid(cube, ...a),
  ball = (...a) => solid(a[5] < 0.21 ? bead : orb, ...a),
  cyl = (...a) => solid(tube, ...a),
  peak = (...a) => solid(cone, ...a);
const merged = [
  new T.MeshLambertMaterial({ vertexColors: true }),
  new T.MeshBasicMaterial({ vertexColors: true }),
];
export function bake(g) {
  g.updateWorldMatrix(true, true);
  let inv = g.matrixWorld.clone().invert(),
    a = [[], []];
  g.traverse((m) => {
    if (!m.isMesh) return;
    let q = m.geometry
        .clone()
        .applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)),
      c = m.material.color,
      b = new Float32Array(q.attributes.position.count * 3);
    for (let i = 0; i < b.length; i += 3) c.toArray(b, i);
    q.setAttribute('color', new T.BufferAttribute(b, 3));
    a[+!!m.material.isMeshBasicMaterial].push(q);
  });
  g.clear();
  a.forEach((l, i) => {
    if (l.length) g.add(new T.Mesh(mergeGeometries(l), merged[i]));
  });
  return g;
}
const glows = [];
let cv = document.createElement('canvas');
cv.width = cv.height = 64;
let ctx = cv.getContext('2d'),
  grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'white');
grad.addColorStop(0.28, '#ffffff55');
grad.addColorStop(1, '#ffffff00');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 64, 64);
let glowMap = new T.CanvasTexture(cv);
function glow(p, x, y, z, size) {
  p.updateWorldMatrix(true, false);
  glows.push(p.localToWorld(V(x, y, z)));
}
function pine(p, x, z, h, bright = false) {
  let g = group(p, x, 0, z);
  cyl(g, 0x453053, 0, h * 0.2, 0, 0.32, h * 0.4, 0.32);
  for (let i = 0; i < 4; i++) {
    let w = h * (0.53 - i * 0.085),
      y = h * (0.32 + i * 0.17);
    peak(g, 0x12536a, 0, y, 0, w, h * 0.43, w);
    peak(g, snow, 0, y + h * 0.044, 0, w * 0.94, h * 0.407, w * 0.94);
    if (bright)
      for (let j = 0; j < 7; j++) {
        let t = (j * Math.PI) / 3.5;
        ball(
          g,
          [red, gold, 0x80ffff, 0xff96cf][j % 4],
          Math.cos(t) * w * 0.48,
          y - h * 0.175,
          Math.sin(t) * w * 0.48,
          0.105,
          0.13,
          0.105,
          true,
        );
      }
  }
  if (bright) star(g, 0, h * 1.056, 0, 0.34);
}
export function star(p, x, y, z, r) {
  let g = group(p, x, y, z);
  for (let j = 0; j < 5; j++) {
    let t = j * Math.PI * 0.4;
    peak(
      g,
      0xffde52,
      Math.sin(t) * r * 0.48,
      Math.cos(t) * r * 0.48,
      0,
      r * 0.84,
      r * 1.1,
      0.24,
      true,
    ).rotation.z = -t;
  }
  return g;
}
export let roofs = [],
  houses = [],
  flakes,
  hero;
export function setup() {
  world.background = new T.Color(0x334897);
  world.fog = new T.FogExp2(0x627bdd, 0.029);
  world.add(new T.HemisphereLight(0xfff5fd, 0xa2bfff, 1.94));
  let sun = new T.DirectionalLight(0xffe1cb, 1.95);
  sun.position.set(5, 8, 6);
  world.add(sun);
  let sky = new T.Mesh(
    new T.SphereGeometry(70, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying float h; void main(){h=position.y/70.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.47,.48,.86),vec3(.035,.068,.245),smoothstep(-.1,.45,h)),1.);}',
    }),
  );
  world.add(sky);
  let s = group();
  box(s, 0xb4d8ff, 0, -0.21, 0, 80, 0.4, 80);
  ball(s, 0xfff5ce, 9, 12, -36, 4, 4, 4, true);
  for (let i = 0; i < 32; i++) {
    let t = i * 0.19635;
    pine(s, Math.sin(t) * 24, Math.cos(t) * 24, 6 + Math.random() * 10);
  }
  for (let j of [-1, 1])
    for (let i = 0; i < 6; i++)
      pine(
        s,
        j * (10 + Math.random() * 3),
        -13 + i * 4,
        5 + Math.random() * 4,
        true,
      );
  for (let i = 0; i < 3; i++) {
    let x = (i - 1) * 6.45,
      z = i === 1 ? -12 : -10,
      h = i === 1 ? 4.75 : 4.05,
      g = group(s, x, 0, z),
      wall = [0xb04156, 0x307597, 0x92528a][i];
    box(g, wall, 0, h / 2, 0, 6, h, 4.8);
    for (let u of [-1, 1]) {
      box(g, 0xf5c5a3, u * 2.87, h / 2, 2.41, 0.17, h, 0.16);
      for (let v of [1.2, h - 0.84]) {
        box(g, ink, u * 1.87, v, 2.43, 1.36, 1.36, 0.12);
        box(g, 0xffc263, u * 1.87, v, 2.52, 1.16, 1.17, 0.1, true);
        for (let a of [0, 1])
          box(
            g,
            0xb36147,
            u * 1.87,
            v,
            2.61,
            a ? 1.25 : 0.07,
            a ? 0.07 : 1.25,
            0.04,
          );
        ball(g, snow, u * 1.87, v - 0.68, 2.63, 1.6, 0.2, 0.41);
        glow(g, u * 1.87, v, 2.75, 2);
      }
    }
    box(g, ink, 0, 1.22, 2.45, 1.55, 2.45, 0.2);
    box(g, 0x297368, 0, 1.2, 2.57, 1.33, 2.37, 0.14);
    for (let j of [-1, 1]) {
      box(g, 0xf1c8ae, j * 0.82, 1.2, 2.59, 0.094, 2.43, 0.13);
      for (let v of [1.2, h - 0.84])
        for (let edge of [-1, 1]) {
          let sh = j * 1.87 + edge * 0.794;
          box(g, 0x26395d, sh, v, 2.52, 0.215, 1.27, 0.13);
          for (let i = 0; i < 6; i++)
            box(g, 0x456490, sh, v - 0.51 + 0.19 * i, 2.61, 0.18, 0.055, 0.06);
        }
      box(g, 0x293965, j * 0.97, 2.56, 2.64, 0.06, 0.67, 0.16);
      box(g, 0xffdf90, j * 0.97, 2.52, 2.73, 0.17, 0.31, 0.17, true);
    }
    box(g, snow, 0, 2.62, 2.7, 1.84, 0.17, 0.48);
    for (let j = 0; j < 12; j++) {
      let t = (j * Math.PI) / 6;
      ball(
        g,
        j % 3 ? 0x0e8662 : red,
        Math.cos(t) * 0.43,
        1.74 + Math.sin(t) * 0.43,
        2.73,
        0.23,
        0.24,
        0.18,
      );
    }
    box(g, 0x503258, 0, h + 0.73, 0, 6.35, 0.38, 5.95).rotation.x = 0.39;
    box(g, snow, 0, h + 1.04, 0, 6.48, 0.42, 5.98).rotation.x = 0.39;
    box(g, 0x893747, 1.76, h + 2, -1, 0.8, 2, 0.82);
    box(g, snow, 1.76, h + 3, -1, 1.04, 0.26, 1.02);
    let cap = group(world, x, h, z + 2.9);
    for (let j = 0; j < 19; j++) {
      let a = (j - 9) * 0.335;
      ball(cap, snow, a, 0, 0, 0.73, 0.48 + 0.24 * Math.random(), 0.88);
      box(g, j % 2 ? red : 0xffedde, a, h - 0.46, 2.87, 0.34, 0.19, 0.16);
      ball(
        g,
        [gold, red, 0x77ffff, 0xff95e6][j % 4],
        a,
        h - 0.68 + 0.1 * Math.cos(j),
        2.9,
        0.14,
        0.18,
        0.14,
        true,
      );
    }
    roofs.push({ obj: bake(cap), x, y: h, z: z + 2.9 });
    let mark = group(world, x, 1.75, z + 2.98);
    star(mark, 0, 0, 0, 0.53);
    bake(mark);
    let lamp = ball(world, 0xffef86, x, 2.82, z + 2.6, 0.7, 0.7, 0.1, true);
    lamp.visible = false;
    houses.push({ x, z: z + 2.98, mark, lamp });
    for (let a = 0; a < 8; a++)
      ball(g, snow, Math.random() * 6 - 3, 0, 2.85, 1.7, 0.65, 1);
  }
  for (let x of [-8.4, 8.4]) {
    pine(s, x, -4, 6, true);
    cyl(s, ink, x * 0.79, 1.6, -4, 0.12, 3.2, 0.12);
    box(s, 0xffdf96, x * 0.79, 3.42, -4, 0.45, 0.64, 0.45, true);
    peak(s, ink, x * 0.79, 3.93, -4, 0.95, 0.45, 0.95);
    glow(s, x * 0.79, 3.42, -3.8, 2);
    for (let j = 0; j < 23; j++) {
      let z = -6 + j * 0.52;
      box(s, 0x925963, x * 0.89, 0.58, z, 0.14, 1.2, 0.42);
      ball(s, snow, x * 0.89, 1.19, z, 0.45, 0.35, 0.64);
    }
  }
  for (let j = 0; j < 48; j++) {
    let t = j / 47;
    ball(
      s,
      [red, gold, 0x3cffff, 0xffb5e4][j % 4],
      (t - 0.5) * 18,
      6.8 - 2 * Math.sin(t * Math.PI),
      -6,
      0.13,
      0.19,
      0.13,
      true,
    );
    box(
      s,
      ink,
      (t - 0.5) * 18,
      6.98 - 2 * Math.sin(t * Math.PI),
      -6,
      0.41,
      0.035,
      0.035,
    ).rotation.z = -0.34 * Math.cos(t * Math.PI);
  }
  for (let j of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      let x = j * (2.86 + 0.27 * Math.sin(i * 0.54)),
        z = i * 0.59 - 4.8;
      ball(s, 0x9ec5f3, x, 0.003, z, 0.41, 0.012, 0.63);
      ball(s, 0xd6edff, x + 0.07, 0.006, z, 0.37, 0.018, 0.54);
    }
    for (let i = 0; i < 9; i++)
      ball(
        s,
        snow,
        j * (5.9 + Math.random()),
        0.02,
        i * 0.83 - 5,
        2.2,
        0.8 + Math.random() * 0.43,
        1.8,
      );
  }
  for (let i = 0; i < 220; i++) {
    let x = Math.random() * 13 - 6.5,
      z = Math.random() * 10 - 5;
    ball(s, i % 2 ? 0xd7f4ff : 0xa0c2fa, x, 0.006, z, 0.066, 0.015, 0.046);
  }
  bake(s);
  world.add(
    new T.Points(
      new T.BufferGeometry().setFromPoints(glows),
      new T.PointsMaterial({
        size: 2.9,
        color: 0xff9c42,
        transparent: true,
        map: glowMap,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  flakes = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 1350 }, () =>
        V(Math.random() * 34 - 17, Math.random() * 17, Math.random() * 29 - 20),
      ),
    ),
    new T.PointsMaterial({
      size: 0.078,
      map: glowMap,
      transparent: true,
      opacity: 0.97,
      depthWrite: false,
    }),
  );
  world.add(flakes);
  hero = group();
  let body = group(hero);
  ball(body, snow, 0, 0.61, 0, 1.75, 1.67, 1.62);
  ball(body, snow, 0, 1.87, 0, 1.4, 1.3, 1.36);
  for (let i = -1; i <= 1; i++)
    ball(body, ink, 0, 0.72 + i * 0.29, 0.81 - i * i * 0.05, 0.14, 0.14, 0.12);
  for (let i of [-1, 1]) {
    ball(body, ink, i * 0.246, 1.99, 0.637, 0.115, 0.155, 0.1);
    ball(body, 0xff9c99, i * 0.394, 1.84, 0.552, 0.21, 0.13, 0.09);
    let arm = group(body, i * 0.66, 0.94, 0);
    arm.rotation.z = -i * 1.05;
    cyl(arm, 0x763c30, 0, 0.41, 0, 0.1, 0.87, 0.1);
    ball(arm, red, 0, 0.94, 0, 0.41, 0.56, 0.39);
    cyl(arm, snow, 0, 0.73, 0, 0.41, 0.14, 0.41);
    ball(arm, red, -i * 0.18, 0.94, 0.12, 0.21, 0.31, 0.25);
  }
  peak(body, 0xff8428, 0, 1.87, 0.91, 0.26, 0.65, 0.26).rotation.x = 1.5;
  for (let i = -3; i <= 3; i++)
    ball(
      body,
      ink,
      i * 0.078,
      1.598 + 0.009 * i * i,
      0.613,
      0.052,
      0.052,
      0.055,
    );
  let hat = group(body, 0, 2.3, 0);
  hat.rotation.z = -0.18;
  ball(hat, red, 0, 0.09, 0, 1.27, 1.13, 1.27);
  cyl(hat, red, 0, 0, 0, 1.42, 0.23, 1.42);
  cyl(hat, 0xffcf43, 0, 0.17, 0, 1.27, 0.08, 1.27);
  ball(hat, snow, 0.12, 0.69, 0, 0.45, 0.45, 0.45);
  cyl(body, teal, 0, 1.36, 0, 1.37, 0.29, 1.37);
  for (let i = 0; i < 7; i++)
    box(
      body,
      i % 2 ? 0x1c6893 : teal,
      0.32 + i * 0.048,
      1.33 - i * 0.124,
      0.69,
      0.34,
      0.15,
      0.19,
    ).rotation.z = 0.27;
  bake(body);
  hero.rotation.y = -0.35;
}
