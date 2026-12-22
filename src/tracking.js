// On recovery ignore held inputs until both controllers return to neutral.
export class ControllerGate {
  reset() {
    this.lost = false;
    this.neutral = false;
    this.prime = true;
  }
  constructor() { this.reset(); }
  sample(both, keys) {
    if (!both) {
      this.lost = true;
      this.neutral = false;
      this.prime = true;
      return 'missing';
    }
    if (!this.neutral) {
      if (Object.values(keys).some(Boolean)) return 'release';
      this.neutral = true;
      this.lost = false;
      return 'ready';
    }
    return 'live';
  }
}
