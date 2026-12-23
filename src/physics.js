import { Vector3 as Vec } from 'three';
export const dt = 1 / 120;
export function toss(history, boost, forward) {
  let v = new Vec(),
    sum = 0,
    last = history[history.length - 1];
  for (let j = 1; j < history.length; j++) {
    let a = history[j - 1],
      b = history[j],
      t = (b.t - a.t) / 1000;
    if (t <= 0 || last.t - b.t > 110) continue;
    let weight = t * (1 - 0.006 * (last.t - b.t));
    v.addScaledVector(b.p.clone().sub(a.p), weight / t);
    sum += weight;
  }
  if (sum) v.multiplyScalar(boost / sum);
  if (v.length() < 1.5) return forward.clone().multiplyScalar(15);
  return v.clampLength(4, 26);
}
export function advance(p, v, h = dt) {
  v.y -= 9.81 * h;
  v.multiplyScalar(1 - 0.003 * v.length() * h);
  p.addScaledVector(v, h);
}
export function arc(a, b, speed) {
  let v = b.clone().sub(a),
    x = Math.hypot(v.x, v.z),
    u = speed * speed,
    D = u * u - 9.81 * (9.81 * x * x + 2 * v.y * u);
  if (D <= 0 || x < 0.1) {
    v.y += x * 0.45;
    return v.setLength(speed);
  }
  v.y = (u - Math.sqrt(D)) / 9.81 + x * 0.003 * x * 0.32;
  return v.setLength(speed);
}
export function distance(a, b, c) {
  let d = b.clone().sub(a),
    u = c.clone().sub(a);
  return u
    .addScaledVector(
      d,
      -Math.max(0, Math.min(1, u.dot(d) / (d.lengthSq() || 1))),
    )
    .length();
}

// Ball starts below the palm for a high throw. A low, rising swing
// turns the palm up. The pose never overrides the measured release speed.
export function palmAngle(height, previous, elapsed) {
  const amount = Math.max(0, Math.min(1, (-height - 0.26) / 0.32));
  const target = Math.PI * amount * amount * (3 - 2 * amount);
  return previous + (target - previous) * (1 - Math.exp(-24 * elapsed));
}
// Shoulder-relative keyframes. The elbow moves forward before the wrist.
export function screenThrow(side, wind, age) {
  const ready=[.90,.15,-.82,.67,.99,-.31,-.49,.31];
  const set=[.73,.46,-.69,1.15,.98,.02,-.48,.38];
  const lead=[.72,.53,-.71,1.18,.79,.14,-.64,.48];
  const release=[.46,.39,-.93,.38,.58,.14,-.60,.46];
  const finish=[-.08,-.42,-.91,-.67,.28,-.18,-.55,.63];
  const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
  const ease=t=>t*t*(3-2*t);
  const rest=blend(ready,set,ease(Math.min(1,wind)));
  const q=age<-.068?blend(rest,lead,ease((age+.14)/.072)):
    age<0?blend(lead,release,((age+.068)/.068)**1.6):
    age<.145?blend(release,finish,1-(1-age/.145)**2):
    age<.38?blend(finish,rest,ease((age-.145)/.235)):rest;
  return {x:q[0]*side,y:q[1],z:q[2],pitch:q[3],ex:side*q[4],ey:q[5],ez:q[6],yaw:side*q[7]};
}
