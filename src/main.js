import {makeCabinet} from './cabinet.js';
import { ControllerGate } from './tracking.js';
const gate = new ControllerGate();
let trackingHint = '';
import * as T from 'three';
import {
  V,
  world,
  group,
  box,
  cyl,
  ball,
  bake,
  ink,
  snow,
  red,
  gold,
  teal,
  hero,
  houses,
  roofs,
  flakes,
  setup,
} from './art.js';
import { rivals, makeKids, pose } from './kids.js';
import { audio, fx, hush, music } from './audio.js';
import { dt, advance, toss, arc, distance, palmAngle, screenThrow } from './physics.js';
import { setupTilt } from './tilt.js';
import { paintLite } from './lite.js';
let lite =
    location.hash === '#lite' ||
    document.documentElement.hasAttribute('data-lite'),
  checked = false;
function graphics(canvas) {
  if (lite) return null;
  for (const antialias of [true, false]) {
    try {
      const gl = canvas.getContext('webgl2', { antialias, alpha: false });
      if (gl)
        return new T.WebGLRenderer({
          canvas,
          context: gl,
          antialias,
          alpha: false,
        });
    } catch (e) {
      console.warn('3D startup', e);
    }
  }
  lite = true;
  return null;
}
const $ = (id) => document.getElementById(id),
  menu = document.querySelector('main'),
  canvas = $('game'),
  flat = $('flat'),
  renderer = graphics(canvas),
  cam = new T.PerspectiveCamera(64, 1, 0.03, 95),
  xr = renderer?.xr || { enabled: false };
if (renderer) {
  xr.enabled = true;
  xr.setFramebufferScaleFactor(0.88);
}
setup();
makeKids();
for (const e of rivals)
  e.root.visible = e.bank.visible = e.shadow.visible = false;
const deck = makeCabinet();
const tilt = setupTilt({ pause, resume, viewChange: () => {
  resetInput();
  resize();
} }),
  names = [
    'Mittens',
    'Packer',
    'Pistol',
    'Repeater',
    'Triple',
    'Frost',
    'Twins',
    'Gatling',
    'Avalanche',
  ],
  colors = [snow, snow, red, teal, gold, 0x96ecff, red, ink, 0xff792d];
let mode = 'menu',
  round = 0,
  score = 0,
  hp = 5,
  chain = 0,
  gear = 0,
  gift = false,
  clock = 0,
  wait = 0,
  immune = 0,
  deliveries = 0,
  total = 0,
  blocked = 0,
  returns = 0,
  slides = 0,
  hits = 0,
  guard = false,
  raised = -5,
  cool = 0,
  charge = 0,
  firing = false,
  hold = null,
  shieldId = null,
  aimX = 0,
  aimY = 0,
  portrait = false,
  px = 0,
  session = null,
  track = [],
  prev = {},
  backTime = 0,
  buttons = {},
  autoSide = 1,
  player = V(),
  shieldVel = V(),
  xrDir = V(),
  notice = '',
  until = 0;
let lastThrow = -1, palm = 0, pitch = null;
const side = () => $('left').checked ? -1 : 1;
function setHand(left) {
  $('left').checked = left;
  document.body.classList.toggle('southpaw', left);
  try { localStorage.setItem('evergreen.throwHand', left ? 'left' : 'right'); } catch {}
  resetInput();
  palm = 0;
  lastThrow = -1;
}
$('left').onchange = () => setHand($('left').checked);
const show = (s, len = 2) => {
  notice = s;
  until = clock + len;
};
const shield = group(),
  hand = group(),
  gun = group(hand),
  snowball = ball(hand, snow, 0, 0.09, -0.08, 0.172, 0.17, 0.176),
  mitten = group(hand);
ball(mitten, red, 0, 0.009, 0, 0.186, 0.154, 0.268);
ball(mitten, red, -0.082, 0.036, -0.047, 0.086, 0.099, 0.152);
for (let i = 0; i < 4; i++)
  ball(
    mitten,
    i % 2 ? red : 0xc51839,
    0,
    -0.022 - i * 0.019,
    0.128 + i * 0.029,
    0.178,
    0.151,
    0.112,
  );
for (let i = 0; i < 16; i++) {
  let a = (i * Math.PI) / 8;
  ball(
    mitten,
    snow,
    0.083 * Math.sin(a),
    0.071 * Math.cos(a),
    0.101,
    0.055,
    0.055,
    0.066,
  );
}
for (let j = 0; j < 7; j++)
  ball(
    mitten,
    gold,
    0.089 * Math.sin(j * 0.35),
    0.078 * Math.cos(j * 0.35),
    0.16,
    0.021,
    0.019,
    0.035,
  );
bake(mitten);
const arm=group(),shoulder=V(),elbow=V(),wrist=V(),up=V(0,1,0);
const upper=cyl(arm,0xbe1435,0,0,0,.175,1,.175);
const lower=cyl(arm,red,0,0,0,.15,1,.15);
const joint=ball(arm,0xd7193e,0,0,0,.18,.18,.18);
const fore=V(),pole=V(),across=V();
arm.visible=false;
function sleeve(mesh,a,b){
  fore.subVectors(b,a);
  mesh.position.copy(a).lerp(b,.5);
  mesh.scale.y=fore.length()+.025;
  mesh.quaternion.setFromUnitVectors(up,fore.normalize());
}
function drawArm(){
  arm.visible=mode==='play' && hand.visible && (gift||gear<2);
  if(!arm.visible)return;
  wrist.set(0,-.008,.145).applyQuaternion(hand.quaternion).add(hand.position);
  if(session){
    // The grip stays tracked. Solve the elbow between wrist and shoulder.
    across.set(1,0,0).applyQuaternion(xr.getCamera().quaternion);
    across.y=0;across.normalize().multiplyScalar(side());
    shoulder.copy(player).addScaledVector(across,.19);shoulder.y-=.21;
    fore.subVectors(wrist,shoulder);
    const span=fore.length();fore.normalize();
    pole.copy(across).multiplyScalar(.74);pole.y=-1;
    pole.addScaledVector(fore,-fore.dot(pole)).normalize();
    elbow.copy(shoulder).lerp(wrist,.51).addScaledVector(pole,Math.sqrt(Math.max(0,.31**2-(span*.5)**2)));
  }
  joint.position.copy(elbow);
  sleeve(upper,shoulder,elbow);sleeve(lower,elbow,wrist);
}
function posePitch(age,wind){
  const w=Math.min(.70,Math.tan(cam.fov*Math.PI/360));
  const u=Math.min(.67,Math.tan(cam.fov*Math.PI/360)*cam.aspect*.68);
  const a=screenThrow(side(),wind,age);
  shoulder.copy(player).add(V(u*.46*side(),-.19,-.115));
  elbow.copy(player).add(V(u*a.ex,w*a.ey,a.ez));
  hand.position.copy(player).add(V(u*a.x,w*a.y,a.z));
  hand.rotation.set(a.pitch,a.yaw,-side()*.17,'YXZ');
}

