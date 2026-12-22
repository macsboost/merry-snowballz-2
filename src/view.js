import * as T from 'three';
import { createCharacters } from './characters.js';
import { createWorld } from './world.js';
import { G, layout } from './combat.js';
const g = G,
  rand = Math.random;
export function createView(canvas) {
  const mobile = matchMedia('(pointer:coarse)').matches;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.xr.enabled = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(53, 1, 0.035, 95);
  scene.add(camera);
  const sun = new T.DirectionalLight(0xffe2c3, 2);
  sun.position.set(-6, 10, 5);
  scene.add(new T.HemisphereLight(0xfff9ef, 0x8f9ddd, 1.95), sun);
  scene.fog = new T.FogExp2(0x98b1eb, 0.027);
  const sky = new T.Mesh(
    new T.SphereGeometry(70, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying vec3 pos; void main(){pos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
varying vec3 pos;
void main(){
vec3 dir=normalize(pos);
float y=dir.y;
vec3 col=mix(vec3(1.,.72,.76),vec3(.48,.58,.91),smoothstep(-.06,.12,y));
col=mix(col,vec3(.035,.115,.39),smoothstep(.08,.47,y));
float d=length(dir-normalize(vec3(.33,.32,-1.)));
col+=vec3(1.,.93,.65)*(.83*(1.-smoothstep(.048,.05,d))+.3*exp(-d*12.));
vec2 uv=dir.xy*73.;
col+=smoothstep(.958,1.,fract(sin(dot(floor(uv),vec2(12.99,78.23)))*43758.54))*(1.-smoothstep(.02,.11,length(fract(uv)-.5)));
gl_FragColor=vec4(col,1.);
}`,
    }),
  );
  scene.add(sky);
  const flakes = new T.BufferGeometry(),
    seeds = new Float32Array(5400);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rand();
  flakes.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const snow = new T.Points(
    flakes,
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
uniform float time;
void main(){
vec3 p=vec3(position.x*32.-16.+sin(time+position.y*70.),mod(position.y*15.-time*(.7+position.z),15.),position.z*25.-22.);
vec4 m=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*m;
gl_PointSize=clamp(33./max(1.,-m.z),1.5,10.);
}`,
      fragmentShader:
        'void main(){gl_FragColor=vec4(1.,1.,1.,.82*(1.-smoothstep(.25,.5,length(gl_PointCoord-.5))));}',
    }),
  );
  snow.frustumCulled = false;
  scene.add(snow);
  const chars = createCharacters(scene),
    obj = new T.Object3D(),
    color = new T.Color();
  function batch(geo, mat, n) {
    const mesh = new T.InstancedMesh(geo, mat, n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    mesh.setColorAt(0, color);
    return mesh;
  }
  const lit = new T.MeshLambertMaterial(),
    flat = new T.MeshBasicMaterial();
  const orb = batch(new T.SphereGeometry(1, 10, 7), lit, 380),
    spark = batch(new T.IcosahedronGeometry(1), flat, 350),
    box = batch(new T.BoxGeometry(), lit, 90);
  const shadow = batch(
    new T.SphereGeometry(1, 16, 5),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
    30,
  );
  const batches = [orb, spark, box, shadow];
  function put(mesh, c, x, y, z, w, h = w, d = w, r = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.z = r;
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count++, color.setHex(c));
  }
  const pool = Array.from({ length: 180 }, () => ({ life: 0 }));
  let ix = 0;
  g.burst = (x, y, z, n) => {
    for (let i = 0; i < n; i++) {
      const p = pool[ix++ % pool.length];
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = (rand() - 0.5) * 8;
      p.vy = rand() * 5;
      p.vz = rand() * 5;
      p.life = 0.25 + rand() * 0.36;
      p.r = (0.04 + rand() * 0.13) * (n > 30 ? 2 : 1);
    }
  };
  function effects(dt) {
    for (const m of batches) m.count = 0;
    for (const w of g.walls)
      if (w.active) {
        for (let i = -1; i <= 1; i++) {
          let x = w.x + i * w.w * 0.66;
          put(box, 0xb0d8ff, x, w.h * 0.43, w.z, w.w * 0.645, w.h * 0.9, 0.62);
          put(orb, 0xffffff, x, w.h * 0.86, w.z, w.w * 0.49, 0.16, 0.39);
        }
        put(shadow, 0x253584, w.x, 0.012, w.z, w.w * 1.28, 0.01, 0.63);
      }
    for (const e of g.enemies)
      if (e.active) {
        if (tier)
          put(
            shadow,
            0x172764,
            e.x,
            0.016,
            e.z,
            0.64 * e.scale,
            0.01,
            0.37 * e.scale,
          );
        if (e.buried > 0)
          put(orb, 0xe1efff, e.x, e.y, e.z + 0.24, 0.93, e.buried * 1.09, 0.86);
        if (e.wind > 0.16 && e.stun <= 0 && !e.dead) {
          let y = e.y + e.scale * 1.9,
            x = e.x,
            z = e.z,
            s = 0.1 + 0.09 * e.wind;
          put(spark, 0xff1b27, x, y, z, s * 0.61, s * 1.5, s * 0.53);
          put(spark, 0xff1b27, x, y - s * 2.25, z, s * 0.55);
        }
      }
    for (const b of g.balls)
      if (b.active) {
        let r = b.owner < 0 ? (b.power === 2 ? 0.18 : 0.125) : 0.14;
        put(orb, 0xffffff, b.x, b.y, b.z, r);
        for (let i = 1; i <= 5; i++) {
          let t = i * 0.009;
          put(
            spark,
            b.owner < 0 ? (b.power === 2 ? 0xffdb51 : 0x84efff) : 0xff493f,
            b.x - b.vx * t,
            b.y - b.vy * t,
            b.z - b.vz * t,
            r * (1.13 - i * 0.16),
          );
        }
      }
    for (const p of g.banks)
      if (p.active) {
        if (p.cool <= 0) {
          put(box, 0x694777, p.x, p.y - 0.47, p.z, 2.8, 0.22, 1);
          for (let j = -1; j <= 1; j++) {
            put(orb, 0xf9ffff, p.x + j * 0.74, p.y, p.z, 0.72, 0.64, 0.63);
            put(
              spark,
              j + 1 < p.count ? 0x32fff3 : 0xff4d28,
              p.x + j * 0.45,
              p.y,
              p.z + 0.72,
              0.14,
            );
          }
          const y = p.y + 1.04 + 0.11 * Math.sin(g.time * 5);
          for (let j = -1; j <= 1; j += 2)
            put(
              box,
              0xffba17,
              p.x + j * 0.17,
              y,
              p.z,
              0.51,
              0.14,
              0.14,
              j * 0.66,
            );
        }
        if (p.fall > 0)
          for (let i = 0; i < 36; i++) {
            const a = 1 - p.fall / 0.7;
            put(
              orb,
              i % 2 ? 0xdeebff : 0xffffff,
              p.x + Math.sin(i * 124) * a * 3,
              3.45 - a * 3 + Math.sin(i * 45 + a * 8) * 0.67,
              -13 + a * 8 + Math.cos(i) * 1.3,
              0.3 + (i % 6) * 0.09,
            );
          }
        if (p.cover > 0)
          for (let i = -3; i <= 3; i++)
            put(
              orb,
              0xe0f5ff,
              p.x + i * 0.54,
              0,
              -5,
              0.81,
              Math.min(1, p.cover) * (1.43 - 0.17 * Math.abs(i)),
              0.78,
            );
      }
    for (const p of pool)
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 12 * dt;
        if (p.y > 0)
          put(spark, 0xffffff, p.x, p.y, p.z, p.r * Math.max(0, p.life * 2));
      }
    for (const m of batches) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }
  // Local first-person rig. The same two props are reparented to XR grips.
  const hand = new T.Group(),
    lid = new T.Group();
  camera.add(hand, lid);
  function part(group, geometry, c, x, y, z, sx, sy, sz) {
    const m = new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({
        color: c,
        transparent: group === lid,
        opacity: group === lid ? 0.64 : 1,
      }),
    );
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const ballGeo = new T.SphereGeometry(1, 24, 16);
  part(hand, ballGeo, 0x007c85, 0.045, -0.23, 0.095, 0.12, 0.22, 0.12);
  part(hand, ballGeo, 0xfff2dc, 0.015, -0.15, 0.045, 0.116, 0.059, 0.107);
  part(hand, ballGeo, 0xce1038, 0, -0.083, 0, 0.113, 0.12, 0.1);
  part(hand, ballGeo, 0xf32343, -0.09, -0.04, 0.02, 0.05, 0.074, 0.067);
  const packed = part(
    hand,
    new T.IcosahedronGeometry(1, 3),
    0xf6fdff,
    0,
    0.047,
    -0.036,
    0.109,
    0.109,
    0.109,
  );
  for (let i = 0; i < 3; i++)
    part(
      lid,
      i === 0 ? ballGeo : new T.TorusGeometry(0.26 - i * 0.039, 0.013, 8, 40),
      [0x398ac6, 0xfffcdf, 0xe31b39][i],
      0,
      0,
      i * 0.025,
      i ? 1 : 0.25,
      i ? 1 : 0.25,
      i ? 1 : 0.058,
    );
  let tier = mobile ? 1 : 2,
    clean,
    level = 0,
    frames = 0,
    elapsed = 0,
    slow = 0;
  function resize() {
    if (renderer.xr.isPresenting) return;
    const a = innerWidth / innerHeight;
    camera.aspect = a;
    camera.fov = a < 1 ? 65 : 53;
    camera.updateProjectionMatrix();
    camera.position.set(0, 1.65, 0);
    camera.rotation.set(-0.072, 0, 0);
    renderer.setPixelRatio(Math.min(devicePixelRatio, [0.85, 1.35, 2][tier]));
    renderer.setSize(innerWidth, innerHeight, false);
    g.span = Math.min(0.58, a * Math.tan((camera.fov * Math.PI) / 360) * 0.82);
    flakes.setDrawRange(0, [290, 930, 1800][tier]);
    layout();
  }
  function load(l) {
    if (level !== l) {
      clean?.();
      clean = createWorld(scene, l);
      level = l;
    }
    for (const p of pool) p.life = 0;
    resize();
  }
  function draw(dt, real, charge) {
    const xr = renderer.xr.isPresenting;
    elapsed += real;
    frames++;
    if (elapsed > 2) {
      slow = frames / elapsed < 46 ? slow + 1 : 0;
      if (slow >= 2 && tier) {
        tier--;
        if (!xr) resize();
        else {
          flakes.setDrawRange(0, [290, 930, 1800][tier]);
          renderer.xr.setFoveation(tier ? 0.65 : 1);
        }
        slow = 0;
      }
      frames = 0;
      elapsed = 0;
    }
    if (!xr) {
      const width = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      let sw = Math.sin(g.swipe * Math.PI);
      camera.position.y = 1.65 + Math.sin(g.time * 92) * g.shake * 0.14;
      hand.position.set(
        Math.min(0.46, 0.47 * width) - sw * 0.1,
        -0.266 + charge * 0.044 + sw * 0.116 + 0.008 * Math.sin(g.time * 3),
        -0.69 + charge * 0.11 - sw * 0.21,
      );
      hand.rotation.set(-sw * 0.7, 0, 0.31 - sw * 0.55);
      hand.scale.setScalar(Math.min(1, 0.44 + width));
      lid.position.lerp(
        target.set(
          g.block ? -0.045 : -0.6 * width,
          g.block ? -0.05 : -0.49,
          -0.71,
        ),
        Math.min(1, dt * 17),
      );
      lid.rotation.y = g.block ? 0.12 + g.recoil * 0.32 : 0.65;
    }
    packed.visible = g.swipe < 0.3;
    packed.scale.setScalar(0.11 + charge * 0.034);
    snow.material.uniforms.time.value = g.time;
    chars.update(g.enemies, g.time);
    effects(dt);
    renderer.render(scene, camera);
  }
  const target = new T.Vector3();
  resize();
  return {
    renderer,
    camera,
    scene,
    hand,
    lid,
    resize,
    load,
    draw,
    get tier() {
      return tier;
    },
  };
}
