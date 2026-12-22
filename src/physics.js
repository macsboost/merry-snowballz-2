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