for (let i = 0; i < 5; i++) {
  let r = [0.882, 0.845, 0.81, 0.76, 0.716][i];
  cyl(
    shield,
    [ink, 0xe4b05e, ink, teal, 0x067997][i],
    0,
    0,
    -0.058 + i * 0.013,
    r,
    0.033,
    r,
  ).rotation.x = Math.PI / 2;
}
for (let i = 0; i < 24; i++) {
  let a = (i * Math.PI) / 12;
  ball(
    shield,
    i % 2 ? 0xffedcf : gold,
    0.396 * Math.cos(a),
    0.396 * Math.sin(a),
    -0.007,
    0.028,
    0.028,
    0.028,
  );
  if (i % 4 === 0) {
    let spike = group(shield);
    spike.rotation.z = a;
    box(spike, snow, 0, 0.148, 0.018, 0.028, 0.284, 0.013);
    for (let j of [-1, 1])
      for (let k = 0; k < 2; k++)
        box(
          spike,
          snow,
          0.037 * j,
          0.151 + 0.071 * k,
          0.018,
          0.023,
          0.119,
          0.018,
        ).rotation.z = -j * 0.75;
  }
}

ball(shield, gold, 0, 0, 0.038, 0.097, 0.097, 0.037);
bake(shield);
let casing = ball(gun, red, 0, 0.067, -0.14, 0.228, 0.214, 0.48),
  rotor = group(gun, 0, 0.081, -0.36),
  barrels = [];
let details = group(gun);
for (let z of [-0.264, -0.247, -0.071, -0.048])
  cyl(details, ink, 0, 0.07, z, 0.221, 0.019, 0.221).rotation.x = Math.PI / 2;
for (let j of [-1, 1]) {
  box(
    details,
    j === 1 ? gold : snow,
    j * 0.097,
    0.077,
    -0.15,
    0.038,
    0.067,
    0.156,
  );
  cyl(details, teal, j * 0.065, 0.112, -0.107, 0.05, 0.18, 0.05).rotation.x =
    Math.PI / 2;
}
cyl(details, ink, 0, 0.07, 0.071, 0.151, 0.058, 0.151).rotation.x = Math.PI / 2;
cyl(details, gold, 0, 0.07, 0.108, 0.128, 0.028, 0.128).rotation.x =
  Math.PI / 2;
cyl(details, 0x15587a, 0, 0.07, 0.126, 0.099, 0.017, 0.099).rotation.x =
  Math.PI / 2;
box(details, 0x7effee, 0, 0.074, 0.136, 0.063, 0.009, 0.012, true).rotation.z =
  0.64;
for (let i = 0; i < 3; i++)
  ball(details, snow, 0, 0.17, -0.067 - 0.082 * i, 0.098, 0.112, 0.104);
bake(details);
for (let i = 0; i < 6; i++) {
  const a = (i * Math.PI) / 3,
    b = group(rotor, 0.065 * Math.sin(a), 0.065 * Math.cos(a), 0);
  cyl(b, ink, 0, 0, 0, 0.063, 0.249, 0.063).rotation.x = Math.PI / 2;
  for (let j = 0; j < 3; j++)
    cyl(
      b,
      j ? teal : gold,
      0,
      0,
      -0.12 + j * 0.032,
      0.076,
      0.018,
      0.076,
    ).rotation.x = Math.PI / 2;
  barrels.push(bake(b));
}
casing.material = casing.material.clone();
function parcel(p) {
  let g = group(p);
  box(g, red, 0, 0, 0, 0.31, 0.26, 0.28);
  box(g, gold, 0, 0, 0, 0.064, 0.27, 0.29);
  box(g, gold, 0, 0, 0, 0.32, 0.27, 0.056);
  for (let i of [-1, 1])
    ball(g, gold, i * 0.055, 0.17, 0, 0.13, 0.081, 0.08).rotation.z = i * 0.35;
  return bake(g);
}
let present = parcel(hand);
let savedLeft = false;
try { savedLeft = localStorage.getItem('evergreen.throwHand') === 'left'; } catch {}
setHand(savedLeft);
function poseHand() {
  const manual = gift || gear < 2;
  const angle = manual ? palm : 0;
  mitten.scale.set(side(), manual ? -1 : 1, 1);
  mitten.rotation.z = angle * side();
  for (const item of [snowball, present]) {
    const d = item === present ? 0.114 : 0.09;
    item.position.set(side()*Math.sin(angle)*d,-Math.cos(angle)*d,-0.105);
  }
}
present.scale.setScalar(0.59);
present.position.set(0, 0.114, -0.084);
const twin = gun.clone();
world.add(twin);
twin.visible = false;
let shots = [],
  dust = [],
  pool = [],
  powder = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: snow }),
    320,
  ),
  dummy = new T.Object3D();
