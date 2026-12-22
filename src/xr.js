import * as T from 'three';
import { G as g, shoot, shield } from './combat.js';
// Standalone immersive mode. Read floor-relative grip poses on the XR frame clock.
// The external Tilt headset host presents its own screen and sends pointer events.
export function setupXR(v, app) {
  const { renderer, camera, scene, hand, lid } = v,
    manager = renderer.xr;
  const velocity = new T.Vector3(),
    delta = new T.Vector3(),
    last = new T.Vector3(),
    dir = new T.Vector3();
  let session,
    stamp = 0,
    held = false,
    down = 0;
  const surface = document.createElement('canvas');
  surface.width = 1024;
  surface.height = 576;
  const pen = surface.getContext('2d'),
    map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const overlay = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  );
  overlay.renderOrder = 1000;
  overlay.visible = false;
  camera.add(overlay);
  function update(frame, t) {
    const space = manager.getReferenceSpace();
    let guard = false;
    hand.visible = lid.visible = false;
    for (const source of session.inputSources) {
      if (!source.gripSpace) continue;
      let pose = frame.getPose(source.gripSpace, space);
      if (!pose) continue;
      const left = source.handedness === 'left',
        prop = left ? lid : hand;
      prop.visible = true;
      prop.position.copy(pose.transform.position);
      prop.quaternion.copy(pose.transform.orientation);
      if (left) {
        guard =
          prop.position.y > g.playerY - 0.41 &&
          Math.abs(prop.position.x - g.playerX) < 0.62 &&
          prop.position.z < g.playerZ - 0.1;
        prop.rotation.set(0, 0, 0);
      } else {
        if (stamp && t > stamp && t - stamp < 100) {
          delta
            .subVectors(prop.position, last)
            .multiplyScalar(1000 / (t - stamp));
          velocity.lerp(delta, 0.42);
        } else velocity.set(0, 0, 0);
        last.copy(prop.position);
        stamp = t;
      }
    }
    const pose = frame.getViewerPose(space);
    if (pose) {
      let p = pose.transform.position;
      g.playerX = p.x;
      g.playerY = p.y;
      g.playerZ = p.z;
    }
    shield(guard);
  }
  function trigger(e) {
    if (e.inputSource.handedness === 'left') return;
    if (app.state === 'results') {
      app.begin(g.done === 1 && g.level < 8 ? g.level + 1 : g.level);
      return;
    }
    if (app.state !== 'play') return;
    held = true;
    down = g.time;
  }
  function release(e) {
    if (!held || e.inputSource.handedness === 'left') return;
    held = false;
    const speed = velocity.length();
    if (app.state !== 'play' || !hand.visible || speed < 0.38) return;
    dir.copy(velocity).normalize();
    shoot(
      hand.position,
      dir,
      Math.min(1, speed * 0.18 + (g.time - down) * 0.25),
      true,
    );
  }
  async function enter() {
    session = await navigator.xr.requestSession('immersive-vr', {
      requiredFeatures: ['local-floor'],
    });
    manager.setReferenceSpaceType('local-floor');
    manager.setFramebufferScaleFactor(0.9);
    session.addEventListener('end', () => {
      session = null;
      held = false;
      stamp = 0;
      camera.add(hand, lid);
      hand.scale.setScalar(1);
      hand.visible = lid.visible = true;
      hand.rotation.set(0, 0, 0);
      lid.rotation.set(0, 0, 0);
      lid.position.set(-0.5, -0.6, -0.7);
      overlay.visible = false;
      app.clear();
      setTimeout(() => {
        v.resize();
        g.playerX = g.playerZ = 0;
        g.playerY = 1.55;
        app.pause();
      }, 0);
    });
    session.addEventListener('selectstart', trigger);
    session.addEventListener('selectend', release);
    session.addEventListener('squeezestart', (e) => {
      if (e.inputSource.handedness === 'left')
        app.state === 'paused' ? app.resume() : app.pause();
    });
    await manager.setSession(session);
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    scene.add(hand, lid);
    hand.scale.setScalar(1);
    hand.visible = lid.visible = false;
  }
  function pulse(s, t, h) {
    if (session)
      for (const src of session.inputSources)
        if (src.handedness === h)
          src.gamepad?.hapticActuators?.[0]?.pulse(s, t);
  }
  let prev = -1;
  function hud(host, x, y) {
    overlay.visible = true;
    let height = host ? 2 * Math.tan((camera.fov * Math.PI) / 360) : 0.84;
    overlay.position.z = -1;
    overlay.scale.set(height * (host ? camera.aspect : 1.7), height, 1);
    if (app.state === 'play' && g.time - prev < 0.05 && prev <= g.time) return;
    prev = g.time;
    pen.clearRect(0, 0, 1024, 576);
    pen.fillStyle = '#0a215aca';
    pen.fillRect(172, 12, 680, 54);
    pen.font = '28px L';
    pen.fillStyle = 'white';
    pen.textAlign = 'center';
    pen.fillText(
      'Hearts ' +
        g.hp +
        '    •    Wave ' +
        Math.max(1, g.wave) +
        '/5    •    ' +
        g.score +
        ' pts' +
        (g.block ? '    •    BLOCK' : ''),
      512,
      50,
    );
    if (host) {
      pen.fillStyle = '#12256ad9';
      pen.fillRect(0, 430, 180, 146);
      pen.fillStyle = 'white';
      pen.fillText('SHIELD', 90, 510);
      pen.strokeStyle = 'white';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.arc((x / innerWidth) * 1024, (y / innerHeight) * 576, 14, 0, 7);
      pen.stroke();
    }
    if (app.state === 'play' && g.time < g.until) {
      pen.fillStyle = '#ffdf43';
      pen.shadowColor = '#00265c';
      pen.shadowBlur = 5;
      pen.fillText(g.notice, 512, 108);
      pen.shadowBlur = 0;
    }
    if (app.state !== 'play') {
      pen.fillStyle = '#0b205ada';
      pen.fillRect(112, 202, 800, 150);
      pen.fillStyle = '#fff';
      pen.fillText(
        app.state === 'paused'
          ? 'Paused'
          : g.done === 1
            ? 'Level clear!'
            : 'Snowed in!',
        512,
        258,
      );
      pen.fillText(
        host
          ? 'Use the arcade controls to resume or restart'
          : app.state === 'paused'
            ? 'Left grip to resume'
            : 'Right trigger to continue',
        512,
        315,
      );
    }
    map.needsUpdate = true;
  }
  return {
    hide() {
      overlay.visible = false;
    },
    get active() {
      return !!session;
    },
    enter,
    update,
    pulse,
    hud,
  };
}
