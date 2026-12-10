import type {ActorSpec} from '../style/Actor';
import type {CamKey} from '../style/camera';
import type {Beat} from './types';
import {rng, K} from '../style/util';
import type {Face} from '../style/characterCanvas';

/**
 * Shot compiler for the five episode sets (liceo_aula, liceo_corridor, camera_nico, bagno_nico, casa_matteo_party).
 * Everything is authored RELATIVE to the subject's anchor and the view direction, so one grammar (close / ots / two / wide)
 * works in every room, the camera never leaves the room (bounds clamp) and a reverse angle is just `rev: true`.
 */
export const EP_ENVS = new Set(['liceo_aula', 'liceo_corridor', 'camera_nico', 'bagno_nico', 'casa_matteo_party']);
export const TEEN_POOL = ['itRagazzo', 'itRagazza', 'itStudentessa', 'itNerd', 'itRagazzaOcchiali', 'itChitarrista', 'itTifoso', 'bobGirl', 'swoopBoy', 'glassesKid', 'blueBoy', 'greenKid', 'blondeGirl', 'bunGirl', 'longGirl', 'spikyBoy', 'bnSchoolBoy'];

type P2 = [number, number];
interface Env {
  sit: P2; stand: P2; ySit: number; bounds: {x: [number, number]; z: [number, number]};
  wide: {pos: [number, number, number]; look: [number, number, number]; fov: number};
  seats?: P2[];           // seated background students / guests
  groups?: P2[];          // standing background clusters
  yaw?: number;           // default view yaw (radians) — turns the camera toward the window etc.
}
const ENV: Record<string, Env> = {
  liceo_aula: {
    sit: [-3.3, -3.5], stand: [-1.7, -2.0], ySit: -0.4, bounds: {x: [-4.5, 4.5], z: [-5.6, 4.8]},
    wide: {pos: [1.4, 2.0, 4.6], look: [-0.9, 1.1, -3.6], fov: 44},
    seats: [[-2.0, -3.5], [0.6, -3.5], [1.9, -3.5], [3.5, -3.5], [-3.3, -1.5], [-2.0, -1.5], [0.6, -1.5], [1.9, -1.5], [3.5, -1.5], [-3.3, 0.5], [0.6, 0.5], [1.9, 0.5]],
    groups: [[3.4, -2.6]],
  },
  liceo_corridor: {
    sit: [-0.7, -1.0], stand: [-0.7, -1.0], ySit: -0.4, bounds: {x: [-2.2, 2.2], z: [-11, 3.9]},
    wide: {pos: [0.8, 1.9, 3.7], look: [-0.2, 1.4, -8], fov: 40},
    groups: [[-1.6, -4.6], [1.5, -6.6], [-0.9, -9.4], [1.7, -3.0]],
  },
  camera_nico: {
    sit: [0.7, -3.2], stand: [0.2, -1.0], ySit: -0.5, bounds: {x: [-1.7, 1.7], z: [-3.6, 3.6]},
    wide: {pos: [0.9, 1.9, 3.5], look: [-0.1, 0.9, -3.0], fov: 54},
  },
  bagno_nico: {
    sit: [0, -2.35], stand: [0, 0.9], ySit: -0.4, bounds: {x: [-1.3, 1.3], z: [-2.9, 3.3]},
    wide: {pos: [0.9, 1.75, 3.0], look: [0, 1.3, -3.1], fov: 46},
  },
  casa_matteo_party: {
    sit: [-2.8, -4.72], stand: [-0.8, -2.2], ySit: -0.42, bounds: {x: [-4.8, 4.8], z: [-5.4, 5.0]},
    wide: {pos: [-0.8, 1.9, 4.9], look: [0.2, 1.3, -4.0], fov: 44},
    seats: [[-3.9, -4.72], [-1.7, -4.72]],
    groups: [[3.0, -3.3], [-4.2, -2.8], [1.4, -0.4], [4.2, -0.6]],
  },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface EpCtx {
  b: Beat; dur: number; side: 1 | -1; push: number; seed: number;
  subjActor: (at: P2, extra?: Partial<ActorSpec>) => ActorSpec;
  mateActor: (at: P2, extra?: Partial<ActorSpec>) => ActorSpec;
  groups: (seed: number, centers: P2[], opts?: Partial<ActorSpec>) => ActorSpec[];
  walkers: (seed: number, n: number, lane: 'x' | 'z', zs: number[], bounds: [number, number]) => ActorSpec[];
  pool: string[];
  pushed: (k: CamKey, d: number) => CamKey;
  lookBias: (A: any, d: number) => Partial<ActorSpec>;
  A0: any; A1: any;
  base: any; whip: any;
}

const BG_SEAT_FACES: Face[] = ['attentive', 'bored', 'smile', 'attentive', 'curious', 'attentive', 'amused', 'bored'];

export function epShot(c: EpCtx): any {
  const {b, dur, side, push, seed} = c;
  const E = ENV[b.env];
  const pose = b.pose ?? (b.env === 'liceo_aula' || b.env === 'camera_nico' ? 'sit' : 'stand');
  const pose2 = b.pose2 ?? pose;
  const sit1 = pose === 'sit', sit2 = pose2 === 'sit';
  const S0: P2 = b.at ?? (sit1 ? E.sit : E.stand);
  const yaw = (b.yaw ?? E.yaw ?? 0);
  const sgn = b.rev ? -1 : 1;
  const d: P2 = [Math.sin(yaw) * sgn, -Math.cos(yaw) * sgn]; // view direction on the floor
  const r: P2 = [-d[1], d[0]];                                // screen-right on the floor
  const rel = (S: P2, u: number, v: number): P2 => [S[0] + r[0] * u - d[0] * v, S[1] + r[1] * u - d[1] * v];
  const y1 = sit1 ? E.ySit : undefined;
  const y2 = sit2 ? E.ySit : undefined;
  const eye = (y?: number) => 1.52 + (y ?? 0) * 0.95;
  const camAt = (S: P2, u: number, v: number, h: number): [number, number, number] => {
    const p = rel(S, u, v);
    return [clamp(p[0], E.bounds.x[0], E.bounds.x[1]), h, clamp(p[1], E.bounds.z[0], E.bounds.z[1])];
  };
  const lookAt = (S: P2, u: number, v: number, h: number): [number, number, number] => { const p = rel(S, u, v); return [p[0], h, p[1]]; };
  const hold = b.hold ? {arms: 'propUp' as const, prop: 'phone' as const, tint: b.env === 'camera_nico' || b.env === 'casa_matteo_party' ? '#cfd8ff' : undefined} : {};
  const subjX = (extra: Partial<ActorSpec> = {}) => ({y: y1, legs: !sit1, ...hold, ...extra});
  const mateX = (extra: Partial<ActorSpec> = {}) => ({y: y2, legs: !sit2, ...extra});
  const two = b.cast.length > 1;
  const sd = (b.speaker === 1 ? -1 : 1) as 1 | -1;
  void sd;

  /* ----- background life ----- */
  const rr = rng(seed * 11 + 5);
  const bgSeated = (n: number): ActorSpec[] => {
    const seats = (E.seats ?? []).filter((s) => Math.hypot(s[0] - S0[0], s[1] - S0[1]) > 1.05 && (!two || !b.at2 && Math.hypot(s[0] - (rel(S0, 1.25 * side, 0.2)[0]), s[1] - rel(S0, 1.25 * side, 0.2)[1]) > 1.05));
    const picked = seats.map((s) => ({s, k: rr()})).sort((a, b2) => a.k - b2.k).slice(0, n);
    const pool = c.pool.filter((p) => !b.cast.includes(p));
    return picked.map(({s}, i) => ({
      look: pool[Math.floor(rr() * pool.length)], at: s, y: E.ySit, res: 0.32, seed: seed + 40 + i, scale: 0.96 + rr() * 0.08,
      face: K([[0, BG_SEAT_FACES[Math.floor(rr() * BG_SEAT_FACES.length)]], [1.5 + rr() * 2, BG_SEAT_FACES[Math.floor(rr() * BG_SEAT_FACES.length)]]]),
      lookX: K([[0, (rr() - 0.5) * 0.5], [1 + rr() * 2, (rr() - 0.5) * 0.9], [3 + rr() * 2, (rr() - 0.5) * 0.4]]),
      facing: (rr() - 0.5) * 0.5,
      ...(b.phones && i % 2 === 0 ? {arms: 'propUp', prop: 'phone'} : {}),
    }) as ActorSpec);
  };
  const bg = (nSeat: number, nGroups: number): ActorSpec[] => {
    if (b.empty) return [];
    const out: ActorSpec[] = [];
    if (E.seats && nSeat > 0) out.push(...bgSeated(nSeat));
    if (E.groups && nGroups > 0) {
      const cs = E.groups.filter((g) => Math.hypot(g[0] - S0[0], g[1] - S0[1]) > 1.9).slice(0, nGroups);
      if (cs.length) out.push(...c.groups(seed + 3, cs, {y: undefined, legs: true, res: 0.34}));
    }
    return out;
  };
  const crowd = b.env === 'casa_matteo_party' ? 3 : b.env === 'liceo_aula' ? 5 : 0;
  const grp = b.env === 'casa_matteo_party' ? 3 : b.env === 'liceo_corridor' ? 3 : b.env === 'liceo_aula' ? 1 : 0;

  /* ----- bathroom mirror: foreground back-of-head + matched, mirrored reflection standing in the reflected room ----- */
  if (b.env === 'bagno_nico' && b.mirror) {
    const nd = Math.max(0.6, Math.min(1.2, dur / 4));
    const refl: P2 = [0, -3.85];
    // camera = Nico's own eye line facing the mirror: the reflection is never hidden by a foreground head (physically correct POV)
    const a: CamKey = {pos: [0.06 * side, 1.55, b.close ? -0.7 : 0.4], look: [0, 1.53, -3.85], fov: b.close ? 21 : 24};
    const shared = {seed, y: undefined as number | undefined};
    void shared; void nd;
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push * 0.6), handheld: 0.25, dof: 40, focus: [{t: 0, p: [refl[0], 1.55, refl[1]]}]},
      actors: [
        c.subjActor(refl, {y: undefined, legs: false, flip: true, facing: -0.12 * side, ...hold, light: {shadeAmt: 0.22}}),
      ],
    };
  }

  /* ----- wide ----- */
  if (b.framing === 'wide' || b.framing === 'orbs') {
    const w = E.wide;
    const a: CamKey = {pos: [w.pos[0], w.pos[1], w.pos[2]], look: [w.look[0], w.look[1], w.look[2]], fov: w.fov + 2};
    const S1 = S0;
    const enter = !!b.walk && dur >= 2.0;
    const P1: P2 = b.at2 ?? rel(S1, 1.3 * side, 0.1);
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push * 0.8), handheld: 0.35, dof: 5, focus: [{t: 0, p: [S1[0], 1.4, S1[1]]}]}, // v17: dof 12 -> 5 (a wide with aperture 12 looked like a tilt-shift miniature: every extra mush)
      actors: [
        enter
          ? c.subjActor(rel(S1, -3.0 * side, -0.5), subjX({legs: true, y: undefined, walk: {to: S1, t0: 0, t1: Math.min(2.6, dur * 0.7)}, facing: 0.6 * side}))
          : c.subjActor(S1, subjX({facing: 0.4 * side})),
        ...(two ? [c.mateActor(P1, mateX({facing: -0.45 * side, ...c.lookBias(c.A1, -0.3 * side)}))] : []),
        ...bg(crowd, grp),
        ...(b.env === 'liceo_corridor' ? c.walkers(seed + 9, 1, 'x', [-8.0], [-2.0, 2.0]) : []),
      ],
    };
  }

  /* ----- over the shoulder ----- */
  if (b.framing === 'ots' && two) {
    const P1: P2 = rel(S0, -1.1 * side, 2.25);
    const a: CamKey = {pos: camAt(S0, -0.3 * side, 3.9, eye(y1) + 0.03), look: lookAt(S0, -0.35 * side, -1.9, eye(y1)), fov: 28, roll: 0.01 * side};
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push), handheld: 0.45, dof: 34, focus: [{t: 0, p: [rel(S0, 0.4 * side, 0)[0], eye(y1), rel(S0, 0.4 * side, 0)[1]] as [number, number, number]}]},
      actors: [
        c.mateActor(P1, {y: y2 === undefined ? undefined : y2, legs: false, lookX: 0.9 * side, scale: 1.05, back: true}),
        c.subjActor(rel(S0, 0.4 * side, 0), subjX({facing: -0.3 * side, ...c.lookBias(c.A0, -0.45 * side)})),
        ...bg(crowd, grp),
      ],
    };
  }

  /* ----- two-shot ----- */
  if (b.framing === 'two' && two) {
    const P1: P2 = b.at2 ?? rel(S0, 1.25 * side, 0.15);
    const M: P2 = [(S0[0] + P1[0]) / 2, (S0[1] + P1[1]) / 2];
    const a: CamKey = {pos: camAt(M, -0.05 * side, b.phone ? 3.9 : 4.2, 1.3 + (y1 ?? 0) * 0.5), look: lookAt(M, 0, -2.5, 1.3 + (y1 ?? 0) * 0.5), fov: b.phone ? 40 : 30};
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push), handheld: 0.4, dof: 20, focus: [{t: 0, p: [S0[0], eye(y1), S0[1]]}, {t: Math.max(1, dur * 0.6), p: [P1[0], eye(y2), P1[1]]}]},
      actors: [
        c.subjActor(S0, subjX({facing: 0.45 * side, ...c.lookBias(c.A0, 0.4 * side)})),
        c.mateActor(P1, mateX({facing: -0.45 * side, ...c.lookBias(c.A1, -0.4 * side)})),
        ...bg(crowd, grp),
      ],
    };
  }

  /* ----- close (default, incl. 'insert' with a screen overlay, and single-cast 'ots'/'two') ----- */
  const cu = b.phone ? 0 : (b.screen ? 0.66 : 0.46) * side, // v18: hero no longer glued to the left/right edge (0.95/0.7 m put him at 22-28 % of the frame width); v17: with a phone overlay the hero is pushed further off-centre (head was clipped by the phone)
     lu = b.phone ? 0 : (b.screen ? 0.12 : 0.08) * side; // recorded phone video: the speaker is centred in the portrait window
  const a: CamKey = {pos: camAt(S0, cu, b.env === 'camera_nico' ? 2.7 : b.phone ? 2.5 : 3.1, eye(y1) + 0.02), look: lookAt(S0, lu, -2, eye(y1)), fov: b.screen ? 30 : 27, roll: b.phone ? 0 : 0.02 * side};
  const enterC = !!b.walk && dur >= 1.6;
  const mate: ActorSpec[] = two ? [c.mateActor(b.at2 ?? rel(S0, -1.5 * side, -1.5), mateX({legs: true, y: undefined, facing: 0.4 * side, ...c.lookBias(c.A1, 0.3 * side)}))] : [];
  return {
    ...c.base, ...c.whip,
    cam: {a, b: c.pushed(a, c.push), handheld: 0.5, dof: 34, focus: [{t: 0, p: [S0[0], eye(y1), S0[1]]}], bob: enterC ? 0.6 : undefined},
    actors: [
      enterC
        ? c.subjActor(rel(S0, -2.4 * side, 0.3), subjX({legs: true, y: undefined, walk: {to: S0, t0: 0, t1: Math.min(2.2, dur * 0.8)}, facing: 0.5 * side}))
        : c.subjActor(S0, subjX({facing: (two ? 0.4 : 0.28) * side, ...(two ? c.lookBias(c.A0, 0.3 * side) : {})})),
      ...mate,
      ...bg(crowd, grp),
    ],
  };
}