world.add(powder);
powder.count = 0;
powder.frustumCulled = false;
function spray(p, n = 14, s = 1) {
  for (let i = 0; i < n && dust.length < 320; i++)
    dust.push({
      p: p.clone(),
      v: V(Math.random() * 5 - 2.5, Math.random() * 4, Math.random() * 5 - 2.5),
      life: 0.23 + Math.random() * 0.36,
      s: s * (0.03 + Math.random() * 0.081),
    });
}
function puff(h) {
  for (let i = dust.length - 1; i >= 0; i--) {
    let a = dust[i];
    a.life -= h;
    if (a.life < 0) {
      dust.splice(i, 1);
      continue;
    }
    a.v.y -= 10 * h;
    a.p.addScaledVector(a.v, h);
    dummy.position.copy(a.p);
    dummy.scale.setScalar(a.s * Math.min(1, a.life * 6));
    dummy.updateMatrix();
    powder.setMatrixAt(i, dummy.matrix);
  }
  powder.count = dust.length;
  powder.instanceMatrix.needsUpdate = true;
}
function fire(p, v, k) {
  let o = pool.pop() || {
    b: ball(world, snow, 0, 0, 0, 1, 1, 1),
    pack: parcel(world),
  };
  o.b.visible = k !== -2;
  o.pack.visible = k === -2;
  o.obj = o.b.visible ? o.b : o.pack;
  o.obj.position.copy(p);
  o.p = o.obj.position;
  o.v = v;
  o.k = k;
  o.r = k === 8 ? 0.28 : k === -1 ? 0.122 : k === -2 ? 0.16 : 0.079;
  o.b.scale.setScalar(2 * o.r);
  if (!o.b.userData.own) {
    o.b.material = o.b.material.clone();
    o.b.userData.own = true;
  }
  o.b.material.color.set(k === 5 ? 0x47edff : k === -1 ? 0xffdbdd : snow);
  o.dead = false;
  shots.push(o);
}
function recycle(i) {
  let a = shots[i];
  a.obj.visible = false;
  pool.push(a);
  shots.splice(i, 1);
}
function clear() {
  while (shots.length) recycle(0);
  dust.length = 0;
}
for (let r of roofs) {
  r.mound = ball(world, snow, r.x, 0, r.z + 1.75, 5.7, 2.18, 2.5);
  r.mound.visible = false;
}
const craters = Array.from({ length: 14 }, () => {
  let b = ball(world, 0x799cdb, 0, 0, 0, 0.35, 0.014, 0.3);
  b.visible = false;
  return b;
});
let craterId = 0;
function resetRoof(r) {
  r.obj.position.set(r.x, r.y, r.z);
  r.obj.visible = true;
  r.power = 0;
  r.time = -1;
  r.mound.visible = false;
}
function give(n, combo = false) {
  if (combo) chain = Math.min(chain + 1, 10);
  score += n * (combo ? chain : 1);
  tilt.score(score);
}
function pulse(s = 0.33, d = 55) {
  if (session) {
    for (let a of session.inputSources)
      a.gamepad?.hapticActuators?.[0]?.pulse(s, d)?.catch(() => {});
  } else tilt.haptics(s, d);
}
function award(point, label) {
  if (session) return;
  const q = point.clone().project(cam),
    item = document.createElement('div');
  item.className = 'award';
  item.textContent = label;
  item.style.left = T.MathUtils.clamp((q.x + 1) * 50, 9, 91) + '%';
  item.style.top = T.MathUtils.clamp((1 - q.y) * 50, 24, 88) + '%';
  $('hud').append(item);
  setTimeout(() => item.remove(), 940);
}
function pain(e, value = 1, bonus = 100) {
  if (e.state === 'hit') return;
  e.health -= value;
  spray(e.root.position.clone().add(V(0, 1, 0)), 28);
  fx('hit', e.root.position);
  pulse();
  hits++;
  if (e.health <= 0) {
    set(e, 'hit', 0.84);
    give(bonus, true);
    award(V(e.x, 1.86, e.z), '+' + bonus * chain);
    fx('voice', e.root.position, 0.85 + e.i * 0.11);
  } else {
    give(50);
    award(V(e.x, 1.86, e.z), '+50');
    set(e, 'stun', 0.65);
  }
}
function set(e, state, len) {
  e.state = state;
  e.age = 0;
  e.len = len;
}
function begin() {
  for (let c of craters) c.visible = false;
  round++;
  pitch=null;
  gear = round - 1;
  gift = false;
  wait = 0;
  clear();
  immune = 1;
  hp = Math.min(5, hp + 1);
  for (let r of roofs) resetRoof(r);
  for (let h of houses) {
    h.mark.visible = true;
    h.lamp.visible = false;
  }
  let n = Math.min(5, 2 + Math.floor(round / 2));
  rivals.forEach((e, i) => {
    let x = (i - (n - 1) * 0.5) * (n < 4 ? 3 : 2.31),
      z = -4.88 - (i % 2) * 0.83;
    Object.assign(e, {
      base: x,
      x,
      z,
      to: x,
      health: round >= 6 && i % 2 ? 3 : round >= 3 ? 2 : 1,
      y: -1.3,
      frozen: 0,
      dodge: 0,
    });
    e.root.visible = e.shadow.visible = e.bank.visible = i < n;
    e.bank.position.set(x, 0.03, z + 0.85);
    e.root.scale.setScalar([1.16, 1.09, 1.32, 1, 1.23][i]);
    set(e, 'hide', 0.34 + i * 0.39);
    pose(e, clock);
  });
  fx('unlock');
  show(
    round === 1
      ? 'Hit the striped roofs twice'
      : 'Unlocked   •   ' + names[gear],
    2.2,
  );
}
function walk(e) {
  let bound = portrait ? 5.5 : 5.95;
  e.from = e.x;
  e.to = T.MathUtils.clamp(e.base + (Math.random() - 0.5) * 3.8, -bound, bound);
  if (roofs.some((r) => r.mound.visible && Math.abs(e.to - r.x) < 2.6))
    e.to = e.base;
  set(e, 'run', 0.41 + Math.abs(e.to - e.x) / (e.i === 3 ? 5 : 2.8));
}
function think(e) {
  if (
    e.root.visible &&
    e.state === 'run' &&
    Math.floor((e.age + dt) * 5) !== Math.floor(e.age * 5)
  )
    fx('step', e.root.position);
  if (!e.root.visible) return;
  if (e.frozen > 0) {
    e.frozen -= dt;
    return;
  }
  e.age += dt;
  if (e.age >= e.len) {
    switch (e.state) {
      case 'hit':
        e.root.visible = e.shadow.visible = false;
        return;
      case 'hide':
        set(e, 'peek', 0.45 + Math.random() * 0.39);
        break;
      case 'peek':
        if (Math.random() < 0.36) walk(e);
        else set(e, 'pack', 0.44);
        break;
      case 'run':
        set(e, 'pack', 0.48);
        break;
      case 'pack':
        set(e, 'aim', 0.91 - 0.034 * round + e.i * 0.045);
        fx('pack', e.root.position);
        break;
      case 'aim': {
        if (e.i === 4 && Math.random() < 0.27) {
          set(e, 'hide', 0.64);
          break;
        }
        let p = e.hand.getWorldPosition(V()),
          spread = 0.83 - round * 0.058;
        let target = player
          .clone()
          .add(
            V(
              (Math.random() - 0.5) * spread,
              -0.17 + (Math.random() - 0.5) * spread,
              0,
            ),
          );
        let v = arc(
          p,
          target,
          Math.max(8 + round * 0.68, Math.sqrt(p.distanceTo(target) * 11.5)),
        );
        fire(p, v, -1);
        fx('incoming', p);
        set(e, 'release', 0.41);
        break;
      }
      default:
        if (Math.random() < 0.55) walk(e);
        else set(e, 'hide', 0.65 + Math.random() * 1.28);
    }
  }
  if (e.state === 'run')
    e.x = T.MathUtils.lerp(
      e.from,
      e.to,
      T.MathUtils.smoothstep(e.age / e.len, 0, 1),
    );
  if (
    e.state === 'peek' &&
    clock > e.dodge &&
    shots.some((a) => a.k >= 0 && a.p.distanceTo(e.root.position) < 2.45) &&
    Math.random() < 0.04
  ) {
    e.dodge = clock + 3;
    set(e, 'hide', 0.61);
  }
  e.y = T.MathUtils.damp(
    e.y,
    e.state === 'hide' ? -1.27 : e.state === 'peek' ? -0.36 : 0,
    11,
    dt,
  );
  pose(e, clock);
}
function roofsStep() {
  for (let r of roofs) {
    if (r.time < 0) continue;
    r.time += dt;
    if (r.time < 0.38) {
      if (Math.random() < 0.17)
        spray(V(r.x + 5 * (Math.random() - 0.5), r.y, r.z), 3, 0.6);
      r.obj.position.x = r.x + 0.06 * Math.sin(r.time * 65);
      continue;
    }
    let t = r.time - 0.38;
    if (!r.mound.visible) {
      r.obj.position.set(r.x, r.y - 6 * t * t, r.z + 2.3 * t);
      if (Math.random() < 0.3) spray(r.obj.position, 3, 1.6);
      if (r.obj.position.y < 0.8) {
        r.obj.visible = false;
        r.mound.visible = true;
        slides++;
        for (let i = -2; i <= 2; i++) spray(V(r.x + i, 0.4, r.z + 1.75), 35, 2);
        let n = 0;
        for (let e of rivals)
          if (
            e.root.visible &&
            e.state !== 'hit' &&
            Math.abs(e.x - r.x) < 3.28 &&
            Math.abs(e.z - r.z - 1.75) < 2.85
          ) {
            pain(e, 9, 350);
            n++;
          }
        show(n ? 'Avalanche!   × ' + n : 'Fresh cover!', 1.4);
        if (n >= 3) give(1500);
        pulse(0.6, 160);
      }
    } else if (t > 5) ((r.mound.visible = false), (r.time = -1));
  }
}
function impact(a, last) {
  let { p, k, v, r } = a;
  if (k === -1) {
    let norm = V(0, 0, 1).applyQuaternion(shield.quaternion),
      q = p.clone().sub(shield.position),
      d = q.dot(norm);
    if (
      guard &&
      Math.abs(d) < r + 0.04 &&
      q.addScaledVector(norm, -d).length() < 0.43 + r
    ) {
      let parry = clock - raised < 0.31 || shieldVel.length() > 1.45;
      blocked++;
      pulse(0.54, 94);
      fx(parry ? 'parry' : 'block');
      spray(p);
      if (parry) {
        returns++;
        v.reflect(norm).addScaledVector(shieldVel, 0.58);
        v.y += 1.25;
        v.clampLength(10, 23);
        a.k = 0;
        give(400);
        show('Perfect return!', 1);
        return false;
      }
      return true;
    }
    let body = player.clone();
    body.y -= 0.35;
    if (distance(last, p, player) < 0.31 || distance(last, p, body) < 0.41) {
      if (immune <= 0) {
        hp--;
        immune = 0.76;
        chain = 0;
        fx('hurt');
        $('hud').classList.remove('hurt');
        void $('hud').offsetWidth;
        $('hud').classList.add('hurt');
        pulse(0.76, 160);
        show('Snowed!   −1', 0.69);
      }
      return true;
    }
  } else {
    for (let b of shots)
      if (!b.dead && b.k === -1 && b.p.distanceTo(p) < b.r + r) {
        b.dead = true;
        give(300);
        award(p, 'Intercept  +300');
        return true;
      }
    for (let h of houses)
      if (k === -2 && h.mark.visible && p.distanceTo(h.mark.position) < 0.84) {
        h.mark.visible = false;
        h.lamp.visible = true;
        deliveries++;
        give(250);
        fx('gift', p);
        let all = houses.every((o) => o.lamp.visible);
        if (all) give(2500);
        show(all ? 'Street lit!   +2,500' : 'Delivered!   +250');
        return true;
      }
    for (let roof of roofs)
      if (
        roof.obj.visible &&
        roof.time < 0 &&
        Math.abs(p.x - roof.x) < 3.21 &&
        Math.abs(p.z - roof.z) < 0.62 &&
        Math.abs(p.y - roof.y + 0.18) < 0.74
      ) {
        if (k !== -2) {
          roof.power += k === 8 ? 2 : 1;
          if (roof.power >= 2) {
            roof.time = 0;
            fx('slide', p);
            for (let other of roofs)
              if (
                other !== roof &&
                Math.abs(roof.x - other.x) < 7 &&
                other.power === 1 &&
                other.time < 0 &&
                other.obj.visible
              ) {
                other.time = 0;
                other.power = 2;
                show('Chain reaction!');
              }
          } else {
            show('One more roof hit!', 1.4);
            roof.obj.position.y -= 0.16;
            fx('pack', p);
          }
        }
        return true;
      }
    if (k !== -2)
      for (let e of rivals)
        if (e.root.visible && e.state !== 'hit' && e.y > -0.94) {
          let mid = V(e.x, e.y + 0.89 * e.root.scale.x, e.z);
          mid.y = T.MathUtils.clamp(
            p.y,
            e.y + 0.37,
            e.y + 1.39 * e.root.scale.x,
          );
          if (distance(last, p, mid) < 0.37 * e.root.scale.x + r) {
            pain(e, k === 8 ? 3 : 1, p.y > e.y + 1.36 ? 175 : 100);
            if (k === 5) e.frozen = 1.4;
            return true;
          }
        }
    for (let h of houses)
      if (Math.abs(p.x - h.x) < 3.1 && p.z < h.z - 0.34 && p.y < 5) return true;
  }
  if (k !== -2)
    for (let e of rivals)
      if (
        e.bank.visible &&
        Math.abs(p.x - e.bank.position.x) < 1 &&
        Math.abs(p.z - e.bank.position.z) < 0.405 &&
        p.y < 0.51 + r
      )
        return true;
  for (let o of roofs)
    if (
      o.mound.visible &&
      Math.abs(p.x - o.x) < 2.52 &&
      Math.abs(p.z - o.z - 1.75) < 0.84 &&
      p.y < 1
    )
      return true;
  return p.y < r || p.z > 9 || p.z < -20 || Math.abs(p.x) > 18;
}
function tick() {
  clock += dt;
  immune -= dt;
  cool -= dt;
  if (firing) charge += dt;
  if (firing && [3, 6, 7].includes(gear) && !gift && cool <= 0) launch();
  for (let e of rivals) think(e);
  roofsStep();
  for (let i = shots.length - 1; i >= 0; i--) {
    let a = shots[i],
      last = a.p.clone();
    advance(a.p, a.v);
    if (a.k === -2) a.obj.rotation.x += dt * 4;
    if (a.dead || impact(a, last)) {
      if (a.p.y < a.r) {
        let c = craters[craterId++ % craters.length];
        c.position.set(a.p.x, 0.014, a.p.z);
        c.visible = true;
      }
      spray(a.p);
      if (!a.dead && a.k !== -1) fx('hit', a.p);
      recycle(i);
    }
  }
  if (hp <= 0) return finish(false);
  if (rivals.every((e) => !e.root.visible)) {
    if (!wait) {
      wait = clock + 3;
      show('Clear!   •   Deliver bonus gifts', 2.94);
    }
    if (clock > wait) {
      if (round === 9) finish(true);
      else begin();
    }
  }
}
function finish(win) {
  clear();
  powder.count = 0;
  for (let e of rivals)
    e.root.visible = e.shadow.visible = e.bank.visible = false;
  mode = 'end';
  resetInput();
  fx(win ? 'win' : 'lost');
  tilt.gameOver(score);
  $('tag').textContent = win
    ? '★  EVERGREEN CHAMPION  ★'
    : 'ROUND ' + round + '  •  ' + score.toLocaleString() + ' POINTS';
  $('sub').textContent =
    score +
    ' pts · ' +
    hits +
    ' hits · ' +
    blocked +
    ' blocks · ' +
    returns +
    ' returns · ' +
    deliveries +
    ' gifts · ' +
    slides +
    ' slides';
  $('go').textContent = tilt.embedded ? 'Back to arcade' : 'Play again';
  layout();
}
function resetInput() {
  pitch=null;lastThrow=-1;
  shieldVel.set(0, 0, 0);
  firing = guard = false;
  hold = shieldId = null;
  charge = 0;
  buttons = {};
  track = [];
  prev = {};
}
function start() {
  if (mode === 'end' && tilt.embedded) {
    if (session) session.end();
    else window.tilt?.exit?.();
    return;
  }
  audio();
  if (mode === 'pause') return resume();
  mode = 'play';
  score =
    round =
    chain =
    clock =
    slides =
    total =
    hits =
    blocked =
    returns =
    deliveries =
    px =
    cool =
      0;
  hp = 5;
  lastThrow = -1;
  resetInput();
  tilt.start();
  layout();
  begin();
}
function pause() {
  if (mode !== 'play') return;
  mode = 'pause';
  resetInput();
  hush();
  $('tag').textContent = 'TIME OUT   •   ROUND ' + round;
  $('go').textContent = 'Resume';
  $('sub').textContent = score + ' points';
  layout();
}
function resume() {
  if (session && !gate.neutral) return;
  if (mode !== 'pause') return;
  mode = 'play';
  audio();
  layout();
}
function layout() {
  let active = mode === 'play';
  menu.hidden = active || !!session;
  menu.dataset.mode = mode;
  $('hud').hidden = !active || !!session;
  hero.visible = !session && !active && mode !== 'pause';
  hand.visible = active;
  shield.visible = active;
  twin.visible = false;
  resize();
}
function resize() {
  if (xr.isPresenting) return;
  portrait = innerHeight > innerWidth;
  const ratio = Math.min(
    devicePixelRatio || 1,
    1.55,
    Math.sqrt(3200000 / Math.max(1, innerWidth * innerHeight)),
  );
  if (!lite) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
  } else {
    flat.width = Math.max(1, Math.floor(innerWidth * ratio));
    flat.height = Math.max(1, Math.floor(innerHeight * ratio));
    canvas.style.width = flat.style.width = innerWidth + 'px';
    canvas.style.height = flat.style.height = innerHeight + 'px';
  }
  deck.mount(tilt.view==='cabinet', lite ? flat : canvas);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = portrait
    ? 92
    : Math.max(52, (2 * Math.atan(1.12 / cam.aspect) * 180) / Math.PI);
  cam.updateProjectionMatrix();
  aimX = innerWidth / 2;
  aimY = innerHeight / 2;
  hero.position.set(
    portrait ? 0 : 1.53,
    portrait ? -0.23 : 0,
    portrait ? -0.45 : -1.09,
  );
}
function choose(i) {
  if(pitch)return;
  gift = false;
  gear = (i + round) % round;
  fx('pack');
  show(names[gear], 1);
}
function toggleGift() {
  if(pitch)return;
  gift = !gift;
  fx('pack');
  show(gift ? 'Aim for gold stars' : names[gear], 1.2);
}
function block(v) {
  if (!guard && v) raised = clock;
  guard = v;
}
function launch(flick = 0, velocity) {
  if (mode !== 'play' || cool > 0) return;
  let k = gift ? -2 : gear,
    auto = k >= 2,
    p = hand.position.clone(),
    v;
  if (!auto) {
    poseHand();
    p.copy((gift ? present : snowball).getWorldPosition(V()));
    lastThrow = clock;
  }
  if (session) {
    if (k === 6 && autoSide < 0 && twin.visible) {
      p.copy(twin.position);
      v = V(0, 0, -24).applyQuaternion(twin.quaternion);
      v.y += 1.55;
    } else if (!auto && velocity) v = velocity;
    else {
      p.addScaledVector(xrDir, 0.44);
      v = xrDir.clone().multiplyScalar(k === 8 ? 16 : 24);
      v.y += 1.55;
    }
  } else {
    let ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2((aimX / innerWidth) * 2 - 1, 1 - (aimY / innerHeight) * 2),
      cam,
    );
    let z = -5.4,
      min = Infinity;
    for (let o of [
      ...rivals.filter((e) => e.root.visible).map((e) => V(e.x, e.y + 1, e.z)),
      ...roofs.map((r) => V(r.x, r.y, r.z)),
      ...houses.map((h) => h.mark.position),
    ]) {
      let d = ray.ray.distanceToPoint(o);
      if (d < min) {
        z = o.z;
        min = d;
      }
    }
    let target = ray.ray.at((z - cam.position.z) / ray.ray.direction.z, V());
    let speed = auto
      ? k === 8
        ? 17
        : 24
      : Math.min(25, (portrait ? 16 : 12.8) + charge * 9 + flick);
    if (k === 6 && autoSide < 0) p.copy(twin.position);
    v = arc(p, target, speed);
  }
  if (k === 4)
    for (let a of [-0.095, 0.095])
      fire(p, v.clone().applyAxisAngle(V(0, 1, 0), a), k);
  fire(p, v, k);
  total++;
  autoSide *= -1;
  cool =
    k === -2
      ? 0.38
      : [0.33, 0.15, 0.27, 0.154, 0.51, 0.43, 0.124, 0.081, 0.77][k];
  fx(auto ? 'fire' : 'throw', null, 1 + gear * 0.064);
  pulse(0.21, 38);
}

