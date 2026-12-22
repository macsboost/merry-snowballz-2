// One skeleton per costume, shared by all opponents. Local transforms and
// colors are baked once. Only the joint transforms change during a frame.
import * as T from 'three';

const white = 0xfffaf0,
  ice = 0xbfeafa,
  gold = 0xffb11f,
  lemon = 0xffe15c,
  red = 0xf12544,
  ink = 0x211939,
  boot = 0x37233c,
  green = 0x008574,
  navy = 0x27375e,
  coral = 0xff735a;
const costumes = [
  // jacket, hat, scarf, skin, cheeks, hair
  [red, red, lemon, 0xffbf8c, coral, 0x6c3029],
  [0x1375de, 0x08b99c, 0xff8541, 0xab5a39, 0xe75e43, 0x34192a],
  [0xff762c, 0x7841cb, 0x68f9eb, 0xffd39b, 0xff8580, 0xe59122],
  [0xc8368e, 0xfd558f, 0x85ecff, 0xe99359, 0xff6252, 0x4f2037],
  [green, lemon, red, 0xffc68c, coral, 0xa64418],
  [0x7753ec, 0x43c8ff, 0xf63559, 0x975339, 0xc94a41, 0x32152a],
  [0x89c52b, green, 0xfee541, 0xffb97c, 0xff725a, 0x382336],
  [0x0799cb, 0xff612d, 0xffed98, 0xf7a764, coral, 0x6e3b22],
  [red, red, gold, 0xffb477, coral, 0x622734],
  [0x3541ba, 0x1799be, 0x75ffe9, 0x9d543b, 0xe65845, 0x271821],
  [0xf03a85, 0x27305c, 0x95ff33, 0xffc990, coral, 0xde6920],
  [white, navy, red, white, 0xfe8f77, navy],
  [0xbb5d25, red, 0x18ccab, 0xda7d35, red, white],
  [green, green, red, 0xffb574, coral, 0x61272b],
  [white, white, ice, 0x4cc5de, 0x63dedb, navy],
  [red, red, white, 0xffb695, coral, white],
];
const cos = Math.cos,
  sin = Math.sin,
  PI = Math.PI;
const q = new T.Quaternion(),
  euler = new T.Euler(),
  point = new T.Vector3(),
  size = new T.Vector3();
