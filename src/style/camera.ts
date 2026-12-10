import {ease, EaseName, lerp, lerp3, n2, V3, clamp} from './util';

export interface CamKey {
  pos: V3;
  look: V3;
  fov?: number;
  roll?: number; // radians (dutch angle)
}
export interface CamSpec {
  a: CamKey;
  b?: CamKey;
  ease?: EaseName;
  /** circle the point `center` instead of linear pos interpolation (degrees) */
  orbit?: {center: V3; radius: number; from: number; to: number; height?: number | [number, number]};
  /** v19: seconds of stillness before the move starts (a real operator needs ~0.3 s to start a push) */
  lead?: number;
  handheld?: number; // 0..1.5
  /** v9: walking-operator step bob (0..1.5): vertical footfall bounce + roll sway at ~1.9 Hz, on top of the handheld noise */
  bob?: number;
  /** rack focus keys: world point or camera distance */
  focus?: Array<{t: number; p: V3 | number}>;
  /** v8: when true (default) the focus follows the actor flagged `focus` (principal) instead of an authored world point that drifts off the hero */
  autoFocus?: boolean;
  /** aperture in px (at 1080p). 0 = everything sharp */
  dof?: number;
  /** v5: handheld noise seed. Without it EVERY shot started with the identical shake phase (hx/hy/... sampled from t=0) -> cuts looked like the same take */
  seed?: number;
}
/** v8: view-space depth of a world point (what the DOF shader measures) */
export function viewDepth(pos: V3, look: V3, p: V3): number {
  const f: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
  const n = Math.hypot(...f) || 1;
  return Math.max(0.2, ((p[0] - pos[0]) * f[0] + (p[1] - pos[1]) * f[1] + (p[2] - pos[2]) * f[2]) / n);
}
export interface CamState {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
  focusDist: number;
  aperture: number;
}

export function evalCam(c: CamSpec, t: number, dur: number): CamState {
  const lead = c.lead ?? 0;
  const e = ease[c.ease ?? 'inOut'](clamp((t - lead) / Math.max(0.001, dur - lead)));
  const bKey = c.b ?? c.a;
  let pos = lerp3(c.a.pos, bKey.pos, e);
  const look = lerp3(c.a.look, bKey.look, e);
  const fov = lerp(c.a.fov ?? 35, bKey.fov ?? c.a.fov ?? 35, e);
  let roll = lerp(c.a.roll ?? 0, bKey.roll ?? c.a.roll ?? 0, e);

  if (c.orbit) {
    const o = c.orbit;
    const ang = (lerp(o.from, o.to, e) * Math.PI) / 180;
    const h = Array.isArray(o.height) ? lerp(o.height[0], o.height[1], e) : o.height ?? c.a.pos[1];
    pos = [o.center[0] + Math.sin(ang) * o.radius, h, o.center[2] + Math.cos(ang) * o.radius];
  }

  const hh = c.handheld ?? 0;
  if (hh > 0 || (c.bob ?? 0) > 0) {
    const sd = c.seed ?? 0;
    // v9: three layers like a real shoulder camera: slow drift (the operator's body), mid wobble (hands), fast micro-jitter (grip)
    const A = hh;
    pos = [
      pos[0] + (n2('hx' + sd, t * 0.8, 1) * 0.035 + n2('hX' + sd, t * 1.6, 1) * 0.0018) * A,
      pos[1] + (n2('hy' + sd, t * 0.9, 2) * 0.03 + n2('hY' + sd, t * 1.8, 2) * 0.0015 + Math.sin(t * 1.55 + sd) * 0.004) * A, // + breathing
      pos[2] + (n2('hz' + sd, t * 0.7, 3) * 0.03 + n2('hZ' + sd, t * 1.5, 3) * 0.0015) * A,
    ];
    look[0] += (n2('lx' + sd, t * 0.6, 4) * 0.05 + n2('lX' + sd, t * 1.7, 4) * 0.0025) * A;
    look[1] += (n2('ly' + sd, t * 0.7, 5) * 0.04 + n2('lY' + sd, t * 1.9, 5) * 0.0022) * A;
    roll += (n2('hr' + sd, t * 0.5, 6) * 0.006 + n2('hR' + sd, t * 1.4, 6) * 0.0004) * A;
    const b = c.bob ?? 0;
    if (b > 0) {
      const w = t * Math.PI * 1.9;
      pos[1] += Math.abs(Math.sin(w)) * 0.028 * b - 0.012 * b;
      roll += Math.sin(w) * 0.0045 * b;
      look[1] += Math.abs(Math.sin(w + 0.6)) * 0.02 * b;
    }
  }

  let focusDist = Math.hypot(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]);
  // v8 audit F1: the DOF shader compares the focal distance with *view-space depth* (distance along the optical axis) but this
  // function returned the *Euclidean* distance -> every off-axis subject was slightly out of focus. Use depth along the axis.
  const fwdN = Math.hypot(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]) || 1;
  const fw: V3 = [(look[0] - pos[0]) / fwdN, (look[1] - pos[1]) / fwdN, (look[2] - pos[2]) / fwdN];
  if (c.focus && c.focus.length) {
    const dist = (p: V3 | number) => (typeof p === 'number' ? p : Math.max(0.2, (p[0] - pos[0]) * fw[0] + (p[1] - pos[1]) * fw[1] + (p[2] - pos[2]) * fw[2]));
    const f = c.focus;
    if (t <= f[0].t) focusDist = dist(f[0].p);
    else if (t >= f[f.length - 1].t) focusDist = dist(f[f.length - 1].p);
    else {
      for (let i = 0; i < f.length - 1; i++) {
        if (t >= f[i].t && t <= f[i + 1].t) {
          const u = ease.soft((t - f[i].t) / (f[i + 1].t - f[i].t));
          focusDist = lerp(dist(f[i].p), dist(f[i + 1].p), u);
        }
      }
    }
  }
  return {pos, look, fov, roll, focusDist, aperture: c.dof ?? 0};
}