function aim(e) {
  aimX = e.clientX;
  aimY = e.clientY;
}
function grab() {
  if(pitch)return;
  if (mode !== 'play') return;
  firing = true;
  charge = 0;
  fx('pack');
}
function release(speed = 0, vel) {
  if (firing) {
    if (!session && (gear<2||gift) && cool<=0 && !pitch) {
      const wind=Math.min(1,charge*5);
      pitch={when:clock+.14,wind,x:aimX,y:aimY,speed:speed+charge*9};
    } else if(!pitch) launch(speed, vel);
    firing = false;
    charge = 0;
  }
}
function capturePointer(e) {
  // Forwarded cabinet rays are synthetic and have no native capture slot.
  if(e.isTrusted)try { e.currentTarget?.setPointerCapture?.(e.pointerId); } catch {}
}
function shieldPress(e) {
  e.preventDefault();
  capturePointer(e);
  shieldId = e.pointerId;
  block(true);
}
$('block').onpointerdown = shieldPress;
deck.surface.onpointerdown = canvas.onpointerdown = (e) => {
  if (session) return;
  if (tilt.view==='cabinet') {
    const id=deck.hit(e.clientX,e.clientY);
    if (mode!=='play') {
      if(id==='swap')setHand(side()>0);
      else start();
      return;
    }
    if(id==='shield')return shieldPress(e);
    if(id==='gear')return choose(gear+1);
    if(id==='gift')return toggleGift();
  }
  if (mode !== 'play') return;
  if (e.button === 2) return shieldPress(e);
  if (hold) return;
  capturePointer(e);
  aim(e);
  hold = { id: e.pointerId, y: aimY, t: performance.now() };
  grab();
};
deck.surface.onpointermove = canvas.onpointermove = (e) => {
  if (e.pointerId !== shieldId && (!hold || e.pointerId === hold.id)) aim(e);
};
window.onpointerup = (e) => {
  if (e.pointerId === shieldId) {
    block(false);
    shieldId = null;
  }
  if (e.pointerId === hold?.id) {
    aim(e);
    release(
      Math.max(0, ((hold.y - aimY) * 7) / (performance.now() - hold.t + 1)),
    );
    hold = null;
  }
};
window.onpointercancel = () => resetInput();
window.oncontextmenu = (e) => e.preventDefault();
window.onkeydown = (e) => {
  if (e.repeat || session || $('panel').open) return;
  if (e.code==='Space' || e.code==='Enter' || e.code.startsWith('Arrow')) e.preventDefault();
  if(mode!=='play' && (e.code==='Space'||e.code==='Enter'))return start();
  buttons[e.code] = true;
  if(mode==='play' && e.code==='KeyX')block(true);
  if(mode==='play' && e.code==='KeyE')choose(gear+1);
  if (['KeyP', 'Escape'].includes(e.code)) {
    if (mode === 'pause') resume();
    else pause();
    return;
  }
  if (mode !== 'play') return;
  if (e.code === 'Space') {
    e.preventDefault();
    if(!hold)grab();
  }
  if (e.code === 'KeyG') toggleGift();
  if (+e.key > 0 && +e.key <= round) choose(+e.key - 1);
};
window.onkeyup = (e) => {
  if(!session && buttons[e.code]){
    if(e.code==='Space'&&!hold)release();
    if(e.code==='KeyX')block(false);
  }
  buttons[e.code]=false;
};
window.addEventListener('blur',()=>{if(!session)resetInput()});
window.onwheel = (e) => {
  if (mode === 'play') choose(gear + Math.sign(e.deltaY));
};
$('gift').onclick = toggleGift;
$('gear').onclick = () => choose(gear + 1);
$('pause').onclick = pause;
$('go').onclick = start;
for (let id of ['help', 'opts'])
  $(id).onclick = () => {
    $('settings').hidden = id === 'help';
    $('instructions').hidden = id !== 'help';
    if ($('panel').showModal) $('panel').showModal();
    else $('panel').setAttribute('open', '');
  };