function pose(m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return m.compose(
    point.set(x, y, z),
    q.setFromEuler(euler.set(rx, ry, rz, 'YXZ')),
    size.set(sx, sy, sz),
  );
}
function costume(i, phase = 1) {
  const [coat, hat, trim, skin, blush, hair] = costumes[i],
    boss = i >= 8 ? i - 7 : 0;
  const golem = boss === 4,
    king = boss === 5,
    rider = boss === 6,
    yeti = boss === 7,
    santa = boss === 8,
    mad = santa && phase === 3;
  const mount = rider || (santa && phase === 1);
  const rig = {
    body: [],
    head: [],
    eyes: [],
    blink: [],
    brows: [],
    grin: [],
    gasp: [],
    legs: [[], []],
    arms: [[], []],
    hands: [[], []],
    ball: [],
    stars: [],
    splat: [],
    scarf: [],
    mount: [],
    mounted: mount,
  };
  let part = rig.body;
  function shape(kind, c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
    part.push({
      kind,
      color: new T.Color(c),
      matrix: pose(new T.Matrix4(), x, y, z, rx, ry, rz, w, h, d),
    });
  }
  function round(c, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    shape(w >= 0.145 || d >= 0.165 ? 0 : 1, c, x, y, z, w, h, d, rz, rx, ry);
  }
  function band(c, x, y, z, w, h, d = w, rz = 0, rx = 0, ry = 0) {
    shape(2, c, x, y, z, w, h, d, rz, rx, ry);
  }
  function cone(c, x, y, z, w, h, d = w, rz = 0, rx = 0) {
    shape(3, c, x, y, z, w, h, d, rz, rx);
  }
  function box(c, x, y, z, w, h, d, rz = 0) {
    shape(4, c, x, y, z, w, h, d, rz);
  }
  function star(c, x, y, z, r) {
    for (let j = 0; j < 5; j++) {
      let a = (j * 2 * PI) / 5;
      cone(
        c,
        x - sin(a) * r * 0.38,
        y + cos(a) * r * 0.38,
        z,
        r * 0.45,
        r * 0.69,
        r * 0.26,
        a,
      );
    }
  }
  const glove = yeti ? skin : golem ? red : king ? skin : santa ? boot : trim;
  for (let j = 0; j < 2; j++) {
    let s = 2 * j - 1;
    if (!golem && !mount) {
      part = rig.legs[j];
      round(king || yeti ? coat : navy, 0, -0.094, 0, 0.12, 0.174, 0.121);
      band(king ? white : trim, 0, -0.145, 0, 0.12, 0.032);
      round(king || yeti ? coat : boot, 0, -0.23, 0.044, 0.133, 0.1, 0.17);
      if (!king && !yeti) round(ink, 0, -0.278, 0.055, 0.134, 0.044, 0.167);
    }
    part = rig.arms[j]; // Unit length along +Y, scaled to reach mitten
    round(coat, 0, 0.48, 0, yeti ? 0.148 : 0.113, 0.66, yeti ? 0.145 : 0.113);
    band(king ? white : trim, 0, 0.76, 0, 0.113, 0.064);
    band(white, 0, 0.865, 0, 0.116, 0.072);
    part = rig.hands[j];
    round(glove, 0, 0, 0, 0.127, 0.141, 0.126);
    round(glove, -s * 0.092, 0.02, 0.06, 0.062, 0.082, 0.067);
    if (j && boss === 2) {
      band(boot, 0, 0, 0.105, 0.246, 0.035, 0.246, 0, PI / 2);
      band(0x3490cd, 0, 0, 0.145, 0.216, 0.018, 0.216, 0, PI / 2);
      star(lemon, 0, 0, 0.17, 0.158);
    }
  }
  part = rig.ball;
  round(0xf7ffff, 0, 0.099, 0.085, 0.144);
  part = rig.body;
  if (golem) round(white, 0, 0.33, 0, 0.393, 0.35, 0.332);
  if (king || mad)
    round(mad ? 0x800936 : red, 0, 0.535, -0.195, 0.407, 0.445, 0.146);
  if (santa) round(0xa2153c, 0.238, 0.694, -0.264, 0.267, 0.346, 0.226);
  if (!golem && !king && !yeti && !santa)
    round(navy, 0, 0.283, 0, 0.238, 0.105, 0.188);
  round(
    coat,
    0,
    0.565,
    0,
    santa || yeti ? 0.369 : 0.295,
    santa || yeti ? 0.38 : 0.329,
    santa || yeti ? 0.308 : 0.249,
  );
  if (santa) {
    band(boot, 0, 0.461, 0, 0.368, 0.058, 0.315);
    box(gold, 0, 0.46, 0.313, 0.08, 0.066, 0.021);
    box(boot, 0, 0.46, 0.335, 0.046, 0.034, 0.013);
  } else if (yeti) {
    round(ice, 0, 0.546, 0.211, 0.238, 0.25, 0.108);
    for (let j = -2; j <= 2; j++)
      cone(
        white,
        j * 0.115,
        0.733,
        0.272 - Math.abs(j) * 0.031,
        0.097,
        0.142,
        0.068,
        PI - j * 0.21,
      );
  } else if (!golem && !king) {
    band(trim, 0, 0.341, 0, 0.266, 0.037, 0.222);
    box(white, 0, 0.565, 0.238, 0.012, 0.187, 0.013);
    for (let j = 0; j < 2; j++) round(boot, 0, 0.47 + j * 0.135, 0.254, 0.027);
  } else {
    for (let j = 0; j < 3; j++)
      round(
        king ? [red, green, lemon][j] : ink,
        0,
        0.348 + j * 0.15,
        golem ? 0.316 - j * 0.036 : 0.24,
        0.05,
      );
  }
  if (!yeti && !santa) {
    round(trim, 0, 0.845, 0, 0.343, 0.119, 0.295);
    round(king ? white : trim, 0, 0.785, 0.033, 0.326, 0.077, 0.283);
    part = rig.scarf;
    round(trim, 0.043, -0.13, 0, 0.084, 0.191, 0.044, 0.32);
    box(white, 0.08, -0.232, 0.037, 0.07, 0.018, 0.012, 0.32);
  }
  part = rig.head;
  if (!king && !golem && !santa && !yeti)
    round(hair, 0, 1.145, -0.041, 0.384, 0.348, 0.333);
  if (yeti) round(white, 0, 1.214, -0.087, 0.421, 0.42, 0.373);
  round(skin, 0, 1.166, 0, 0.372, 0.338, 0.332);
  for (let s = -1; s <= 1; s += 2) {
    if (!golem && !king && !yeti)
      round(skin, s * 0.353, 1.11, 0.023, 0.072, 0.09, 0.062);
    round(blush, s * 0.215, 1.082, 0.25, 0.072, 0.039, 0.028, 0, 0, s * 0.56);
    if (!boss && (i === 1 || i === 3 || i === 5)) {
      for (let j = 0; j < 3; j++)
        round(
          hair,
          s * (0.343 + 0.06 * sin(j)),
          1.23 - 0.121 * j,
          -0.024,
          0.12,
          0.118,
          0.127,
        );
      round(trim, s * 0.416, 0.86, -0.02, 0.08, 0.065, 0.079);
    }
  }
  if (golem) cone(0xff681a, 0, 1.122, 0.456, 0.066, 0.169, 0.066, 0.06, 1.4);
  else if (!king)
    round(
      santa ? 0xff5d49 : blush,
      0,
      1.112,
      0.334,
      santa ? 0.096 : 0.043,
      santa ? 0.062 : 0.032,
      santa ? 0.083 : 0.036,
    );
  if (golem) {
    band(navy, 0, 1.411, 0, 0.427, 0.035);
    band(navy, 0, 1.537, 0, 0.272, 0.133);
    band(red, 0, 1.476, 0, 0.281, 0.041);
    star(gold, 0, 1.496, 0.283, 0.082);
  } else if (king) {
    band(gold, 0, 1.424, 0, 0.325, 0.067);
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4;
      cone(gold, sin(a) * 0.296, 1.55, cos(a) * 0.296, 0.111, 0.115);
      round(j % 2 ? green : red, sin(a) * 0.299, 1.657, cos(a) * 0.299, 0.041);
    }
    for (let j = 0; j <= 16; j++)
      round(
        white,
        0.342 * cos((j * PI) / 16),
        1.168 - 0.293 * sin((j * PI) / 16),
        0.107,
        0.053,
      );
  } else if (yeti) {
    for (let j = -3; j <= 3; j++)
      cone(
        white,
        j * 0.091,
        1.469,
        0.236 - Math.abs(j) * 0.035,
        0.094,
        0.21 - Math.abs(j) * 0.022,
        0.092,
        -j * 0.24,
      );
    for (let s = -1; s <= 1; s += 2) {
      for (let j = 0; j < 3; j++)
        cone(
          white,
          s * 0.319,
          1.206 - j * 0.097,
          0.202,
          0.121,
          0.182,
          0.109,
          PI + s * (1.01 - j * 0.23),
        );
    }
  } else if (santa) {
    round(red, 0, 1.392, -0.034, 0.365, 0.238, 0.341);
    round(red, 0.261, 1.565, 0, 0.241, 0.097, 0.126, -0.3);
    round(white, 0.456, 1.481, 0.063, 0.102);
    round(white, 0, 1.356, 0, 0.401, 0.094, 0.362);
    round(white, 0, 0.929, 0.102, 0.336, 0.225, 0.234);
    for (let j = -3; j <= 3; j++)
      round(
        white,
        0.093 * j,
        0.787 + j * j * 0.023,
        0.231 - j * j * 0.012,
        0.108,
        0.127,
        0.11,
      );
    for (let s = -1; s <= 1; s += 2)
      round(white, s * 0.115, 1.041, 0.315, 0.149, 0.058, 0.049, -s * 0.24);
    if (mad) {
      star(gold, 0, 1.413, 0.363, 0.117);
      // Fan of gilded rays and scarlet eye masks on Santa's last life.
      for (let side = -1; side <= 1; side += 2) {
        for (let h = 0; h < 3; h++) {
          cone(
            h === 1 ? gold : lemon,
            side * (0.387 - h * 0.043),
            1.221 + h * 0.164,
            -0.159,
            0.1,
            0.235,
            0.08,
            -side * (1.45 - h * 0.42),
          );
        }
        round(
          0xb50c21,
          0.139 * side,
          1.177,
          0.284,
          0.119,
          0.088,
          0.032,
          0.295 * side,
          0,
          0.4 * side,
        );
      }
    }
  } else {
    // Fleece hats with contrasting bands, bangs and pom-poms.
    round(hat, 0, 1.404, -0.023, 0.371, 0.25, 0.347);
    band(trim, 0, 1.529, -0.023, 0.324, 0.031, 0.304);
    for (let j = -1; j < 2; j++)
      round(
        hair,
        j * 0.197,
        1.349,
        0.279 - Math.abs(j) * 0.073,
        0.083,
        0.078,
        0.056,
        0.33,
      );
    band(hat, 0, 1.405, -0.01, 0.394, 0.074, 0.372);
    band(white, 0, 1.35, -0.01, 0.397, 0.019, 0.377);
    if (boss !== 2 && boss !== 3) round(trim, -0.065, 1.675, -0.026, 0.109);
    if (boss === 1) {
      for (let s = -1; s <= 1; s += 2) {
        round(gold, 0.168 * s, 1.437, 0.329, 0.173, 0.104, 0.076);
        round(navy, 0.168 * s, 1.437, 0.356, 0.147, 0.08, 0.063);
        round(ice, 0.139 * s, 1.456, 0.417, 0.063, 0.016, 0.011, 0.26);
      }
    } else if (boss === 3) {
      for (let j = -2; j <= 2; j++)
        cone(
          trim,
          j * 0.076,
          1.619,
          0.035,
          0.093,
          0.195 - 0.029 * Math.abs(j),
          0.137,
          -j * 0.31,
        );
    } else star(white, 0, 1.426, 0.372, 0.059);
    if (boss === 3 || i === 2 || i === 6) {
      for (let s = -1; s <= 1; s += 2) {
        round(ink, 0.366 * s, 1.174, 0, 0.095, 0.138, 0.14);
        round(trim, 0.401 * s, 1.174, 0.025, 0.089, 0.13, 0.14);
      }
    }
  }
  if (yeti || boss === 2) {
    for (let s = -1; s <= 1; s += 2) {
      round(
        yeti ? navy : gold,
        s * 0.401,
        1.399,
        0.004,
        0.182,
        0.082,
        0.081,
        s * 0.38,
      );
      cone(
        yeti ? navy : white,
        s * 0.523,
        1.546,
        0.005,
        0.087,
        0.137,
        0.079,
        -s * 0.21,
      );
    }
  }
  for (let s = -1; s <= 1; s += 2) {
    part = rig.eyes;
    round(
      mad ? gold : ink,
      0.137 * s,
      1.177,
      0.303,
      0.055,
      0.073,
      0.03,
      0,
      0,
      s * 0.355,
    );
    round(white, 0.137 * s - 0.012, 1.205, 0.332, 0.017, 0.02, 0.011);
    part = rig.blink;
    round(ink, 0.134 * s, 1.174, 0.308, 0.075, 0.015, 0.022, -s * 0.24);
    part = rig.brows;
    round(
      santa ? white : ink,
      0.144 * s,
      1.271,
      0.309,
      0.083,
      santa ? 0.025 : 0.016,
      0.023,
      s * (boss ? 0.33 : 0.15),
    );
  }
  part = rig.grin;
  round(ink, 0, santa ? 0.951 : 1.02, 0.312, 0.096, 0.06, 0.032);
  round(0xff5274, 0, santa ? 0.923 : 0.993, 0.337, 0.062, 0.026, 0.012);
  if (yeti)
    for (let s = -1; s <= 1; s += 2)
      cone(white, s * 0.061, 1.021, 0.343, 0.023, 0.053, 0.023, PI);
  part = rig.gasp;
  round(ink, 0, santa ? 0.952 : 1.018, 0.314, 0.048, 0.064, 0.026);
  part = rig.splat;
  round(white, -0.05, 1.159, 0.367, 0.203, 0.152, 0.047);
  round(white, 0.116, 1.097, 0.36, 0.08, 0.07, 0.042);
  round(white, 0.143, 1.253, 0.338, 0.048);
  part = rig.stars;
  for (let j = 0; j < 3; j++)
    star(
      lemon,
      0.396 * sin((j * 2 * PI) / 3),
      1.763 + 0.044 * j,
      0.396 * cos((j * 2 * PI) / 3),
      0.088,
    );
  part = rig.mount;
  if (rider) {
    round(0x814125, 0, 0.386, 0.216, 0.282, 0.235, 0.396);
    for (let s = -1; s <= 1; s += 2) {
      round(0x713821, s * 0.157, 0.211, 0.41, 0.072, 0.193, 0.082, -s * 0.21);
      round(boot, s * 0.189, 0.077, 0.449, 0.077, 0.069, 0.095);
      round(0x6a3629, s * 0.223, 0.891, 0.505, 0.041, 0.25, 0.04, -s * 0.36);
      round(0x6a3629, s * 0.332, 0.946, 0.505, 0.036, 0.125, 0.036, -s * 0.91);
      round(0xbd642c, s * 0.227, 0.75, 0.547, 0.082, 0.129, 0.062, -s * 0.83);
    }
    round(0xb96432, 0, 0.611, 0.543, 0.249, 0.264, 0.217);
    for (let s = -1; s <= 1; s += 2)
      round(ink, s * 0.094, 0.654, 0.743, 0.032, 0.042, 0.021);
    round(0xf9c38a, 0, 0.519, 0.73, 0.159, 0.112, 0.086);
    round(red, 0, 0.56, 0.815, 0.083, 0.067, 0.066);
    round(white, -0.021, 0.58, 0.873, 0.018);
  } else if (mount) {
    for (let s = -1; s <= 1; s += 2) {
      box(gold, s * 0.349, 0.073, 0.043, 0.035, 0.037, 0.496);
      box(gold, s * 0.349, 0.181, 0.264, 0.031, 0.13, 0.041, 0.19 * s);
      round(gold, s * 0.349, 0.146, 0.534, 0.038, 0.112, 0.029, 0, 0.5);
      round(gold, s * 0.349, 0.223, 0.57, 0.053);
      round(red, s * 0.385, 0.379, 0.027, 0.068, 0.192, 0.454);
      round(gold, s * 0.394, 0.495, 0.031, 0.06, 0.091, 0.46);
    }
    box(0xb71330, 0, 0.319, 0.051, 0.397, 0.117, 0.393);
    round(red, 0, 0.463, 0.392, 0.469, 0.189, 0.143);
    round(gold, 0, 0.606, 0.384, 0.481, 0.048, 0.136);
    star(lemon, 0, 0.445, 0.544, 0.125);
  }
  return rig;
}

