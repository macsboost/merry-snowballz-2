// Optional Tilt Arcade schema 3 bridge. The host injects window.tilt ahead of
// the game script. An ordinary local or HTTPS launch needs no host at all.
export function setupTilt(callbacks = {}) {
  const host = typeof window !== 'undefined' ? window.tilt : null;
  let running = false,
    finished = false,
    suspended = false,
    last = -1;
  const pulse = { strength: 0, duration: 0, hand: 'both' };

  // mode describes the loader handshake, not the live camera or XR permission.
  function readView() {
    const caps=host?.capabilities;
    if(caps?.immersive===true)return 'immersive';
    if(caps?.view==='fullscreen')return 'fullscreen';
    if(caps?.view==='cabinet'||caps?.view==='vr'||host?.mode==='cabinet')return 'cabinet';
    return 'fullscreen';
  }
  let view = readView();
  function updateView() {
    const next = readView();
    if (next === view) return;
    view = next;
    callbacks.viewChange?.(view);
  }
  host?.on?.('init', updateView);
  host?.on?.('capabilities', updateView);
  host?.on?.('pause', () => {
    if (suspended) return;
    suspended = true;
    callbacks.pause?.();
  });
  host?.on?.('resume', () => {
    if (!suspended) return;
    suspended = false;
    callbacks.resume?.();
  });

  function start() {
    if (!host || running || finished) return;
    running = true;
    host.start?.();
  }
  function score(points) {
    if (!running || finished || !Number.isFinite(points)) return;
    const value = Math.max(0, Math.floor(points));
    if (value === last) return;
    last = value;
    host.score?.(value);
  }
  function gameOver(points) {
    if (!running || finished) return;
    score(points);
    // A loaded frame has a single score ticket. Tilt remounts on replay.
    finished = true;
    host.gameOver?.(Math.max(0, last));
  }
  function haptics(strength, duration, hand = 'both') {
    if (!host || suspended || finished) return;
    pulse.strength = strength;
    pulse.duration = duration;
    pulse.hand = hand;
    host.haptics?.(pulse);
  }
  return {
    embedded: !!host,
    get view() {
      return view;
    },
    start,
    score,
    gameOver,
    haptics,
  };
}