$('done').onclick = () =>
  $('panel').close ? $('panel').close() : $('panel').removeAttribute('open');
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !session) pause();
});
const plane = document.createElement('canvas');
plane.width = 1024;
plane.height = 192;
const ctx = plane.getContext('2d'),
  map = new T.CanvasTexture(plane);
map.colorSpace = T.SRGBColorSpace;
map.minFilter = T.LinearFilter;
map.generateMipmaps = false;
const hud = new T.Mesh(
  new T.PlaneGeometry(1.46, 0.274),
  new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  }),
);
hud.renderOrder = 30;
cam.add(hud);
world.add(cam);
// The target follows head position but stays to the right of the arena.
// It can be used even while tracking has been lost on both controllers.
const exitCanvas = document.createElement('canvas');
exitCanvas.width = 512;
exitCanvas.height = 192;
const pen = exitCanvas.getContext('2d');
const exitMap = new T.CanvasTexture(exitCanvas);
exitMap.colorSpace = T.SRGBColorSpace;
exitMap.generateMipmaps = false;
exitMap.minFilter = T.LinearFilter;
const exitSign = new T.Mesh(new T.PlaneGeometry(.66,.2475),
  new T.MeshBasicMaterial({map:exitMap,depthTest:false,depthWrite:false}));
exitSign.visible = false;
exitSign.renderOrder = 32;
world.add(exitSign);
const exitOffset = V(1.1,.25,-1.3), exitForward = V(), exitQ = new T.Quaternion();
let lastExitFrame = 0, lastExitStep = -1;
function exitTarget(pose,t) {
  exitSign.position.copy(player).add(exitOffset);
  exitSign.lookAt(player);
  exitForward.set(0,0,-1).applyQuaternion(exitQ.copy(pose.transform.orientation));
  const looking = exitForward.dot(exitOffset)/exitOffset.length() > .996;
  if(!looking||t-lastExitFrame>500) backTime=0;
  lastExitFrame=t;
  if(looking&&!backTime)backTime=t;
  const progress=looking?(t-backTime)/1500:0;
  const step=Math.floor(progress*48);
  if(step!==lastExitStep){
    lastExitStep=step;
    pen.fillStyle='#0a2048'; pen.fillRect(0,0,512,192);
    pen.fillStyle='#fff'; pen.textAlign='center';pen.font='52px L, sans-serif';
    pen.fillText('ARCADE',256,72);
    pen.font='32px L, sans-serif';pen.fillText('Look here for 1.5s',256,127);
    pen.fillStyle='#385579';pen.fillRect(30,151,452,16);
    pen.fillStyle='#c3fc4e';pen.fillRect(30,151,452*Math.min(1,progress),16);
    exitMap.needsUpdate=true;
  }
  if(progress<1)return false;
  backTime=0;
  session.end().catch(()=>{});
  return true;
}
let lastText = '';
function hudXR() {
  let a =
    mode === 'play'
      ? 'Mary  ♥ ' +
        hp +
        '     •     ' +
        score +
        ' pts     •     ' +
        round +
        ' / 9     •     ' +
        (gift ? 'Gift' : names[gear])
      : mode === 'pause'
        ? (side() < 0 ? 'Left hand' : 'Right hand') + '  •  Paused'
        : score + ' points';
  let b =
    mode === 'play'
      ? clock < until
        ? notice
        : 'A / X   Gear      •      Off trigger   Gift      •      Grip   Pause'
      : mode === 'pause' ? 'B / Y   Switch hands     •     Shield grip   Resume'
      : mode === 'end' && tilt.embedded
        ? 'Look right to return to Arcade'
        : 'Trigger to continue    •    Look right to exit';
  if ($('counter').checked && clock >= until)
    b =
      fps +
      ' FPS   •   ' +
      total +
      ' shots   •   ' +
      blocked +
      ' blocks   •   ' +
      deliveries +
      ' deliveries';
  if (trackingHint && mode !== 'end') {
    a = trackingHint;
    b = 'Look right to exit';
  }
  hud.position.set(0, mode === 'play' ? 0.68 : 0, -1.75);
  if (a + b === lastText) return;
  lastText = a + b;
  ctx.clearRect(0, 0, 1024, 192);
  ctx.fillStyle = '#102355c0';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'white';
  ctx.font = '52px L, sans-serif';
  ctx.fillText(a, 512, 77);
  ctx.fillStyle = '#ffe47b';
  ctx.font = '32px L,sans-serif';
  ctx.fillText(b, 512, 148);
  map.needsUpdate = true;
}
let triedXR=false;
async function offer() {
  try {
    $('vr').hidden = !(
      !lite &&
      navigator.xr &&
      (window.tilt
        ? window.tilt.capabilities?.immersive === true
        : window === top) &&
      (await navigator.xr.isSessionSupported('immersive-vr'))
    );
    const direct=window.tilt?.capabilities?.immersive===true && !$('vr').hidden;
    document.body.classList.toggle('vr-launch',direct);
    if(direct && !triedXR && !session && mode==='menu') {
      triedXR=true;
      $('vr').textContent='Play in VR';
      $('go').textContent='Play on screen';
      // A new origin may require its own click even after a gallery selection.
      if(navigator.userActivation?.isActive) void enterXR();
    }
  } catch {}
}
window.tilt?.on?.('capabilities', offer);
window.tilt?.on?.('init', offer);
$('vr').onclick = enterXR;
async function enterXR() {
  if(session || $('vr').disabled || lite || (window.tilt && !window.tilt.capabilities?.immersive))return;
  let s;
  $('vr').disabled = true;
  try {
    s = await navigator.xr.requestSession('immersive-vr', {
      requiredFeatures: ['local-floor'],
    });
    audio();
    s.addEventListener(
      'end',
      () => {
        if(session!==s)return;
        session = null;
        trackingHint = '';
        resetInput();
        backTime = 0;
        pause();
        cam.quaternion.identity();
        cam.scale.setScalar(1);
        layout();
        window.tilt?.exit?.();
      },
      { once: true },
    );
    s.addEventListener('visibilitychange', () => {
      if (s.visibilityState !== 'visible') {
        loseTracking();
        backTime = 0;
      }
    });
    await xr.setSession(s);
    gate.reset();
    trackingHint = '';
    session = s;
    xr.setFoveation(0.48);
    if (mode === 'menu' || mode === 'end') start();
    else resume();
    layout();
  } catch (err) {
    console.warn(err);
    if (s) await s.end().catch(() => {});
    $('vr').textContent = 'Retry VR';
    $('sub').textContent =
      'VR unavailable. Check headset permission or play on screen.';
  } finally {
    $('vr').disabled = false;
  }
};
function loseTracking() {
  gate.sample(false, {});
  trackingHint = 'Reconnect both controllers';
  pause();
  resetInput();
  hand.visible = shield.visible = twin.visible = false;
}
function tracked(frame, t, delta) {
  let space = xr.getReferenceSpace(),
    pose = frame.getViewerPose(space);
  if (!pose || session.visibilityState !== 'visible') {
    loseTracking();
    backTime = 0;
    return;
  }
  player.copy(pose.transform.position);
  if(exitTarget(pose,t))return;
  let seen = false,
    offSeen = false,
    keys = {};
  for (let c of session.inputSources) {
    if (!c.gamepad || c.hand || !['left','right'].includes(c.handedness)) continue;
    let grip = c.gripSpace && frame.getPose(c.gripSpace, space),
      ray = frame.getPose(c.targetRaySpace, space);
    if (!grip || !ray) continue;
    let btn = (i) => !!c.gamepad?.buttons[i]?.pressed,
      off = c.handedness === ($('left').checked ? 'right' : 'left'),
      obj = off ? shield : hand;

    keys.gear ||= btn(4);
    keys.swap ||= btn(5);
    if (off) {
      offSeen = true;
      shieldVel
        .copy(grip.transform.position)
        .sub(
          shield.position
            .clone()
            .add(V(0, 0, 0.09).applyQuaternion(shield.quaternion)),
        )
        .multiplyScalar(1 / Math.max(0.005, delta))
        .clampLength(0, 5);
      shield.position.copy(grip.transform.position);
      shield.quaternion.copy(ray.transform.orientation);
      shield.translateZ(-0.09);
      keys.guard =
        shield.position.y > player.y - 0.67 &&
          shield.position.z < player.z - 0.085;
      keys.gift = btn(0);
      keys.pause = btn(1);
    } else {
      seen = true;
      hand.position.copy(grip.transform.position);
      hand.quaternion.copy(ray.transform.orientation);
      palm = palmAngle(hand.position.y-player.y, palm, delta);
      xrDir.set(0, 0, -1).applyQuaternion(hand.quaternion);
      track.push({ t, p: hand.position.clone() });
      track = track.filter((a) => t - a.t < 128);
      keys.fire = btn(0);
    }
  }
  const raisedLid = keys.guard;
  delete keys.guard;
  if (!seen || !offSeen) { loseTracking(); return; }
  const status = gate.sample(true, keys);
  if (status !== 'live') {
    resetInput();
    trackingHint = status === 'release' ? 'Release triggers and grips' : '';
    return;
  }
  trackingHint = '';
  hand.visible = shield.visible = mode === 'play';
  if (gate.prime) { shieldVel.set(0,0,0); gate.prime = false; }
  if (mode === 'play') block(raisedLid);
  else { track = []; shieldVel.set(0,0,0); }
  let edge = (k) => keys[k] && !prev[k];
  if (mode === 'pause' && edge('swap')) {
    setHand(side() > 0);
    gate.reset();
    return;
  }
  if (edge('pause')) mode === 'play' ? pause() : resume();
  else if (mode === 'play') {
    if (edge('gear')) choose(gear + 1);
    if (edge('gift')) toggleGift();
    if (edge('fire')) {
      grab();
      if (gear > 1 && !gift) launch();
    }
    if (seen && !keys.fire && prev.fire) {
      if (gear > 1 && !gift) {
        firing = false;
        charge = 0;
      } else release(0, toss(track, +$('boost').value, xrDir));
    }
  } else if (edge('fire')) start();
  prev = keys;
}
function screen(h) {
  let home = mode === 'menu' || mode === 'end';
  px = T.MathUtils.damp(px, buttons.KeyA ? -1 : buttons.KeyD ? 1 : 0, 12, h);
  player.set(
    home ? 0 : px,
    home ? (portrait ? 2.68 : 1.55) : buttons.KeyS ? 0.95 : 1.59,
    home
      ? portrait
        ? 3.64
        : 3.02
      : portrait
        ? Math.max(4.8, 7.2 / cam.aspect / 1.035 - 7)
        : 1.28,
  );
  cam.position.copy(player);
  cam.rotation.set(
    home ? (portrait ? 0.036 : 0.026) : 0.027,
    home && !portrait ? 0.062 : 0,
    0,
  );
  cam.updateMatrixWorld();
  if (home) {
    hero.rotation.z = 0.032 * Math.sin(performance.now() * 0.0016);
    return;
  }
  shield.visible = mode === 'play';
  hand.quaternion.identity();
  shield.quaternion.identity();
  shieldVel.set(0, 0, 0);
  let w = Math.tan((cam.fov * Math.PI) / 360),
    u = Math.min(0.67, w * cam.aspect * 0.68);
  palm = 0;
  if (gear < 2 || gift) {
    if(pitch && clock>=pitch.when){
      const shot=pitch;pitch=null;
      posePitch(0,shot.wind);
      const x=aimX,y=aimY;aimX=shot.x;aimY=shot.y;
      launch(shot.speed);
      aimX=x;aimY=y;
    }
    posePitch(pitch?clock-pitch.when:clock-lastThrow,pitch?pitch.wind:firing?charge*5:0);
  } else hand.position.copy(player).add(V(side()*u*0.74,-w*0.49,-0.81));
  shield.position
    .copy(player)
    .add(guard ? V(0, -0.226, -0.8) : V(-side() * u * 1.32, -w * 1.22, -1));
  const axis=(positive,negative)=>Number(!!buttons[positive])-Number(!!buttons[negative]);
  aimX=T.MathUtils.clamp(aimX+axis('ArrowRight','ArrowLeft')*h*innerHeight*.86,0,innerWidth);
  aimY=T.MathUtils.clamp(aimY+axis('ArrowDown','ArrowUp')*h*innerHeight*.86,0,innerHeight);
  let ret = $('ret');
  ret.style.left = aimX + 'px';
  ret.style.top = aimY + 'px';
  ret.style.borderColor = charge > 0.52 ? 'gold' : 'white';
  const label = (id, t) => {
    if ($(id).textContent != t) $(id).textContent = t;
  };
  label('score', score + ' pts' + (chain > 1 ? ' ×' + chain : ''));
  label('wave', 'ROUND  ' + round + ' / 9');
  label('hp', '♥'.repeat(Math.max(0, hp)));
  label('gear', names[gear]);
  label('gift', 'Gift  ' + houses.filter((o) => o.lamp.visible).length + '/3');
  $('gift').classList.toggle('on', gift);
  $('msg').hidden = clock >= until;
  label('msg', notice);
}
let last = 0,
  acc = 0;
