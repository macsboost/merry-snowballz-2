import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (...a) => new T.Vector3(...a),
  world = new T.Scene(),
  snow = 0xe6f6ff,
  red = 0xef173c,
  ink = 0x192247,
  teal = 0x008da4,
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
  ball = (...a) => solid(a[5] < 0.135 ? bead : orb, ...a),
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
export const houses = [],
  roofs = [],
  hero = group();
export let flakes;
let seed = 478;
function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pi = Math.PI,
  cream = 0xffecd4,
  honey = 0xffb645,
  wood = 0x452435,
  spruce = 0x054442;
function texture(w, h, draw) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  draw(surface.getContext('2d'), w, h);
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const radial = texture(64, 64, (c) => {
  let g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let [x, v] of [
    [0, 1],
    [0.15, 0.59],
    [0.4, 0.22],
    [1, 0],
  ])
    g.addColorStop(x, 'rgba(255,255,255,' + v + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
let lights = [],
  tiny = [];
function sparkle(p, x, y, z, size = 1) {
  p.updateWorldMatrix(true, false);
  (size > 1 ? lights : tiny).push(p.localToWorld(V(x, y, z)));
}
function halos(points, size, color, opacity) {
  let p = new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.PointsMaterial({
      color,
      map: radial,
      size,
      blending: T.AdditiveBlending,
      opacity,
      transparent: true,
      depthWrite: false,
    }),
  );
  world.add(p);
}
export function shade(p, w, h) {
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: radial,
      color: 0x162654,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
    }),
  );
  p.add(o);
  o.rotation.x = -pi / 2;
  return o;
}
function lamp(g, x, y, z, j = 0) {
  ball(
    g,
    [0xffdb7a, 0xff6271, 0xffefa1, 0x83fff4, 0xffc04a][j % 5],
    x,
    y,
    z,
    0.095,
    0.132,
    0.095,
    true,
  );
  sparkle(g, x, y, z + 0.076);
}
function pine(g, x, z, h, ornaments) {
  let tree = group(g, x, 0, z);
  cyl(tree, wood, 0, h * 0.22, 0, 0.22, h * 0.44, 0.22);
  for (let j = 0; j < 5; j++) {
    const w = h * (0.56 - 0.09 * j),
      y = (0.29 + j * 0.15) * h;
    peak(tree, 0x0a4f5b, 0, y, 0, w, h * 0.39, w);
    peak(tree, 0xc9e7ff, 0, y + 0.054 * h, 0, w * 0.89, 0.376 * h, w * 0.89);
    if (ornaments)
      for (let i = 0; i < 10; i++) {
        let a = (2 * pi * (i + 0.28 * j)) / 10;
        lamp(
          tree,
          Math.sin(a) * w * 0.494,
          y - 0.16 * h,
          Math.cos(a) * w * 0.494,
          i + j,
        );
      }
  }
  if (ornaments) star(tree, 0, h * 1.06, 0, 0.29);
}
export function star(p, x, y, z, r) {
  let groupStar = group(p, x, y, z);
  for (let i = 0; i < 5; i++) {
    let t = (i * 2 * pi) / 5;
    peak(
      groupStar,
      0xffde54,
      Math.sin(t) * r * 0.47,
      Math.cos(t) * r * 0.47,
      0,
      r * 0.85,
      r * 1.08,
      0.14,
      true,
    ).rotation.z = -t;
  }
  ball(groupStar, 0xfff499, 0, 0, 0.047, r * 0.51, r * 0.51, 0.09, true);
  return groupStar;
}
function sky() {
  const dome = new T.Mesh(
    new T.SphereGeometry(75, 40, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 w;void main(){
 vec3 d=normalize(w);float y=max(0.,d.y);
 vec3 c=mix(vec3(.40,.42,.76),vec3(.038,.085,.26),smoothstep(.0,.46,y));
 float a=y-.38-.1*sin(6.*d.x+1.8)-.1*cos(8.*d.z);
 c+=vec3(.01,.23,.24)*exp(-22.*abs(a))*(.7+.25*sin(60.*d.x));
 float m=length(d-normalize(vec3(.77,.59,-1.)));
 c+=vec3(.3,.42,.58)*exp(-9.*m)+vec3(.8,.8,.65)*(1.-smoothstep(.058,.061,m));
 gl_FragColor=vec4(c,1.);}`,
    }),
  );
  world.add(dome);
  let stars = Array.from({ length: 2400 }, () =>
    V(rnd() - 0.5, rnd() * 0.8, rnd() - 0.5).setLength(54),
  );
  world.add(
    new T.Points(
      new T.BufferGeometry().setFromPoints(stars),
      new T.PointsMaterial({ color: 0xfff4ca, size: 0.137, fog: false }),
    ),
  );
}
function snowfield() {
  const map = texture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#b5d0ff';
    c.fillRect(0, 0, w, h);
    function spot(x, z, r, color) {
      let u = 512 + x * 32,
        v = 512 + z * 32,
        g = c.createRadialGradient(u, v, 0, u, v, r * 32);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      c.fillStyle = g;
      c.fillRect(u - r * 32, v - r * 32, r * 64, r * 64);
    }
    for (let i = 0; i < 200; i++)
      spot(rnd() * 24 - 12, rnd() * 24 - 12, 1 + rnd() * 3, '#cbe7ff36');
    for (let x of [-6.45, 0, 6.45]) {
      spot(x, -7, 4.5, '#384e9aaf');
      for (let j of [-1, 1])
        spot(x + j * 1.78, x ? -5.96 : -7.6, 2.85, '#ffc896d9');
    }
    for (let j of [-1, 1]) {
      spot(5.68 * j, -3.3, 3.2, '#ffceb8ed');
      for (let i = 0; i < 32; i++) {
        let u = 512 + j * (87 + 18 * Math.sin(i * 0.21)) + (i % 2) * 9,
          v = 255 + i * 14;
        c.beginPath();
        c.ellipse(u, v, 2.6, 5, 0.13 * j, 0, pi * 2);
        c.fillStyle = '#4259896b';
        c.fill();
        c.strokeStyle = '#ffffff88';
        c.stroke();
      }
    }
    for (let i = 0; i < 110000; i++) {
      c.fillStyle = i % 3 ? '#1834731b' : '#efffff40';
      c.fillRect(rnd() * w, rnd() * h, 1, 1);
    }
  });
  const field = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.MeshBasicMaterial({ map }),
  );
  field.rotation.x = -pi / 2;
  world.add(field);
}
function house(p, i) {
  let x = (i - 1) * 6.45,
    z = i === 1 ? -9.02 : -7.02,
    H = i === 1 ? 4.75 : 4.05;
  let g = group(p, x, 0, z),
    wall = [0xb33548, 0x16737a, 0x655086][i],
    trim = [0xffcf90, 0xfde3c0, 0xffccac][i];
  box(g, wall, 0, H / 2, -2.58, 6, H, 4.1);
  for (let j = 1; j * 0.24 < H; j++)
    box(g, wall, 0, 0.24 * j, -0.49, 5.92, 0.053, 0.105).rotation.x = 0.41;
  // Steep timber gable with a lit round attic window
  let rise = i === 1 ? 2.02 : 1.43;
  for (let n = 0; n < 14; n++)
    box(
      g,
      wall,
      0,
      H + (rise * n) / 14,
      -2.31,
      6.04 * (1 - n / 14),
      rise / 13,
      3.68,
    );
  for (let side of [-1, 1]) {
    let a = -side * Math.atan(rise / 3),
      y = H + rise * 0.5;
    for (let [off, height, c] of [
      [0, 0.3, wood],
      [0.24, 0.24, snow],
    ]) {
      let part = box(
        g,
        c,
        side * 1.56,
        y + off,
        -2.36,
        Math.hypot(3.46, rise * 1.13),
        height,
        4.76,
      );
      part.rotation.z = a;
    }
    box(
      g,
      cream,
      side * 1.56,
      y,
      0.065,
      Math.hypot(3.46, rise * 1.13),
      0.096,
      0.096,
    ).rotation.z = a;
    for (let n = 0; n < 14; n++) {
      let u = (n + 0.5) / 14;
      lamp(g, side * u * 3.09, H + rise * (1 - u) - 0.17, 0.14, n + 1);
    }
    box(g, trim, side * 2.89, H / 2, -0.42, 0.14, H, 0.24);
    box(g, wood, side * 0.82, 1.36, -0.17, 0.18, 2.72, 0.45);
    for (let n = 0; n < 5; n++)
      box(
        g,
        cream,
        side * 0.82,
        0.32 + n * 0.48,
        0.068,
        0.19,
        0.129,
        0.042,
      ).rotation.z = -0.32;
    for (let v of [1.28, 2.94 + (H - 4) * 0.37]) {
      let u = side * 1.85;
      box(g, wood, u, v, -0.36, 1.47, 1.35, 0.21);
      box(g, trim, u, v, -0.23, 1.33, 1.21, 0.1);
      box(g, 0xffb355, u, v, -0.16, 1.16, 1.052, 0.11, true);
      box(g, 0xffe495, u, v - 0.21, -0.088, 1.12, 0.55, 0.03, true);
      for (let a of [-0.25, 0.25])
        box(g, wood, u + a, v, -0.045, 0.05, 1.05, 0.05);
      box(g, wood, u, v + 0.08, -0.05, 1.17, 0.06, 0.05);
      box(g, wood, u, v - 0.66, -0.07, 1.55, 0.13, 0.41);
      ball(g, snow, u, v - 0.59, 0.01, 1.56, 0.17, 0.43);
      sparkle(g, u, v, 0.14, 2);
    }
  }
  cyl(g, cream, 0, H + rise * 0.39, -0.36, 0.91, 0.23, 0.91).rotation.x =
    pi / 2;
  cyl(
    g,
    0xffcb74,
    0,
    H + rise * 0.39,
    -0.22,
    0.71,
    0.18,
    0.71,
    true,
  ).rotation.x = pi / 2;
  for (let a of [0, pi / 2])
    box(g, wood, 0, H + rise * 0.39, -0.1, 0.063, 0.75, 0.1).rotation.z = a;
  sparkle(g, 0, H + rise * 0.39, 0.06, 2);
  box(g, wood, 0, 1.28, -0.36, 1.63, 2.56, 0.4);
  box(g, 0x0b434f, 0, 1.16, -0.128, 1.29, 2.32, 0.11);
  for (let a of [-1, 1])
    box(g, teal, a * 0.275, 0.536, -0.048, 0.417, 0.66, 0.06);
  box(g, snow, 0, 0.11, 0.075, 1.94, 0.22, 0.7);
  box(g, wood, 0, 2.64, -0.09, 2.01, 0.19, 0.76);
  ball(g, snow, 0, 2.77, -0.09, 2.2, 0.23, 0.87);
  for (let j = 0; j < 18; j++) {
    let a = (j * pi) / 9;
    ball(
      g,
      j % 5 ? spruce : red,
      0.505 * Math.sin(a),
      1.72 + 0.505 * Math.cos(a),
      -0.014,
      0.23,
      0.223,
      0.174,
    );
  }
  for (let j = 0; j < 34; j++) {
    let u = j / 33;
    ball(
      g,
      spruce,
      u * 6 - 3,
      H - 0.35 - 0.17 * Math.abs(Math.sin(3 * pi * u)),
      0.012,
      0.314,
      0.274,
      0.235,
    );
    lamp(
      g,
      u * 6 - 3,
      H - 0.44 - 0.17 * Math.abs(Math.sin(3 * pi * u)),
      0.18,
      j,
    );
  }
  box(g, 0x913241, 1.96, H + rise * 0.66, -1.3, 0.67, 2, 0.75);
  box(g, snow, 1.96, H + rise * 0.66 + 1, -1.3, 0.86, 0.24, 0.94);
  let cap = group(world, x, H, z - 0.08);
  box(cap, 0x9f2545, 0, -0.182, 0, 6.25, 0.2, 0.58);
  for (let j = 0; j < 22; j++) {
    let u = (j - 10.5) * 0.28;
    box(cap, j % 2 ? cream : red, u, -0.18, 0.3, 0.287, 0.21, 0.058);
    ball(cap, snow, u, 0.024, 0, 0.698, 0.33 + rnd() * 0.258, 0.775);
    if (j % 2)
      peak(
        cap,
        0xc2ebff,
        u,
        -0.257,
        0.31,
        0.111,
        0.165 + rnd() * 0.279,
        0.1,
      ).rotation.z = pi;
  }
  roofs.push({ obj: bake(cap), x, y: H, z: z - 0.08 });
  const mark = group(world, x, 1.75, z);
  star(mark, 0, 0, 0.19, 0.46);
  bake(mark);
  const on = group(world, x, 1.75, z);
  for (let j = 0; j < 14; j++) {
    let a = (j * pi) / 7;
    ball(
      on,
      0xffffad,
      0.5 * Math.sin(a),
      0.5 * Math.cos(a),
      0.164,
      0.125,
      0.125,
      0.125,
      true,
    );
  }
  box(on, 0x85ffda, -0.12, -0.08, 0.177, 0.11, 0.31, 0.16, true).rotation.z =
    0.75;
  box(on, 0x85ffda, 0.103, 0.03, 0.177, 0.108, 0.56, 0.16, true).rotation.z =
    -0.65;
  bake(on);
  on.visible = false;
  houses.push({ x, z, mark, lamp: on });
  for (let j of [-1, 1]) ball(g, snow, 2.52 * j, 0, 0.122, 2.49, 0.83, 1.14);
}
export function setup() {
  world.background = new T.Color(0x15224e);
  world.fog = new T.FogExp2(0x435889, 0.024);
  world.add(new T.HemisphereLight(0xf3faff, 0x9792d4, 1.61));
  for (let [color, power, x, y, z] of [
    [0xffe4c9, 2.07, -5, 7, 4],
    [0x76aaff, 2.25, 1, 5, -6],
  ]) {
    let light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    world.add(light);
  }
  sky();
  snowfield();
  const land = group();
  for (let j = 0; j < 30; j++) {
    let a = (j * pi) / 15;
    pine(land, Math.sin(a) * 14, Math.cos(a) * 14, 6 + 7 * rnd(), false);
  }
  for (let i = 0; i < 3; i++) house(land, i);
  for (let side of [-1, 1]) {
    pine(land, side * 7.83, -5.89, 5.65, true);
    pine(land, side * 8.52, 0.17, 7.1, true);
    for (let j = 0; j < 25; j++) {
      let x = side * 6.43,
        z = -4 + j * 0.48;
      box(land, wood, x, 0.54, z, 0.125, 1.06, 0.39);
      ball(land, snow, x, 1.07, z, 0.33, 0.24, 0.56);
      if (j % 3 === 1) ball(land, snow, x - 0.28 * side, 0, z, 1.32, 0.91, 1.9);
    }
    let l = group(land, side * 5.76, 0, -3.97);
    cyl(l, ink, 0, 1.48, 0, 0.125, 2.96, 0.125);
    cyl(l, wood, 0, 0.27, 0, 0.33, 0.54, 0.33);
    cyl(l, gold, 0, 2.73, 0, 0.57, 0.13, 0.57);
    box(l, 0xffde8a, 0, 3.09, 0, 0.398, 0.66, 0.398, true);
    peak(l, ink, 0, 3.62, 0, 0.96, 0.46, 0.96);
    peak(l, snow, 0, 3.74, 0, 0.91, 0.46, 0.91);
    for (let j of [-1, 1])
      box(l, ink, 0.205 * j, 3.094, 0.2, 0.046, 0.642, 0.046);
    sparkle(l, 0, 3.09, 0.31, 2);
  }
  bake(land);
  halos(lights, 3.24, 0xff873a, 0.62);
  halos(tiny, 0.78, 0xffbc63, 0.73);
  flakes = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 1450 }, () =>
        V(rnd() * 30 - 15, rnd() * 17, rnd() * 25 - 16),
      ),
    ),
    new T.PointsMaterial({
      size: 0.092,
      map: radial,
      depthWrite: false,
      transparent: true,
    }),
  );
  world.add(flakes);
}
