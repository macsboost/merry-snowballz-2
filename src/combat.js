// Simulation uses metres and seconds. Fixed-size pools survive round changes.
export const maps = [
  'Suburban Street',
  'Backyard Forts',
  'Hillside Slope',
  'Christmas Market',
  'Gingerbread Village',
  'Rooftops',
  'Ice Cave',
  'North Pole Courtyard',
];
export const bosses = [
  'Captain Mittens',
  'Fort Commander',
  'The Slalom Kid',
  'Snow Golem',
  'Gingerbread King',
  'Reindeer Rider',
  'Ice Yeti',
  'Bad Santa',
];
const pool = (n, f) => Array.from({ length: n }, f);
export const G = {
  enemies: pool(8, () => ({ active: false })),
  balls: pool(48, () => ({ active: false })),
  banks: pool(3, () => ({})),
  walls: pool(5, () => ({})),
  hp: 6,
  time: 0,
  score: 0,
  block: false,
  guard: 0,
  playerX: 0,
  playerY: 1.55,
  playerZ: 0,
};
let serial = 0;
export function start(level, bossOnly = false) {
  const g = G;
  Object.assign(g, {
    level,
    time: 0,
    score: 0,
    hp: 6,
    wave: bossOnly ? 4 : 0,
    delay: 0.8,
    block: false,
    guard: 0,
    inv: 0,
    cool: 0,
    combo: 0,
    hits: 0,
    shots: 0,
    blocks: 0,
    slides: 0,
    done: 0,
    flash: 0,
    swipe: 0,
    shake: 0,
    confirm: 0,
    recoil: 0,
    notice: '',
    until: 0,
    playerX: 0,
    playerY: 1.55,
    playerZ: 0,
  });
  for (const e of g.enemies) e.active = false;
  for (const b of g.balls) b.active = false;
  layout();
  say(bossOnly ? bosses[level - 1] : maps[level - 1], 1.65);
}
export function layout() {
  const g = G,
    r = g.span;
  for (let i = 0; i < 3; i++) {
    let p = g.banks[i];
    Object.assign(p, {
      active: g.level >= 6,
      x: (i - 1) * r * 11,
      y: 3.45,
      z: -13,
      count: 0,
      cover: 0,
      fall: 0,
      cool: 0,
    });
  }
  for (let i = 0; i < 5; i++) {
    const d = i % 2 ? 8.25 : 7.4;
    Object.assign(g.walls[i], {
      active:
        g.level === 2
          ? i !== 2
          : g.level === 3
            ? i % 2 === 1
            : i === 0 || i === 4,
      x: (i - 2) * 0.49 * r * d,
      z: -d,
      h: g.level === 2 ? 1.05 : 0.64,
      w: Math.min(1.2, r * d * 0.22),
    });
  }
}
function say(s, d = 0.8) {
  G.notice = s;
  G.until = G.time + d;
}
function wave() {
  let g = G,
    w = ++g.wave,
    l = g.level,
    boss = w === 5;
  g.hp = Math.min(6, g.hp + 1);
  const n = boss ? 1 : Math.min(5, w + 1 + (l >= 5 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    let e = g.enemies[i],
      lane = n === 2 ? i * 2 + 1 : Math.round((i * 4) / (n - 1 || 1));
    if (boss) lane = 2;
    const wall = g.walls[lane],
      z = boss ? -10 : wall.z - 1.15;
    const hp = boss
      ? l === 8
        ? 21
        : 6 + l
      : 1 + Number((w >= 3 || l >= 4) && i % 2 === 0);
    e.active = true;
    e.boss = boss ? l : 0;
    e.style = (i + w + l * 2) % 8;
    e.phase = 1;
    e.scale = boss ? 1.65 : 1.08;
    e.x = wall.x;
    e.y = -1.6;
    e.z = z;
    e.hp = e.max = hp;
    e.lane = lane;
    e.age = -i * 0.13;
    e.wind =
      e.toss =
      e.hit =
      e.stun =
      e.dead =
      e.move =
      e.cycle =
      e.burst =
      e.buried =
      e.path =
        0;
    e.clock =
      1.8 + i * 0.65 - Math.min(0.65, (l - 1) * 0.055 + (w - 1) * 0.085);
  }
  if (boss) say(bosses[l - 1], 1.5);
  else if (w > 1) say('Wave ' + w, 1);
  g.sound(1);
}
function launch(x, y, z, vx, vy, vz, owner, power) {
  const b = G.balls[serial++ % G.balls.length];
  b.active = true;
  b.x = x;
  b.y = y;
  b.z = z;
  b.vx = vx;
  b.vy = vy;
  b.vz = vz;
  b.owner = owner;
  b.power = power;
  b.age = 0;
  return b;
}
// Aim ray includes gravity compensation at the selected depth, plus modest aim forgiveness.
export function shoot(origin, dir, charge, tracked = false) {
  let g = G;
  if (g.cool > 0 || g.block || g.done) return;
  let best = tracked ? 0.105 : 0.083,
    tx = 0,
    ty = 0,
    tz = 0,
    found = false,
    lead = 0;
  for (let i = 0; i < 11; i++) {
    const e = i < 8 ? g.enemies[i] : g.banks[i - 8];
    if (!e.active || e.dead || e.cool > 0) continue;
    let y = e.y + (i < 8 ? 1.12 * e.scale : 0);
    if (y < 0.48) continue;
    const dx = e.x - origin.x,
      dy = y - origin.y,
      dz = e.z - origin.z,
      len = Math.hypot(dx, dy, dz);
    const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / len;
    let err = Math.sqrt(Math.max(0, 2 - 2 * dot)) / (e.scale || 1);
    if (err < best) {
      best = err;
      tx = e.x;
      ty = y;
      tz = e.z;
      found = true;
      lead = e.stun > 0 ? 0 : e.move || 0;
    }
  }
  const sz = tracked ? origin.z : -0.68,
    sx = tracked ? origin.x : Math.min(0.4, g.span * 0.6),
    sy = tracked ? origin.y : 1.4;
  if (!found) {
    let d = 10 / Math.max(0.5, -dir.z);
    tx = origin.x + dir.x * d;
    ty = origin.y + dir.y * d;
    tz = origin.z + dir.z * d;
  }
  let duration = Math.hypot(tx - sx, ty - sy, tz - sz) / (23 + charge * 15);
  tx += Math.max(-6, Math.min(6, lead)) * duration * 0.65;
  launch(
    sx,
    sy,
    sz,
    (tx - sx) / duration,
    (ty - sy) / duration + 5 * duration,
    (tz - sz) / duration,
    -1,
    charge > 0.78 ? 2 : 1,
  );
  g.swipe = 1;
  g.cool = 0.245;
  g.shots++;
  g.sound(2);
  g.pulse(0.18, 35, 'right');
}
export function shield(on) {
  if (on && !G.block) {
    G.guard = G.time;
    G.sound(3);
  }
  G.block = on;
}
function fire(e, i) {
  let g = G,
    x = e.x - 0.37 * e.scale,
    y = e.y + 1.36 * e.scale,
    z = e.z + 0.3 * e.scale;
  let t = 1.58 - g.level * 0.037 - g.wave * 0.053 - (e.phase - 1) * 0.08;
  launch(
    x,
    y,
    z,
    (g.playerX - x) / t,
    (g.playerY - y) / t + 5 * t,
    (g.playerZ - z) / t,
    i,
    1,
  );
  e.toss = 1;
  g.sound(4);
}
function damage(e, n, slide = false) {
  const g = G;
  g.confirm = 1;
  e.hit = 1;
  e.hp = Math.max(0, e.hp - n);
  g.burst(e.x, e.y + e.scale, e.z, slide ? 28 : 14);
  if (!e.hp) {
    e.dead = 0.001;
    e.wind = 0;
  }
  if (!slide) {
    g.hits++;
    g.combo = Math.min(5, g.combo + 1);
  }
  const points = slide
    ? 350
    : (e.hp ? 50 : e.boss ? 500 : 100) * Math.max(g.combo, 1);
  g.score += points;
  g.sound(e.hp ? 5 : 6);
  g.pulse(0.28, 50, 'right');
  if (!slide) say('+' + points + (g.combo > 1 ? '   ×' + g.combo : ''), 0.48);
}
function slide(p) {
  const g = G;
  p.cool = 8;
  p.fall = 0.7;
  p.count = 0;
  g.slides++;
  g.score += 200;
  g.sound(9);
  say('AVALANCHE!   +200', 1);
}
function tickBank(p, dt) {
  if (!p.active) return;
  p.cool = Math.max(0, p.cool - dt);
  p.cover = Math.max(0, p.cover - dt);
  if (p.fall <= 0) return;
  p.fall -= dt;
  if (p.fall > 0) return;
  const g = G;
  p.cover = 4;
  g.shake = 0.25;
  g.burst(p.x, 0.7, -6, 46);
  for (const e of g.enemies)
    if (
      e.active &&
      !e.dead &&
      Math.abs(e.x - p.x) < (g.level === 7 ? 4.8 : 3.25)
    ) {
      damage(e, g.level === 7 ? 6 : 4, true);
      e.stun = 2.4;
      e.wind = 0;
      e.buried = 1;
    }
}
function updateEnemy(e, i, dt) {
  const g = G;
  if (e.dead) {
    e.dead += dt * 1.9;
    if (e.dead >= 1) e.active = false;
    return;
  }
  e.age += dt;
  e.hit = Math.max(0, e.hit - 4 * dt);
  e.toss = Math.max(0, e.toss - 3.1 * dt);
  if (e.stun > 0) {
    e.stun -= dt;
    e.move = 0;
    return;
  }
  e.buried = Math.max(0, e.buried - dt * 2);
  let a = e.age,
    l = g.level,
    w = g.walls[e.lane],
    boss = e.boss,
    prev = e.x;
  if (boss) {
    let phase = l === 8 ? Math.min(3, 1 + Math.floor((e.max - e.hp) / 7)) : 1;
    if (phase !== e.phase) {
      say(phase === 2 ? 'Santa on foot!' : 'Santa is furious!', 1);
      e.phase = phase;
      e.stun = 0.75;
      g.burst(e.x, e.y + 1, e.z, 34);
      g.sound(9);
    }
    // Integrate phase so Santa changes speed without teleporting.
    e.path +=
      dt *
      (l === 3
        ? 1.45
        : l === 4
          ? 0.35
          : l === 6
            ? 1.16
            : l === 7
              ? 0.49
              : 0.56 + 0.22 * phase);
    e.x = Math.sin(e.path) * g.span * (l === 1 ? 4 : 7.7);
    e.z = -10 + Math.sin(a * 1.75) * (l === 7 || l === 3 ? 2 : 1);
  } else {
    let f = l === 3 ? 1.85 : 0.83;
    e.x = w.x + Math.sin(a * f + i) * g.span * (l === 3 ? 1.65 : 0.68);
  }
  e.move = (e.x - prev) / dt;
  e.clock -= dt;
  const duck = !boss && w.active && e.clock > 1.55 && e.cycle > 0;
  const hide = boss === 2 && Math.abs(e.x) > g.span * 6.1 && e.clock > 1.1;
  const target = hide
    ? -1.93
    : duck
      ? -1.22
      : boss && (l === 6 || (l === 8 && e.phase === 1))
        ? 0.52 + 0.28 * Math.sin(a * 2)
        : 0;
  e.y += (target - e.y) * Math.min(1, dt * 10);
  if (a < 0) e.y = -1.6;
  e.wind = Math.max(0, 1 - e.clock / 0.88);
  if (e.clock <= 0) {
    fire(e, i);
    e.wind = 0;
    e.cycle++;
    if (e.burst > 0) {
      e.burst--;
      e.clock = e.burst ? 0.31 : 2.2;
    } else {
      if (boss)
        e.burst =
          l === 1
            ? +(e.cycle % 3 === 0)
            : l === 8
              ? e.phase
              : l === 4
                ? 0
                : l === 5
                  ? 2
                  : 1;
      e.clock = e.burst
        ? 0.34
        : boss
          ? l === 4
            ? 1.18
            : 1.85
          : 3.9 - l * 0.12 + 0.17 * i;
    }
  }
}
function ball(b, dt) {
  const g = G;
  b.age += dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt - 5 * dt * dt;
  b.vy -= 10 * dt;
  b.z += b.vz * dt;
  let x = b.x,
    y = b.y,
    z = b.z;
  if (y < 0 || z < -27 || b.age > 3) {
    b.active = false;
    if (y < 0) g.burst(x, 0, z, 7);
    return;
  }
  for (const p of g.banks)
    if (p.active) {
      if (
        p.cover > 0 &&
        Math.abs(z + 5) < 0.4 &&
        Math.abs(x - p.x) < 2.1 &&
        b.owner >= 0 &&
        y < 3.3
      ) {
        b.active = false;
        g.burst(x, y, z, 8);
        return;
      }
      if (
        b.owner < 0 &&
        p.cool <= 0 &&
        Math.abs(z - p.z) < 0.55 &&
        Math.abs(x - p.x) < 1.34 &&
        Math.abs(y - p.y) < 0.65
      ) {
        b.active = false;
        g.burst(x, y, z, 15);
        p.count += b.power;
        g.sound(5);
        if (p.count >= 3) slide(p);
        else say('Snowbank ' + p.count + '/3');
        return;
      }
    }
  if (b.owner < 0) {
    for (const w of g.walls)
      if (
        w.active &&
        Math.abs(z - w.z) < 0.29 &&
        Math.abs(x - w.x) < w.w &&
        y < w.h
      ) {
        b.active = false;
        g.burst(x, y, z, 9);
        return;
      }
    for (const e of g.enemies)
      if (
        e.active &&
        !e.dead &&
        Math.abs(z - e.z) < 0.58 * e.scale &&
        Math.abs(x - e.x) < 0.53 * e.scale &&
        y > e.y &&
        y < e.y + 1.78 * e.scale
      ) {
        b.active = false;
        damage(e, b.power);
        return;
      }
  } else if (z >= g.playerZ - 0.42) {
    let owner = g.enemies[b.owner];
    b.active = false;
    if (Math.abs(x - g.playerX) > 0.7 || Math.abs(y - g.playerY) > 0.98) return;
    if (g.block) {
      g.blocks++;
      g.recoil = 1;
      g.sound(7);
      g.pulse(0.6, 70, 'left');
      if (g.time - g.guard < 0.36 && owner.active && !owner.dead) {
        say('RETURN!', 0.6);
        g.score += 75;
        let t = 0.34;
        launch(
          x,
          y,
          z,
          (owner.x + owner.move * t * 0.6 - x) / t,
          (owner.y + owner.scale - y) / t + 5 * t,
          (owner.z - z) / t,
          -1,
          2,
        );
      } else say('Blocked!', 0.42);
    } else if (g.inv <= 0) {
      g.flash = 1;
      g.shake = 0.17;
      g.combo = 0;
      g.hp--;
      g.inv = 0.65;
      g.sound(8);
      g.pulse(0.7, 100, 'right');
      if (!g.hp) g.done = -1;
    }
  }
}
export function step(dt) {
  let g = G;
  if (g.done) return;
  g.time += dt;
  g.recoil = Math.max(0, g.recoil - 5 * dt);
  g.confirm = Math.max(0, g.confirm - 4 * dt);
  g.cool -= dt;
  g.inv -= dt;
  g.flash = Math.max(0, g.flash - dt * 2);
  g.swipe = Math.max(0, g.swipe - dt * 3.5);
  g.shake = Math.max(0, g.shake - dt);
  let alive = false;
  for (let i = 0; i < 8; i++)
    if (g.enemies[i].active) {
      alive = true;
      updateEnemy(g.enemies[i], i, dt);
    }
  for (const p of g.banks) tickBank(p, dt);
  for (const b of g.balls) if (b.active) ball(b, dt);
  if (!alive && !g.done) {
    if (g.delay <= 0) {
      g.delay = 1.22;
      for (const b of g.balls) b.active = false;
    }
    g.delay -= dt;
    if (g.delay <= 0) {
      if (g.wave === 5) g.done = 1;
      else wave();
    }
  }
}