export function createCharacters(scene) {
  const kits = Array.from({ length: 16 }, (_, i) => costume(i));
  kits.push(costume(15, 2), costume(15, 3));
  const mat = new T.MeshLambertMaterial();
  const batches = [
    new T.SphereGeometry(1, 12, 8),
    new T.SphereGeometry(1, 8, 5),
    new T.CylinderGeometry(1, 1, 2, 12),
    new T.CylinderGeometry(0.008, 1, 2, 8),
    new T.BoxGeometry(2, 2, 2),
  ].map((g, i) => {
    const mesh = new T.InstancedMesh(g, mat, [192, 416, 112, 288, 80][i]);
    mesh.setColorAt(0, new T.Color(white));
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.name = 'Snowball crew ' + i;
    scene.add(mesh);
    return mesh;
  });
  const root = new T.Matrix4(),
    trunk = new T.Matrix4(),
    head = new T.Matrix4(),
    joint = new T.Matrix4(),
    world = new T.Matrix4();
  const up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3();
  function draw(list, base) {
    for (let n = 0; n < list.length; n++) {
      const piece = list[n],
        mesh = batches[piece.kind];
      mesh.setMatrixAt(mesh.count, world.multiplyMatrices(base, piece.matrix));
      mesh.setColorAt(mesh.count++, piece.color);
    }
  }
  function animate(a, time, k) {
    const t = time + 1.04 * k,
      wind = a.wind,
      hit = a.hit,
      death = a.dead;
    const rig =
      kits[a.boss ? 7 + a.boss + (a.boss === 8 ? a.phase - 1 : 0) : a.style];
    const scale = a.scale * (1 - 0.88 * death ** 3),
      stride = Math.min(1, Math.abs(a.move) * 0.47);
    const push = a.toss > 0 ? sin(PI * (1 - a.toss) ** 0.56) : 0;
    const load = Math.max(wind * wind * (3 - 2 * wind), 1 - 7 * (1 - a.toss));
    const breath =
      0.017 * sin(t * 4.7) + 0.038 * stride * Math.abs(sin(t * 10));
    const crouch = breath - 0.066 * wind + 0.063 * push;
    const lean =
      -0.04 * Math.max(-4, Math.min(4, a.move)) +
      0.036 * sin(t * 3.7) +
      0.095 * wind;
    const shake = a.stun > 0 ? 0.16 * sin(11 * t) : 0;
    pose(
      root,
      a.x,
      a.y +
        a.scale *
          (0.43 * sin(death * PI) +
            (rig.mounted ? 0.032 * sin(5 * t) + 0.033 : 0)),
      a.z - 0.52 * death,
      -death * 1.6,
      Math.atan2(-a.x, -a.z) + death * 2.1,
      death * (k % 2 ? -1 : 1) * 1.6,
      scale,
      scale,
      scale,
    );
    draw(rig.mount, root);
    for (let j = 0; j < 2; j++) {
      const s = 2 * j - 1;
      pose(
        joint,
        0.131 * s,
        0.324,
        0,
        0.57 * s * stride * sin(t * 10) + death * s * 1.7,
        0,
        s * 0.066,
      );
      draw(rig.legs[j], joint.premultiply(root));
    }
    pose(
      trunk,
      0,
      crouch,
      0,
      -0.218 * hit + 0.088 * push,
      0.43 * load - 0.39 * push,
      lean * 0.51,
      1,
      1 + breath - 0.052 * hit,
      1,
    );
    trunk.premultiply(root);
    draw(rig.body, trunk);
    pose(joint, 0.103, 0.82, 0.309, 0, 0, 0.17 * sin(t * 6) + 0.33 * stride);
    draw(rig.scarf, joint.premultiply(trunk));
    pose(
      head,
      -lean * 0.54,
      crouch - 0.03 * hit,
      0,
      -0.065 * hit - 0.028 * wind,
      0.09 * load - 0.08 * push,
      lean * 0.66 + shake,
      1,
      1 - 0.076 * hit,
      1,
    );
    head.premultiply(root);
    draw(rig.head, head);
    draw(
      hit > 0.15 || death || a.stun > 0 || sin(t * 2.38) > 0.996
        ? rig.blink
        : rig.eyes,
      head,
    );
    if (!death) draw(rig.brows, head);
    draw(
      wind > 0.3 || push > 0.2 || hit || death || a.stun > 0
        ? rig.gasp
        : rig.grin,
      head,
    );
    if (hit > 0.48) draw(rig.splat, head);
    if (a.stun > 0)
      draw(
        rig.stars,
        pose(joint, 0, 0.03 * sin(t * 13), 0, 0, t * 4).premultiply(root),
      );
    for (let j = 0; j < 2; j++) {
      const s = 2 * j - 1;
      const x = j
        ? 0.396 + 0.077 * wind + 0.073 * death
        : -0.404 - 0.12 * load - 0.139 * push - 0.046 * death;
      const y = j
        ? 0.601 + wind * 0.29 + 0.049 * cos(t * 5) + death * 0.43
        : 0.673 +
          load * 0.753 +
          push * 0.387 +
          0.053 * sin(t * 5) +
          death * 0.63;
      const z = j ? 0.161 + 0.166 * wind : 0.236 - load * 0.323 + push * 0.409;
      const px = 0.22 * s,
        py = 0.707 + crouch,
        pz = -s * (0.086 * load - 0.085 * push);
      direction.set(x - px, y - py, z - pz);
      const length = direction.length();
      joint.compose(
        point.set(px, py, pz),
        q.setFromUnitVectors(up, direction.normalize()),
        size.set(1, length, 1),
      );
      draw(rig.arms[j], joint.premultiply(root));
      pose(joint, x, y, z);
      joint.premultiply(root);
      draw(rig.hands[j], joint);
      if (!j && a.toss <= 0.08 && !death && a.stun <= 0) draw(rig.ball, joint);
    }
  }
  function update(enemies, time) {
    for (let j = 0; j < batches.length; j++) batches[j].count = 0;
    for (let k = 0; k < enemies.length; k++)
      if (enemies[k].active) animate(enemies[k], time, k);
    for (let j = 0; j < batches.length; j++) {
      const mesh = batches[j];
      mesh.visible = mesh.count !== 0;
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }
  function dispose() {
    for (const mesh of batches) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    mat.dispose();
  }
  return { update, dispose };
}
