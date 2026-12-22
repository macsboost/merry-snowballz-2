import * as T from 'three';

// Static scene builder. Local transforms are flattened into GPU instance buffers
// on entry, so even the individual bulbs and fence pickets cost no scene traversal.
export function createWorld(scene, level) {
  const world = new T.Group(),
    bins = new Map(),
    assets = new Set();
  scene.add(world);
  let seed = level * 613;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pi = Math.PI,
    snow = 0xe5f5ff,
    cream = 0xffecd6,
    red = 0xea2742,
    pine = 0x086957,
    wood = 0x854057,
    ink = 0x201840,
    gold = 0xffac24,
    rainbow = [0xff495e, 0xffdc54, 0x38ffe0, 0xff699b, 0xffc557];
  const lit = new T.MeshLambertMaterial(),
    bright = new T.MeshBasicMaterial({ fog: false });
  const boxGeo = new T.BoxGeometry(),
    orbGeo = new T.SphereGeometry(1, 9, 6),
    dotGeo = new T.IcosahedronGeometry(1),
    coneGeo = new T.ConeGeometry(1, 1, 9),
    tubeGeo = new T.CylinderGeometry(1, 1, 1, 10),
    plane = new T.PlaneGeometry();
  // Scalloped conifer skirts. Alternating low and high vertices make
  // the snow feel like drifts on branches, even in silhouette.
  const fir = new T.BufferGeometry(),
    verts = [],
    indices = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8,
        r = j === 2 ? 0.014 : j === 1 ? 0.65 : i % 2 ? 0.855 : 1;
      verts.push(
        r * Math.sin(a),
        j === 2 ? 0.5 : j === 1 ? -0.285 : i % 2 ? -0.432 : -0.5,
        r * Math.cos(a),
      );
      let n = (i + 1) % 16,
        k = j * 16;
      if (j < 2)
        indices.push(k + i, k + n, k + i + 16, k + n, k + n + 16, k + i + 16);
      if (!j && i > 0 && i < 15) indices.push(0, i + 1, i);
    }
  fir.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  fir.setIndex(indices);
  fir.computeVertexNormals();
  const crook = new T.TorusGeometry(0.293, 0.094, 10, 24, pi).toNonIndexed(),
    colors = [];
  const stripes = new T.MeshLambertMaterial({ vertexColors: true });
  for (let k = 0; k < crook.attributes.position.count; k++) {
    let idx = Math.floor(k / 6) % 24;
    let col = new T.Color(Math.floor(idx / 3) % 2 ? cream : red);
    colors.push(col.r, col.g, col.b);
  }
  crook.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    let a = (i * pi) / 5,
      r = i % 2 ? 0.46 : 1;
    shape[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
  }
  const starGeo = new T.ShapeGeometry(shape);
  const gable = new T.ShapeGeometry(
    new T.Shape([
      new T.Vector2(-0.5, 0),
      new T.Vector2(0.5, 0),
      new T.Vector2(0, 1),
    ]),
  );
  const canvas = (n) => {
    let c = document.createElement('canvas');
    c.width = c.height = n;
    return c.getContext('2d');
  };
  const ctx = canvas(1024),
    aura = canvas(64);
  let halo = aura.createRadialGradient(32, 32, 0, 32, 32, 32);
  halo.addColorStop(0, '#ffffffee');
  halo.addColorStop(0.24, '#ffffff55');
  halo.addColorStop(1, '#ffffff00');
  aura.fillStyle = halo;
  aura.fillRect(0, 0, 64, 64);
  const glowMat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(aura.canvas),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.57,
    fog: false,
  });
  let parent = new T.Matrix4();
  function group(x, y, z, a, s, fn) {
    const prev = parent;
    parent = prev.clone().multiply(
      new T.Matrix4()
        .makeRotationY(a)
        .scale(new T.Vector3(s, s, s))
        .setPosition(x, y, z),
    );
    fn();
    parent = prev;
  }
  function put(g, m, x, y, z, w, h, d, c, rz = 0, ry = 0, rx = 0) {
    let key = g.id + '-' + m.id;
    if (!bins.has(key)) bins.set(key, { g, m, trans: [], tints: [] });
    let b = bins.get(key);
    b.trans.push(
      parent.clone().multiply(
        new T.Matrix4()
          .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
          .scale(new T.Vector3(w, h, d))
          .setPosition(x, y, z),
      ),
    );
    b.tints.push(c);
  }
  const box = (x, y, z, w, h, d, c, r = 0) =>
    put(boxGeo, lit, x, y, z, w, h, d, c, r);
  const orb = (x, y, z, w, h, d, c) => put(orbGeo, lit, x, y, z, w, h, d, c);
  const cone = (x, y, z, w, h, c, r = 0) =>
    put(coneGeo, lit, x, y, z, w, h, w, c, r);
  const tube = (x, y, z, w, h, c, r = 0) =>
    put(tubeGeo, lit, x, y, z, w, h, w, c, r);
  function bulb(x, y, z, r, c) {
    put(dotGeo, bright, x, y, z, r, r, r, c);
    put(plane, glowMat, x, y, z + r * 0.9, r * 7, r * 7, 1, c);
  }
  // One baked snow texture with compressed paths, footprints, contact
  // shadows and pools of coloured light. No shadow maps or blending passes.
  ctx.setTransform(16, 0, 0, 16, 512, 672);
  ctx.fillStyle = '#91ade4';
  ctx.fillRect(-32, -42, 64, 64);
  function light(x, z, w, d, color) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, d);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  light(1, -7, 15, 22, '#eefaff');
  light(-6, -5, 9, 18, '#deeaff');
  function shadow(x, z, s) {
    light(x, z, s, s * 0.6, '#4056acbb');
    light(x + s * 0.64, z - 0.6 * s, s * 1.5, s * 0.74, '#4b52a265');
  }
  for (let i = 0; i < 530; i++) {
    let x = rand() * 30 - 15,
      z = -rand() * 19,
      r = 0.04 + 0.25 * rand();
    ctx.fillStyle = i % 2 ? '#7390db33' : '#ffffff66';
    ctx.beginPath();
    ctx.ellipse(x, z, r, r * 0.55, 0, 0, 2 * pi);
    ctx.fill();
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      let x =
          side * (1 + i * 0.14 + 0.48 * Math.sin(i * 0.28) + (i % 2) * 0.24),
        z = -i * 0.58;
      light(x, z, 0.15, 0.207, '#7594cc83');
      light(x + 0.019, z + 0.075, 0.165, 0.132, '#ffffff55');
    }
  }
  function gift(x, z, s, c) {
    box(x, s * 0.46, z, s, 0.9 * s, s, c);
    box(x, s * 0.91, z, 1.08 * s, 0.15 * s, 1.08 * s, c);
    box(x, s * 0.5, z, 0.18 * s, s, 1.1 * s, gold);
    box(x, s * 0.5, z, 1.1 * s, s, 0.18 * s, gold);
    for (let a of [-1, 1])
      orb(x + a * 0.14 * s, s * 1.04, z, s * 0.17, s * 0.12, s * 0.1, gold);
  }
  function tree(x, z, h, decorated = false) {
    shadow(x, z, h * 0.53);
    group(x, 0, z, Math.atan2(-x, -z), h, () => {
      tube(0, 0.13, 0, 0.05, 0.26, wood);
      let n = decorated ? 5 : 3;
      for (let i = 0; i < n; i++) {
        let y = 0.12 + (i * 0.67) / n,
          r = 0.327 * (1 - (i * 0.72) / n),
          height = 1 - y - ((n - 1 - i) * 0.55) / n;
        put(
          fir,
          lit,
          0,
          y + height * 0.5,
          0,
          r,
          height,
          r,
          i % 2 ? pine : 0x035767,
        );
        put(
          fir,
          lit,
          0,
          y + height * 0.625,
          0,
          r * 0.895,
          height * 0.795,
          r * 0.895,
          0xd2eaff,
        );
        if (decorated) {
          for (let k = 0; k < 21 - i * 2; k++) {
            let a = (2 * pi * k) / (21 - i * 2),
              rr = r * 0.849;
            bulb(
              Math.sin(a) * rr,
              y + 0.073 + 0.019 * Math.cos(4 * a),
              Math.cos(a) * rr,
              0.011,
              rainbow[(k + i) % 5],
            );
          }
        }
      }
      if (decorated && z < -10) {
        put(starGeo, bright, 0, 1.015, 0, 0.082, 0.082, 1, 0xffea62);
        put(plane, glowMat, 0, 1.015, 0.02, 0.42, 0.42, 1, gold);
        if (x === 0 && !slope)
          for (let i = 0; i < 8; i++)
            gift(
              (i - 3.5) * 0.08,
              0.21 + rand() * 0.09,
              0.05 + rand() * 0.058,
              [red, 0x01997e, 0x7245cd][i % 3],
            );
      }
    });
  }
  function strand(x, y, z, w, drop, n) {
    let dx = w / n,
      py = y;
    for (let i = 1; i <= n; i++) {
      let yy = y - ((4 * drop * i) / n) * (1 - i / n);
      box(
        x + (i - 0.5) * dx,
        (yy + py) * 0.5,
        z,
        Math.hypot(dx, yy - py) + 0.02,
        0.032,
        0.032,
        ink,
        Math.atan2(yy - py, dx),
      );
      bulb(x + i * dx, yy - 0.086, z, 0.083, rainbow[i % 5]);
      py = yy;
    }
  }
  function house(x, z, s, c) {
    shadow(x, z, s * 5);
    light(x, z + 2 * s, 4 * s, 4 * s, '#ffbf7499');
    group(x, 0, z, Math.atan2(-x, -z) * 0.81, s, () => {
      box(0, 1.65, -1.8, 5, 3.3, 3.6, c);
      put(gable, lit, 0, 3.27, 0, 5, 2, 1, c);
      box(0, 0.17, 0, 5.3, 0.34, 0.25, cream);
      box(1.56, 4.53, -2, 0.63, 2, 0.77, 0xaa3d47);
      box(1.56, 5.5, -2, 0.79, 0.21, 0.93, snow);
      for (let k = 0; k < 4; k++)
        box(1.56, 5.283 - 0.18 * k, -2, 0.653, 0.045, 0.79, wood);
      box(0, 0.524, 0.032, 5.193, 0.12, 0.16, cream);
      function window(x, y, w, h) {
        box(x, y, 0.06, w + 0.2, h + 0.2, 0.14, ink);
        put(boxGeo, bright, x, y, 0.14, w, h, 0.035, 0xffc05d);
        box(x, y, 0.18, w, 0.065, 0.075, wood);
        box(x, y, 0.18, 0.063, h, 0.075, wood);
        box(x, y - h * 0.5 - 0.086, 0.135, w + 0.36, 0.16, 0.37, snow);
        put(plane, glowMat, x, y, 0.24, w * 2.6, h * 2.6, 1, 0xff9922);
      }
      for (let a of [-1, 1]) {
        let t = -a * 0.66;
        box(a * 1.43, 4.31, -1.78, 3.86, 0.35, 4.64, wood, t);
        box(a * 1.43, 4.57, -1.78, 3.95, 0.38, 4.72, snow, t);
        box(a * 2.38, 1.63, 0.06, 0.2, 3.26, 0.18, cream);
        // Shutters and icicles
        for (let b of [-1, 1]) {
          box(a * 1.51 + b * 0.714, 1.72, 0.104, 0.232, 1.436, 0.128, 0x5b3a5d);
          for (let k = -1; k <= 1; k++)
            box(
              a * 1.51 + b * 0.714,
              1.72 + 0.396 * k,
              0.186,
              0.22,
              0.068,
              0.04,
              wood,
            );
        }
        for (let k = 0; k < 7; k++) {
          const xx = 0.497 + 0.344 * k,
            hh = 0.124 + 0.209 * Math.cos(k * 1.41) ** 2;
          cone(
            a * xx,
            5.316 - 0.782 * xx - hh * 0.5,
            0.482,
            0.082,
            hh,
            snow,
            pi,
          );
        }
        for (let i = 1; i <= 9; i++) {
          bulb(a * 0.307 * i, 5.18 - 0.24 * i, 0.6, 0.087, rainbow[i % 5]);
          if (level === 5)
            orb(a * 0.31 * i, 5.6 - 0.24 * i, 0.56, 0.23, 0.23, 0.22, cream);
        }
        window(a * 1.51, 1.72, 1.03, 1.32);
      }
      window(0, 3.84, 0.76, 0.78);
      box(0, 1.15, 0.13, 1.25, 2.3, 0.26, cream);
      box(0, 2.4, 0.27, 1.65, 0.153, 0.661, snow);
      box(0, 2.276, 0.24, 1.59, 0.13, 0.561, wood);
      box(0, 1.08, 0.27, 0.98, 2.16, 0.08, level === 5 ? 0xfb6e75 : 0x9a273a);
      for (let i = 0; i < 12; i++)
        orb(
          0.28 * Math.sin(i * 0.524),
          1.5 + 0.28 * Math.cos(i * 0.524),
          0.35,
          0.123,
          0.12,
          0.09,
          pine,
        );
      orb(0, 1.18, 0.42, 0.18, 0.12, 0.09, red);
      orb(0.34, 0.95, 0.33, 0.06, 0.06, 0.06, gold);
      box(0, 0.1, 0.49, 1.62, 0.2, 0.77, snow);
      if (level === 4) {
        for (let i = 0; i < 13; i++)
          box(
            (i - 6) * 0.42,
            2.62,
            0.85,
            0.42,
            0.39,
            1.79,
            i % 2 ? red : cream,
          );
        box(0, 0.54, 1.6, 4.86, 1.06, 0.69, wood);
        box(0, 1.1, 1.6, 5, 0.1, 0.83, snow);
        for (let j = -4; j <= 4; j++) {
          let xx = j * 0.512;
          box(xx, 0.501, 1.958, 0.47, 0.872, 0.051, 0x964736);
          box(
            xx,
            1.331,
            1.6,
            0.383,
            0.34,
            0.365,
            [red, gold, 0x25a59f, 0xff6b71][(j + 4) % 4],
          );
          box(xx, 1.331, 1.6, 0.069, 0.368, 0.38, cream);
          orb(xx, 1.535, 1.6, 0.13, 0.096, 0.09, red);
        }
        for (let side of [-1, 1])
          box(side * 2.236, 1.79, 1.563, 0.14, 1.516, 0.117, wood);
        strand(-2.3, 1.14, 2.036, 4.6, 0.45, 12);
      } else if (level === 5) {
        for (let j = 0; j < 9; j++) {
          let a = (pi * j) / 8;
          orb(
            1.887 * Math.cos(a),
            2.34 + 0.638 * Math.sin(a),
            0.135,
            0.185,
            0.162,
            0.179,
            [red, gold, 0x41be88, 0xf958ab, 0x6439c2][j % 5],
          );
        }
        for (let j = 0; j < 8; j++)
          for (let a of [-1, 1])
            box(2.38 * a, 0.18 + j * 0.4, 0.168, 0.198, 0.166, 0.16, red);
      } else strand(-2.41, 3.19, 0.29, 4.82, 0.42, 14);
    });
  }
  function snowman(x, z, s) {
    shadow(x, z, s * 1.06);
    group(x, 0, z, Math.atan2(-x, -z) - 0.24, s, () => {
      orb(0, 0.54, 0, 0.68, 0.63, 0.68, snow);
      orb(0, 1.21, 0, 0.49, 0.48, 0.49, snow);
      orb(0, 1.85, 0, 0.42, 0.41, 0.42, 0xfffbfa);
      tube(0, 1.54, 0, 0.435, 0.19, red);
      box(-0.25, 1.328, 0.437, 0.19, 0.56, 0.105, red, -0.28);
      box(-0.304, 1.133, 0.443, 0.205, 0.078, 0.12, cream, -0.28);
      tube(0, 2.17, 0, 0.482, 0.073, ink, 0.12);
      tube(-0.023, 2.382, 0, 0.318, 0.476, ink, 0.12);
      tube(-0.018, 2.264, 0, 0.335, 0.117, 0x02a788, 0.12);
      for (let side of [-1, 1]) {
        orb(side * 0.15, 1.945, 0.387, 0.053, 0.063, 0.043, ink);
        tube(side * 0.7, 1.3, 0, 0.035, 0.81, wood, -side * 1.02);
        tube(side * 0.91, 1.513, 0, 0.024, 0.24, wood, -side * 0.15);
      }
      put(
        coneGeo,
        lit,
        0,
        1.844,
        0.565,
        0.091,
        0.41,
        0.091,
        0xff7519,
        0,
        0,
        pi * 0.48,
      );
      for (let i = -2; i <= 2; i++)
        orb(i * 0.069, 1.69 + 0.016 * i * i, 0.385, 0.026, 0.026, 0.023, ink);
      for (let i = 0; i < 3; i++)
        orb(0, 1.349 - i * 0.206, 0.48, 0.06, 0.06, 0.063, ink);
    });
  }
  function lantern(x, z) {
    light(x, z, 2.9, 3.7, '#ffdda6df');
    group(x, 0, z, Math.atan2(-x, -z), 1, () => {
      tube(0, 1.4, 0, 0.071, 2.8, ink);
      tube(0, 0.31, 0, 0.15, 0.62, ink);
      tube(0, 2.66, 0, 0.26, 0.14, ink);
      shadow(x, z, 0.537);
      put(boxGeo, bright, 0, 2.98, 0, 0.38, 0.57, 0.38, 0xffec91);
      for (let a of [-1, 1]) {
        box(a * 0.196, 2.98, 0.196, 0.039, 0.61, 0.039, ink);
        tube(0, 2.3 + a * 0.18, 0, 0.094, 0.075, gold);
      }
      cone(0, 3.403, 0, 0.399, 0.315, ink);
      cone(0, 3.46, 0, 0.378, 0.309, snow);
      put(plane, glowMat, 0, 3, 0.26, 2.7, 2.7, 1, 0xffaf52);
      orb(0, 2.396, 0.13, 0.081, 0.085, 0.084, red);
      for (let a of [-1, 1])
        box(a * 0.122, 2.395, 0.092, 0.195, 0.173, 0.118, red, 0.22 * a);
    });
  }
  function fence(x, z, a, length) {
    group(x, 0, z, a, 1, () => {
      for (let y of [0.275, 0.75]) box(0, y, 0, length, 0.124, 0.115, wood);
      let n = Math.ceil(length / 0.36);
      for (let i = 0; i < n; i++) {
        let xx = ((i + 0.5) / n - 0.5) * length,
          h = 1 + 0.037 * Math.cos(i);
        box(
          xx,
          h * 0.5,
          0.062,
          0.227,
          h,
          0.095,
          level === 2 ? 0x955263 : 0xb85845,
        );
        box(xx, h, 0.062, 0.251, 0.092, 0.15, snow);
      }
      for (let k of [-1, 1]) {
        box((k * length) / 2, 0.58, 0, 0.23, 1.16, 0.217, wood);
        orb((k * length) / 2, 1.165, 0, 0.195, 0.118, 0.192, snow);
      }
    });
  }
  function cane(x, z, s) {
    shadow(x, z, 0.44 * s);
    group(x, 0, z, Math.atan2(-x, -z), s, () => {
      const side = Math.sign(x);
      for (let i = 0; i < 10; i++)
        tube(0, 0.079 + i * 0.158, 0, 0.094, 0.158, i % 2 ? red : cream);
      put(
        crook,
        stripes,
        -side * 0.293,
        1.58,
        0,
        1,
        1,
        1,
        0xffffff,
        0,
        side > 0 ? 0 : pi,
      );
      orb(-side * 0.587, 1.56, 0, 0.098, 0.096, 0.096, red);
    });
  }
  function turret(x, z, s) {
    shadow(x, z, s * 2);
    group(x, 0, z, Math.atan2(-x, -z), s, () => {
      tube(0, 2, 0, 1.43, 4, 0x9dd5ff);
      tube(0, 3.8, 0, 1.58, 0.286, cream);
      tube(0, 4.18, 0, 1.65, 0.26, snow);
      tube(0, 0.235, 0, 1.497, 0.48, 0x6289c2);
      tube(0, 0.539, 0, 1.552, 0.134, snow);
      tube(0, 2.28, 0, 1.524, 0.117, 0x354e9f);
      for (let side of [-1, 1]) {
        box(side * 0.583, 2.958, 1.353, 0.38, 1.023, 0.086, red);
        put(
          starGeo,
          bright,
          side * 0.583,
          2.813,
          1.434,
          0.159,
          0.159,
          1,
          0xffcf3e,
        );
      }
      for (let j = -2; j <= 2; j++) {
        let a = j * 0.478;
        put(
          boxGeo,
          lit,
          Math.sin(a) * 1.42,
          1.35,
          Math.cos(a) * 1.42,
          0.445,
          1.07,
          0.074,
          0x384385,
          0,
          a,
        );
        put(
          boxGeo,
          bright,
          Math.sin(a) * 1.49,
          1.35,
          Math.cos(a) * 1.49,
          0.31,
          0.906,
          0.033,
          0xffbb4d,
          0,
          a,
        );
      }
      cone(0, 5.79, 0, 1.7, 3.07, red);
      cone(0, 6.48, 0, 1.06, 1.897, snow);
      bulb(0, 7.45, 0, 0.18, gold);
      put(boxGeo, bright, 0, 2.955, 1.398, 0.48, 0.95, 0.14, 0xffcb6b);
      put(plane, glowMat, 0, 2.96, 1.568, 2.29, 2.42, 1, gold);
      for (let i = 0; i < 20; i++)
        bulb(
          Math.sin(i * pi * 0.1) * 1.638,
          3.9,
          Math.cos(i * pi * 0.1) * 1.638,
          0.078,
          rainbow[i % 5],
        );
    });
  }
  function crystal(x, z, s, side) {
    cone(x, s * 0.39, z, 0.27 * s, s, 0x46b6ed, -side * 0.23);
    cone(
      x - side * 0.14 * s,
      s * 0.31,
      z + 0.39,
      0.15 * s,
      s * 0.7,
      0x9af8ff,
      side * 0.16,
    );
    put(plane, glowMat, x, s * 0.38, z + s * 0.19, s, s, 1, 0x269eff);
  }
  // Layered silhouettes close the horizon in all directions for headset play.
  const slope = level === 3,
    cave = level === 7,
    yard = level === 2,
    pole = level === 8,
    roofs = level === 6;
  for (let i = 0; i < 31; i++) {
    let a = (i * 2 * pi) / 31,
      x = 37 * Math.cos(a),
      z = 37 * Math.sin(a),
      h = (slope ? 9 : 3) + rand() * (slope ? 12 : 8);
    cone(x, h * 0.43, z, 8.3, h, 0x5068ad);
    cone(x, h * 0.72, z, 3.817, h * 0.46, snow);
    if (cave) cone(x * 0.73, 12, z * 0.73, 5, 8 + rand() * 8, 0x689ce5, pi);
  }
  if (cave) box(0, 17, 0, 60, 2, 60, 0x4355ab);
  for (let i = 0; i < 52; i++) {
    let a = (i * 2 * pi) / 52,
      r = 27 + rand() * 5;
    let x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = 3 + rand() * 6;
    if (cave) crystal(x, z, h * 1.34, Math.sign(x));
    else {
      cone(x, h * 0.47, z, h * 0.31, h, 0x13567b);
      cone(x, h * 0.66, z, h * 0.21, h * 0.674, snow);
    }
  }
  if (slope) {
    for (let i = 0; i < 7; i++)
      orb(-22 + i * 7, -0.99, -26 + rand() * 4, 8, 3 + rand() * 4, 6, snow);
    // Tiny ski lift bringing riders down from the ridge.
    box(0, 7.91, -22.56, 46, 0.055, 0.046, ink, 0.107);
    for (let i = -2; i <= 2; i++) {
      let x = i * 6 + 1,
        y = 7.91 + x * 0.107;
      box(x, y - 0.456, -22.56, 0.102, 0.912, 0.103, ink);
      box(x, y - 1.581, -22.56, 2.2, 1.537, 1.603, red);
      box(x, y - 1.358, -22.56, 2.25, 0.724, 1.692, ink);
      box(x, y - 0.785, -22.56, 2.27, 0.166, 1.743, snow);
      for (let q of [-1, 1])
        put(
          boxGeo,
          bright,
          x + q * 0.47,
          y - 1.364,
          -21.69,
          0.8,
          0.539,
          0.031,
          0xffbf62,
        );
    }
    for (let a of [-1, 1])
      for (let j = 0; j < 2; j++) {
        let x = a * (2.36 + j * 1.39),
          z = -16.35 + j * 2;
        tube(x, 1.275, z, 0.057, 2.55, ink);
        box(
          x + a * 0.61,
          2.111,
          z,
          1.235,
          0.721,
          0.057,
          j % 2 ? 0x036fbb : red,
        );
        put(
          starGeo,
          bright,
          x + a * 0.61,
          2.111,
          z + 0.062,
          0.269,
          0.269,
          1,
          snow,
        );
      }
  }
  if (level === 6) {
    for (let i = 0; i < 19; i++) {
      let h = 2 + rand() * 6;
      for (let j = 0.8; j < h - 0.37; j += 0.752)
        for (let k = -1; k <= 1; k++)
          put(
            boxGeo,
            bright,
            i * 2.62 - 23 + k * 0.634,
            j,
            -22.978,
            0.327,
            0.415,
            0.028,
            rand() > 0.42 ? 0xffc657 : 0x233458,
          );
      box(i * 2.62 - 23, h * 0.5, -25, 2.6, h, 4, 0x496294);
      box(i * 2.62 - 23, h, -25, 2.6, 0.28, 4, snow);
    }
  }
  for (let side of [-1, 1]) {
    if (cave) {
      for (let i = 0; i < 14; i++)
        crystal(
          side * (7.63 + i * 0.68),
          -6 - i * 1.17,
          3.8 + rand() * 5,
          side,
        );
      crystal(side * 4, -18, 5, side);
    } else {
      if (!slope && !yard && !pole && !roofs) {
        const ginger = level === 5;
        house(
          side * 5.67,
          -18.7,
          side < 0 ? 1.19 : 1.03,
          ginger ? 0xb05a3c : side === 1 ? 0x198690 : 0xda4952,
        );
        house(
          side * 11.64,
          -16.69,
          1.25,
          ginger ? 0xd67852 : side === 1 ? 0xa84362 : 0x405997,
        );
        house(
          side * 11.1,
          -9.29,
          1.1,
          ginger ? 0x933c32 : side === 1 ? 0x4e5bb1 : 0x13837f,
        );
      } else if (roofs) {
        for (let k = 0; k < 6; k++) {
          let x = side * (5.37 + k * 1.68),
            z = -17.16 + 2 * k;
          box(x, 1.02, z, 1.13, 2.38, 1.22, 0x973746);
          for (let j = 0; j < 8; j++)
            box(x, 0.3 * j, z, 1.16, 0.046, 1.254, wood);
          box(x, 2.32, z, 1.41, 0.24, 1.54, 0x691a32);
          box(x, 2.52, z, 1.449, 0.17, 1.599, snow);
        }
        fence(side * 6, -16.6, 0, 12);
      } else if (pole) {
        box(side * 10, 1.748, -19.61, 15, 3.49, 1, 0x6b8cd5);
        box(side * 10, 3.517, -19.61, 15, 0.26, 1.15, snow);
        for (let k = 0; k < 10; k++) {
          const x = side * (2.89 + k * 0.897);
          box(x, 3.815, -19.63, 0.589, 0.681, 0.887, 0xcfe6ff);
          box(x, 3.498, -19.052, 0.139, 0.68, 0.129, gold);
          bulb(x, 3.162, -18.896, 0.122, rainbow[k % 5]);
        }
        turret(side * 5.31, -19, 1.013);
        turret(side * 11, -15, 0.87);
        tree(side * 8.25, -14.45, 4.5, true);
      } else {
        if (yard) {
          house(side * 6.2, -20.65, 1.48, side === 1 ? 0x2d7291 : 0xbb405d);
          fence(side * 6.4, -17.1, 0, 12.8);
          // Snow-brick skyline beyond the functional cover.
          for (let i = 0; i < 6; i++) {
            const x = side * (1.55 + i * 1.24),
              z = -15.94;
            shadow(x, z, 1.39);
            for (let j = 0; j < (i % 2 ? 3 : 2); j++) {
              box(x, 0.32 + j * 0.63, z, 1.229, 0.611, 0.948, 0xc4dcff);
              orb(x, 0.56 + j * 0.618, z, 0.663, 0.183, 0.554, snow);
            }
            if (i === 1 || i === 5) {
              tube(x, 2.398, z, 0.061, 2.671, ink);
              box(
                x + side * 0.58,
                3.212,
                z,
                1.171,
                0.796,
                0.052,
                side < 0 ? red : 0x076ab5,
              );
              put(
                starGeo,
                bright,
                x + side * 0.58,
                3.212,
                z + 0.041,
                0.329,
                0.329,
                1,
                snow,
              );
            }
          }
        }
        for (let i = 0; i < 6; i++)
          tree(
            side * (9.67 + rand() * 3),
            -10 - i * 2.27,
            4 + rand() * 4,
            i === 2,
          );
        tree(side * 3.81, -17.48, slope ? 4.12 : 5, true);
        if (slope) tree(side * 6.44, -16.11, 6.27);
      }
      if (!slope && !roofs)
        tree(side * 8.82, -16.94, side === 1 ? 5.82 : 4.48, true);
      tree(side * 7.25, -8.296, side === 1 ? 4.62 : 3.72, true);
      tree(side * 10, 7, 5.62);
      house(side * 4, 16.3, 1.1, 0xbb435b);
      if (!slope) {
        fence(side * 6.38, -9.7, -side * 1.08, 5.7);
        fence(side * 9.06, -14, -side * 1, 4.4);
      }
      lantern(side * (side === 1 ? 6.36 : 5.76), -9.76);
    }
    for (let i = 0; i < 29; i++) {
      let z = -3 - i * 0.56,
        x = side * (1.89 - z * 0.564 + rand() * 0.69),
        r = 0.54 + rand() * 0.97;
      orb(x, -0.1, z, r, r * (0.3 + rand() * 0.21), r * 0.71, snow);
      shadow(x, z, r * 1.3);
    }
    if (!cave) {
      if (side > 0) cane(4.13, -4.94, 0.92);
      else cane(-7.26, 4.14, 1.42);
    }
  }
  if (!cave) {
    if (!slope && !roofs) tree(0, -21.65, 7.74, true);
    snowman(-4.875, -6.92, 0.883);
    shadow(4.461, -6.84, 0.92);
    gift(4.324, -6.84, 0.686, red);
    gift(4.961, -6.495, 0.563, 0x00b892);
    if (!yard) snowman(7.57, -12.84, 0.887);
    if (!slope) strand(-9, 6.53, -10, 18, 1.34, 35);
    if (level === 4) strand(-10, 5.91, -15.7, 20, 2.56, 38);
  } else {
    crystal(0.6, -20, 8, 1);
    cane(-4.45, -6.57, 1.27);
    snowman(4.68, -7.112, 0.95);
  }
  // Fine frost on the packed snow.
  for (let i = 0; i < 450; i++) {
    let x = rand() * 14 - 7,
      z = -3 - rand() * 9;
    ctx.fillStyle = '#ffffffcd';
    ctx.fillRect(x, z, 0.047, 0.1);
  }
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const ground = new T.Mesh(
    new T.PlaneGeometry(64, 64),
    new T.MeshBasicMaterial({ map: tex }),
  );
  ground.position.z = -10;
  ground.rotation.x = -pi / 2;
  world.add(ground);
  const tint = new T.Color();
  // Bake small, heterogeneous details into a single vertex-coloured draw.
  // Large sets of identical primitives share the cheaper instancing path.
  const pos = [],
    norm = [],
    tintsRGB = [],
    vec = new T.Vector3(),
    nm = new T.Matrix3();
  for (let { g, m, trans, tints } of bins.values()) {
    if (g === gable || g === crook) {
      for (let k = 0; k < trans.length; k++) {
        const matrix = trans[k],
          { position, normal, color } = g.attributes;
        nm.getNormalMatrix(matrix);
        for (let i = 0; i < (g.index || position).count; i++) {
          const j = g.index ? g.index.getX(i) : i;
          vec
            .fromBufferAttribute(position, j)
            .applyMatrix4(matrix)
            .toArray(pos, pos.length);
          vec
            .fromBufferAttribute(normal, j)
            .applyNormalMatrix(nm)
            .toArray(norm, norm.length);
          tint.setHex(tints[k]);
          if (color) tint.fromBufferAttribute(color, j);
          tint.toArray(tintsRGB, tintsRGB.length);
        }
      }
      g.dispose();
      continue;
    }
    const inst = new T.InstancedMesh(g, m, trans.length);
    for (let k = 0; k < trans.length; k++) {
      inst.setMatrixAt(k, trans[k]);
      inst.setColorAt(k, tint.setHex(tints[k]));
    }
    world.add(inst);
    assets.add(inst);
    assets.add(g);
    assets.add(m);
  }
  const detail = new T.BufferGeometry();
  detail.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  detail.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  detail.setAttribute('color', new T.Float32BufferAttribute(tintsRGB, 3));
  world.add(new T.Mesh(detail, stripes));
  assets.add(detail);
  assets.add(stripes);
  bins.clear();
  return function dispose() {
    scene.remove(world);
    for (const obj of assets) obj.dispose();
    tex.dispose();
    ground.material.dispose();
    ground.geometry.dispose();
    glowMat.map.dispose();
    assets.clear();
    world.clear();
  };
}
