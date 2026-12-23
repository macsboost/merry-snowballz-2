// Project the same simulation into a 2D canvas when accelerated rendering fails.
import { V, houses, roofs, hero } from './art.js';
import { rivals } from './kids.js';
export function paintLite(
  canvas,
  cam,
  t,
  { hand, shield, shots, dust, gear, gift, guard, craters, twin, side, loaded, sleeve },
) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  cam.updateMatrixWorld();
  const project = (p) => {
    const q = p.clone().project(cam);
    return [
      ((q.x + 1) * w) / 2,
      ((1 - q.y) * h) / 2,
      (h * 0.5 * cam.projectionMatrix.elements[5]) /
        Math.max(0.05, cam.position.z - p.z),
    ];
  };
  const ink = '#16274e',
    snow = '#edf8ff',
    red = '#ed284b',
    gold = '#ffcf42',
    blue = '#b0c9ed',
    teal = '#08b6ba',
    colors = [red, teal, '#ff951c', '#9745cd', '#236cf7'];
  function oval(x, y, a, b, col) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fill();
  }
  function rect(x, y, a, b, col) {
    c.fillStyle = col;
    c.fillRect(x, y, a, b);
  }
  function shape(points, col) {
    c.beginPath();
    for (let [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function shade(y, y2, a, b) {
    const g = c.createLinearGradient(0, y, 0, y2);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function place(p, fn, scale = 1) {
    if (p.z >= cam.position.z - 0.05) return;
    const [x, y, s] = project(p);
    c.save();
    c.translate(x, y);
    c.scale(s * scale, s * scale);
    fn();
    c.restore();
  }
  function mound(r, v) {
    oval(0, 0.02, r * 1.09, 0.125, '#90afe0');
    c.beginPath();
    c.ellipse(0, 0, r, v, 0, Math.PI, Math.PI * 2);
    c.fillStyle = shade(-v, 0.1, snow, '#94b6ec');
    c.fill();
  }
  function box() {
    rect(-0.16, -0.14, 0.32, 0.28, red);
    rect(-0.03, -0.14, 0.06, 0.28, gold);
    rect(-0.16, -0.03, 0.32, 0.06, gold);
    for (let j of [-1, 1]) oval(j * 0.055, -0.16, 0.056, 0.04, gold);
  }
  const portrait = w < h,
    scene = document.getElementById(portrait ? 'tall' : 'lane');
  const ratio = portrait ? 880 / 1780 : 1.5,
    focal = portrait ? 0.5 / Math.tan((46 * Math.PI) / 180) : ratio / 2.24;
  const referenceZ = portrait ? 7.2 / ratio / 1.035 - 7 : 1.28;
  const scale = (h * 0.5 * cam.projectionMatrix.elements[5]) / focal;
  const H = (scale * (referenceZ + 7.02)) / (cam.position.z + 7.02),
    W = H * ratio;
  let [cx, cy] = project(V(0, 1.59, -7.02));
  rect(0, 0, w, h, shade(0, h, '#101f49', '#afd0ff'));
  if (scene.naturalWidth)
    c.drawImage(
      scene,
      cx - W * 0.5,
      cy - H * (0.5 + focal * Math.tan(0.027)),
      W,
      H,
    );
  for (let a of houses) {
    place(a.mark.position, () => {
      if (a.mark.visible) {
        c.shadowColor = '#ff9314';
        c.shadowBlur = 13;
        shape(
          Array.from({ length: 10 }, (_, j) => {
            let m = (j * Math.PI) / 5,
              r = j % 2 ? 0.212 : 0.482;
            return [Math.sin(m) * r, Math.cos(m) * -r];
          }),
          '#ffe060',
        );
      } else {
        oval(0, 0, 0.44, 0.44, '#066552');
        shape(
          [
            [-0.33, 0],
            [-0.24, -0.09],
            [-0.11, 0.04],
            [0.23, -0.23],
            [0.33, -0.13],
            [-0.1, 0.24],
          ],
          snow,
        );
      }
    });
  }
  for (let r of roofs)
    if (r.obj.visible)
      place(r.obj.position, () => {
        for (let j = 0; j < 22; j++) {
          let x = (j - 10.5) * 0.28;
          rect(x - 0.14, 0.084, 0.29, 0.192, j % 2 ? red : snow);
          oval(
            x,
            0,
            0.36,
            0.19 + 0.036 * Math.sin(j),
            shade(-0.18, 0.22, snow, r.power ? '#79d9ff' : '#99aacc'),
          );
        }
      });
  for (let v of craters)
    if (v.visible) place(v.position, () => oval(0, 0, 0.184, 0.069, '#819fc8'));
  const cast = document.getElementById('cast');
  for (let e of [...rivals].sort((u, v) => u.z - v.z))
    if (e.root.visible) {
      place(V(e.x, 0, e.z), () => {
        oval(0, 0, 0.62, 0.123, '#31477756');
        c.beginPath();
        c.rect(-2, -4, 4, 4);
        c.clip();
        let col =
          {
            peek: 0,
            hide: 0,
            stun: 0,
            pack: 1,
            aim: 2 + Math.min(2, Math.floor((3 * e.age) / e.len)),
            release: 5,
            hit: 6,
            run: 7 + (Math.floor(e.age * 11) % 3),
          }[e.state] || 0;
        c.translate(0, -e.root.position.y);
        c.scale(e.root.scale.x * (e.x < 0 ? -1 : 1), e.root.scale.x);
        c.rotate(-0.047 * Math.sin(t * 0.006 + e.i));
        if (cast.naturalWidth)
          c.drawImage(
            cast,
            col * 220,
            e.i * 220,
            220,
            220,
            -1.15,
            -2.28,
            2.3,
            2.3,
          );
        if (e.frozen > 0) oval(0, -1, 0.5, 0.87, '#93eaff64');
      });
    }
  for (let e of rivals)
    if (e.bank.visible)
      place(e.bank.position, () => {
        mound(1, 0.55);
        for (let j = -2; j <= 2; j++)
          oval(
            j * 0.308,
            -0.273 + 0.043 * Math.abs(j),
            0.382,
            0.257,
            shade(-0.57, 0.036, snow, '#97b5e1'),
          );
      });
  for (let r of roofs)
    if (r.mound.visible) place(r.mound.position, () => mound(2.81, 1.04));
  for (let a of shots)
    place(a.p, () => {
      if (a.k === -2) {
        c.rotate(a.obj.rotation.x);
        box();
      } else {
        oval(0, 0, a.r * 1.1, a.r * 1.1, a.k === -1 ? '#ff8a88' : '#83aade');
        oval(0, 0, a.r, a.r, shade(-a.r, a.r, '#ffffff', '#aacfea'));
      }
    });
  for (let a of dust) place(a.p, () => oval(0, 0, a.s, a.s, snow));
  for (let i = 0; i < 166; i++)
    oval(
      (w * ((i * 0.618) % 1) + Math.sin(t * 0.001 + i) * 17 + w) % w,
      (i * 97 + t * (0.017 + 0.017 * (i % 3))) % h,
      ((1 + (i % 2)) * h) / 800,
      ((1 + (i % 2)) * h) / 800,
      '#ffffffb0',
    );
  if(sleeve){
    const [s,e,r]=sleeve.map(project);
    const [x,y,z]=project(hand.position);
    c.save();c.lineCap='round';
    for(const [a,b,col] of [[s,e,'#971236'],[e,r,'#b80f38'],[r,[x,y],red]]){
      c.strokeStyle=col;c.lineWidth=z*.16;
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
    }
    c.restore();
  }
  for (let o of [hand, twin])
    if (o.visible)
      place(o.position, () => {
        c.scale(o === twin ? -side : side, 1);
        if (gift || gear < 2) {
          c.rotate(-0.55 + hand.rotation.x * 0.45);
          
          oval(0.075,0.004,0.052,0.093,snow);
          if (loaded) {
            c.save();
            c.translate(-0.03,0.095);
            if (gift) box();
            else oval(0,0,0.094,0.094,shade(-0.1,0.1,'#fff','#97c6eb'));
            c.restore();
          }
          oval(0,-0.02,0.117,0.081,shade(-0.1,0.06,'#ff5052','#9e0931'));
          oval(-0.089,0.032,0.044,0.068,red);
          return;
        }
        c.rotate(0.28);
        oval(0, 0.12, 0.098, 0.12, red);
        oval(0, 0.07, 0.116, 0.052, snow);
        oval(0, -0.021, 0.114, 0.121, shade(-0.13, 0.11, '#ff4d45', '#9e0931'));
        oval(-0.096, -0.063, 0.045, 0.082, red);
        {
          rect(-0.096, -0.229, 0.192, 0.264, ink);
          rect(-0.093, -0.21, 0.186, 0.185, colors[gear % 5]);
          oval(0, -0.056, 0.09, 0.085, gold);
          oval(0, -0.056, 0.071, 0.067, ink);
          rect(-0.04, -0.062, 0.08, 0.014, '#61e8ef');
          for (let i = 0; i < 3; i++)
            oval((i - 1) * 0.064, -0.21, 0.032, 0.047, snow);
        }
      });
  if (shield.visible)
    place(shield.position, () => {
      for (let [r, col] of [
        [0.44, ink],
        [0.428, gold],
        [0.401, ink],
        [0.379, teal],
        [0.35, '#076686'],
      ])
        oval(0, 0, r, r, col);
      for (let j = 0; j < 6; j++) {
        c.rotate(Math.PI / 3);
        rect(-0.016, 0, 0.032, 0.291, snow);
        for (let i of [-1, 1]) {
          c.save();
          c.translate(0, 0.155);
          c.rotate(i * 0.78);
          rect(-0.013, 0, 0.026, 0.122, snow);
          c.restore();
        }
      }
      oval(0, 0, 0.049, 0.049, gold);
    });
}