let fps = 0,
  frames = 0,
  from = 0;
function frame(t, frameXR) {
  frames++;
  if (t - from >= 1000) {
    fps = Math.round((1000 * frames) / (t - from));
    frames = 0;
    from = t;
  }
  $('fps').hidden = !$('counter').checked || !!session;
  if (!$('fps').hidden) $('fps').textContent = fps + ' FPS';

  let h = Math.max(0, Math.min(0.075, (t - last) * 0.001));
  last = t;
  exitSign.visible = hud.visible = !!session;
  if (session && frameXR) {
    pitch=null;
    tracked(frameXR, t, h);
    hudXR();
  } else if (!session) screen(h);
  if (mode === 'play') {
    acc += h;
    while (acc >= dt && mode === 'play') {
      tick();
      acc -= dt;
    }
    puff(h);
    music(cam, round, hp <= 2);
    rotor.rotation.z += h * (firing ? 21 : 1);
    twin.visible =
      mode === 'play' && gear === 6 && !gift && !guard && shield.visible;
    if (twin.visible) {
      twin.position.copy(shield.position);
      twin.quaternion.copy(shield.quaternion);
      if (!session) {
        twin.position.copy(hand.position);
        twin.position.x = player.x * 2 - hand.position.x;
      }
      shield.visible = false;
    }
    poseHand();
    gun.visible = gear > 1 && !gift;
    snowball.visible = !gift && gear < 2 && cool <= 0 && (!session || firing);
    present.visible = gift && cool <= 0;
    casing.material.color.set(colors[gear]);
    barrels.forEach(
      (b, i) => (b.visible = i < [1, 1, 1, 2, 3, 1, 2, 6, 4][gear]),
    );
    gun.position.z = Math.max(0, cool) * 0.054;
  }
  let a = flakes.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let y = a.getY(i) - h * (0.49 + (i % 5) * 0.22);
    a.setY(i, y < 0 ? 17 : y);
  }
  a.needsUpdate = true;
  flakes.position.x = Math.sin(t * 0.00045);
  for (let k of houses) k.mark.rotation.y = Math.sin(t * 0.002) * 0.68;
  drawArm();
  if(mode!=='play' && !session && tilt.view==='cabinet'){
    deck.paint(null,{mode,left:side()<0,tag:$('tag').textContent});
    $('boot').hidden=true;
    return;
  }
  if (mode === 'menu' && checked && !session) return;
  if (!lite) {
    try {
      renderer.render(world, cam);
      if (!checked && !session && innerWidth > 0 && innerHeight > 0) {
        const gl = renderer.getContext(),
          sample = new Uint8Array(4),
          palette = new Set();
        for (let i = 1; i < 6; i++) {
          gl.readPixels(
            Math.floor(gl.drawingBufferWidth * 0.54),
            Math.floor((gl.drawingBufferHeight * i) / 6),
            1,
            1,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            sample,
          );
          palette.add(sample.join(','));
        }
        checked = true;
        if (palette.size < 2 || gl.isContextLost()) switchLite();
      }
    } catch (err) {
      console.warn('3D frame failed', err);
      switchLite();
    }
  }
  if (lite && mode !== 'menu')
    paintLite(flat, cam, t, {
      hand,
      shield,
      shots,
      dust,
      gear,
      gift,
      guard,
      craters,
      side: side(),
      loaded: snowball.visible || present.visible,
      sleeve:arm.visible?[shoulder,elbow,wrist]:null,
      twin,
    });
  if(!session && tilt.view==='cabinet')deck.paint(lite?flat:canvas,{
    mode,score,hp,round,aimX,aimY,charge,guard,gift,left:side()<0,weapon:names[gear],
    notice:clock<until?notice:'',tag:$('tag').textContent,
  });
  $('boot').hidden = true;
}
function switchLite() {
  if (session) session.end().catch(() => {});
  lite = true;
  flat.hidden = false;
  canvas.style.opacity = '0';
  $('vr').hidden = true;
  $('safe').hidden = true;
  $('tag').textContent = 'EVERGREEN LANE   •   MAC MODE';
  resize();
}
$('safe').onclick = switchLite;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  switchLite();
});
layout();
if (lite) switchLite();
offer();
function animate(t, f) {
  try {
    frame(t, f);
  } catch (err) {
    if (!lite) {
      switchLite();
      console.warn(err);
      return;
    }
    $('boot').hidden = false;
    $('boot').textContent = 'Game stopped. ' + err.message;
    console.error(err);
  }
}
if (renderer) renderer.setAnimationLoop(animate);
else
  requestAnimationFrame(function loop(t) {
    animate(t);
    requestAnimationFrame(loop);
  });
