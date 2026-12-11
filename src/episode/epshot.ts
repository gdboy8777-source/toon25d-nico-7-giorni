import type {ActorSpec} from '../style/Actor';
import type {CamKey} from '../style/camera';
import type {Beat} from './types';
import {rng, K} from '../style/util';
import type {Face} from '../style/characterCanvas';
import {inferEmotion} from '../perform/acting';
import React from 'react';
import {Stadium} from '../style/envs/inserts';

/**
 * Shot compiler for the five episode sets (liceo_aula, liceo_corridor, camera_nico, bagno_nico, casa_matteo_party).
 * Everything is authored RELATIVE to the subject's anchor and the view direction, so one grammar (close / ots / two / wide)
 * works in every room, the camera never leaves the room (bounds clamp) and a reverse angle is just `rev: true`.
 */
export const EP_ENVS = new Set(['liceo_aula', 'liceo_corridor', 'camera_nico', 'bagno_nico', 'casa_matteo_party', 'stadio']);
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
    sit: [-3.3, -3.5], stand: [-1.7, -2.0], ySit: -0.18, bounds: {x: [-4.5, 4.5], z: [-5.6, 4.8]},
    wide: {pos: [1.4, 2.0, 4.6], look: [-0.9, 1.1, -3.6], fov: 44},
    seats: [[-2.0, -3.5], [0.6, -3.5], [1.9, -3.5], [3.5, -3.5], [-3.3, -1.5], [-2.0, -1.5], [0.6, -1.5], [1.9, -1.5], [3.5, -1.5], [-3.3, 0.5], [0.6, 0.5], [1.9, 0.5]],
    groups: [[3.4, -2.6]],
  },
  liceo_corridor: {
    sit: [-0.7, -1.0], stand: [-0.7, -1.0], ySit: -0.18, bounds: {x: [-2.2, 2.2], z: [-11, 3.9]},
    wide: {pos: [0.8, 1.9, 3.7], look: [-0.2, 1.4, -8], fov: 40},
    groups: [[-1.6, -4.6], [1.5, -6.6], [-0.9, -9.4], [1.7, -3.0]],
  },
  camera_nico: {
    sit: [0.7, -3.2], stand: [0.2, -1.0], ySit: -0.26, bounds: {x: [-1.7, 1.7], z: [-3.6, 3.6]},
    wide: {pos: [0.9, 1.9, 3.5], look: [-0.1, 0.9, -3.0], fov: 54},
  },
  bagno_nico: {
    sit: [0, -2.35], stand: [0, 0.9], ySit: -0.18, bounds: {x: [-1.3, 1.3], z: [-2.9, 3.3]},
    wide: {pos: [0.9, 1.75, 3.0], look: [0, 1.3, -3.1], fov: 46},
  },
  casa_matteo_party: {
    sit: [-2.8, -4.72], stand: [-0.8, -2.2], ySit: -0.2, bounds: {x: [-4.8, 4.8], z: [-5.4, 5.0]},
    wide: {pos: [-0.8, 1.9, 4.9], look: [0.2, 1.3, -4.0], fov: 44},
    seats: [[-3.9, -4.72], [-1.7, -4.72]],
    groups: [[3.0, -3.3], [-4.2, -2.8], [1.4, -0.4], [4.2, -0.6]],
  },
  stadio: {
    sit: [0, -1], stand: [0, -1], ySit: -0.18, bounds: {x: [-6, 6], z: [-6, 8]},
    wide: {pos: [0, 4.2, 9], look: [0, 3.2, -14], fov: 50},
  },
};

/** v19 P0-2: free standing areas (x0,x1,z0,z1) where extras may stand without sitting inside desks / furniture */
const FREE: Record<string, Array<[number, number, number, number]>> = {
  liceo_aula: [[-1.25, -0.15, -5.9, 4.4], [2.45, 2.95, -5.9, 4.4], [-4.4, 4.4, -5.9, -4.15], [-4.4, 4.4, 2.0, 4.4], [4.1, 4.6, -5, 4], [-4.6, -3.9, -5, 4]],
  // v20d: tighter aisles — extras were standing inside the wall furniture / the speaker corner ("characters clip into random objects")
  liceo_corridor: [[-1.55, 1.55, -10.2, 3.0]],
  casa_matteo_party: [[-4.3, 3.2, -5.0, 4.4]],
};
/** heads wanted per framing (visible ones are guaranteed by sampling inside the camera cone) */
const CROWD_N: Record<string, Record<string, number>> = {
  liceo_aula: {wide: 34, two: 14, ots: 10, close: 8},
  liceo_corridor: {wide: 18, two: 12, ots: 8, close: 6},
  casa_matteo_party: {wide: 46, two: 24, ots: 14, close: 10},
};
export const crowdTarget = (env: string, framing: string) => CROWD_N[env]?.[framing] ?? 0;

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
// v23 B4: bg acting must respect story tone — smiling crowds at the ominous beats (cliffhanger!) read as a mistake
const BG_SEAT_FACES_DARK: Face[] = ['attentive', 'worried', 'bored', 'curious', 'shy', 'attentive', 'neutral', 'bored'];
const NEG_EMOS = new Set(['sad', 'angry', 'worried', 'tense', 'disgust', 'sob', 'rage', 'shock', 'fear', 'evil']);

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
  // v20 P2-10 FIX: the old eye() (1.52 + y*0.95) looked 19 cm ABOVE a seated actor's eyes (sprite eyes land at 1.48 + y - 0.133),
  // which framed the head high and let the 0.74 m desk hide the chin/neck ("head on desk"). The camera now sits exactly at the eye line.
  const eye = (y?: number) => (y === undefined ? 1.52 : 1.347 + y);
  const camAt = (S: P2, u: number, v: number, h: number): [number, number, number] => {
    const p = rel(S, u, v);
    return [clamp(p[0], E.bounds.x[0], E.bounds.x[1]), h, clamp(p[1], E.bounds.z[0], E.bounds.z[1])];
  };
  const lookAt = (S: P2, u: number, v: number, h: number): [number, number, number] => { const p = rel(S, u, v); return [p[0], h, p[1]]; };
  const hold = b.hold ? {arms: 'propUp' as const, prop: 'phone' as const, tint: b.env === 'camera_nico' || b.env === 'casa_matteo_party' ? '#cfd8ff' : undefined} : {};
  const subjX = (extra: Partial<ActorSpec> = {}) => ({y: y1, legs: !sit1, ...hold, ...(b.cast.length > 1 && b.text ? {talk: chatter(1)} : {}), ...extra});
  const mateX = (extra: Partial<ActorSpec> = {}) => ({y: y2, legs: !sit2, ...(b.cast.length > 1 && b.text ? {talk: chatter(2)} : {}), ...extra});
  const two = b.cast.length > 1;
  const sd = (b.speaker === 1 ? -1 : 1) as 1 | -1;
  void sd;

  /* ----- background life ----- */
  const rr = rng(seed * 11 + 5);
  // v23 B4: beat-scoped crowd mood (negative emo / ominous black screens → the DARK pool; no more giggling cliffhangers)
  const darkTone = (() => { const e = b.emo ?? inferEmotion(b.text); return (!!e && NEG_EMOS.has(e)) || b.screen?.kind === 'black'; })();
  const bgFaces = darkTone ? BG_SEAT_FACES_DARK : BG_SEAT_FACES;
  // v23 B3: principals in conversation beats get seeded chatter windows (talking mouths that actually flap)
  const chatter = (k: number) => { const r2 = rng(seed * 29 + k); const w: Array<[number, number]> = []; let t = 0.2 + r2() * 0.8; while (t < dur) { const len = 0.7 + r2() * 1.1; w.push([t, Math.min(dur, t + len)]); t += len + 0.9 + r2() * 1.7; } return w; };
  const bgSeated = (n: number): ActorSpec[] => {
    const seats = (E.seats ?? []).filter((s) => Math.hypot(s[0] - S0[0], s[1] - S0[1]) > 1.05 && (!two || !b.at2 && Math.hypot(s[0] - (rel(S0, 1.25 * side, 0.2)[0]), s[1] - rel(S0, 1.25 * side, 0.2)[1]) > 1.05));
    const picked = seats.map((s) => ({s, k: rr()})).sort((a, b2) => a.k - b2.k).slice(0, n);
    const pool = c.pool.filter((p) => !b.cast.includes(p));
    return picked.map(({s}, i) => ({
      look: pool[Math.floor(rr() * pool.length)], at: s, y: E.ySit, res: 0.75, seed: seed + 40 + i, scale: 0.96 + rr() * 0.08,
      face: K([[0, bgFaces[Math.floor(rr() * bgFaces.length)]], [1.5 + rr() * 2, bgFaces[Math.floor(rr() * bgFaces.length)]]]),
      // v23 C3: eyes bias to the SIDE (talking to neighbours) — the lens-stare "group photo" read
      lookX: K([[0, (rr() < 0.5 ? -1 : 1) * (0.3 + rr() * 0.5)], [1 + rr() * 2, (rr() < 0.5 ? -1 : 1) * (0.35 + rr() * 0.6)], [3 + rr() * 2, (rr() - 0.5) * 0.5]]),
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
      if (cs.length) out.push(...c.groups(seed + 3, cs, {y: undefined, legs: true, res: 0.6}));
    }
    return out;
  };
  const crowd = b.env === 'casa_matteo_party' ? 3 : b.env === 'liceo_aula' ? 5 : 0;
  const grp = b.env === 'casa_matteo_party' ? 3 : b.env === 'liceo_corridor' ? 3 : b.env === 'liceo_aula' ? 1 : 0;

  /* v19 P0-2: dense crowd. Extras are sampled INSIDE the camera cone (so every one is a visible head), in 3 depth bands (near 1.8-4.5 m,
     mid 4.5-8 m, far 8-16 m) -> the shot's DOF turns the far bands into bokeh. Cheap sprites (res 0.3). Corridor: a third of them walk, both ways. */
  const fillCrowd = (cam: CamKey, n: number, keepOut: P2[]): ActorSpec[] => {
    const rects = FREE[b.env];
    if (b.empty || !rects || n <= 0) return [];
    const rf = rng(seed * 17 + 3);
    const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], fn = Math.hypot(fx, fz) || 1;
    const F: P2 = [fx / fn, fz / fn], R: P2 = [-F[1], F[0]];
    const tanH = Math.tan(((cam.fov ?? 35) * Math.PI) / 360) * (16 / 9) * 0.9;
    // bands start just in front of the principal (never a giant head between lens and hero): near / mid / far
    const dS = Math.max(2.2, ((S0[0] - cam.pos[0]) * F[0] + (S0[1] - cam.pos[1 + 1]) * F[1]) - 1.0);
    const bands: Array<[number, number]> = [[dS, dS + 2.6], [dS + 2.6, dS + 6], [dS + 6, dS + 14]];
    const pool = c.pool.filter((p) => !b.cast.includes(p));
    const placed: P2[] = [];
    const out: ActorSpec[] = [];
    const area = rects.map((q) => (q[1] - q[0]) * (q[3] - q[2])), tot = area.reduce((x, y) => x + y, 0);
    for (let i = 0; i < n; i++) {
      // v21 A4: strict i%3 alternation laid the extras out in three straight depth ROWS ("school photo"). Weighted-random band pick + the
      // jittered placement breaks the grid; the near band stays rare so no one crowds the lens.
      const band = bands[rf() < 0.24 ? 0 : rf() < 0.62 ? 1 : 2];
      for (let k = 0, relax = 0; k < 500; k++) {
        if (k === 250) relax = 1;
        let u = rf() * tot, ri = 0; while (ri < rects.length - 1 && u > area[ri]) { u -= area[ri]; ri++; }
        const q = rects[ri], x = q[0] + rf() * (q[1] - q[0]), z = q[2] + rf() * (q[3] - q[2]);
        const dx = x - cam.pos[0], dz = z - cam.pos[2], depth = dx * F[0] + dz * F[1], lat = dx * R[0] + dz * R[1];
        // v20b: the old floor (dS*0.9 ≈ 1.9 m on a close shot) let an extra stand 1.9 m from the lens; the dolly-in (push up to ~1.1 m)
        // then brought it to 1.7 m = the "lens-breaking giant head" (f5361). Floor at subject depth + the dolly so extras are never
        // closer than the principal, whatever the camera move.
        if (depth < dS * 0.9 + 1.45 || Math.abs(lat) > tanH * depth) continue; // v23 C4: floor 1.1→1.45 — no more lens-hugging blur-heads
        if (!relax && (depth < band[0] || depth > band[1])) continue;
        if (keepOut.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.45) || placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.15)) continue;
        placed.push([x, z]);
        const walker = b.env === 'liceo_corridor' && i % 3 === 0;
        const dir = i % 2 ? 1 : -1;
        out.push({
          // v20d: res 0.3 made every NPC a "140p" blur next to the HD hero — band-based res (near 0.85 / mid 0.6 / far 0.4)
          look: pool[Math.floor(rf() * pool.length)], at: [x, z], res: [0.85, 0.6, 0.4][i % 3], seed: seed + 200 + i, scale: 0.94 + rf() * 0.14, legs: true,
          face: bgFaces[Math.floor(rf() * bgFaces.length)], facing: (rf() - 0.5) * 0.9,
          lookX: K([[0, (rf() < 0.5 ? -1 : 1) * (0.3 + rf() * 0.6)], [1 + rf() * 2, (rf() < 0.5 ? -1 : 1) * (0.3 + rf() * 0.6)]]),
          ...(walker ? {walk: {to: [Math.max(q[0], Math.min(q[1], x)), Math.max(q[2], Math.min(q[3], z + dir * (1.1 + rf() * 0.5) * dur))] as P2, t0: 0, t1: dur}} : {}),
          // v20: hands do story — some extras hold a phone, a newspaper or an espresso (was: phone only)
          ...(i % 7 === 3 ? {arms: 'propUp' as const, prop: 'phone' as const} : i % 11 === 5 ? {arms: 'propUp' as const, prop: 'newspaper' as const} : i % 13 === 7 ? {arms: 'propUp' as const, prop: 'espresso' as const} : {}),
        } as ActorSpec);
        break;
      }
    }
    return out;
  };
  const NF = crowdTarget(b.env, b.framing);

  /* ----- v19: the whole school (stadium-scale metaphor shot: 300+ instanced billboards) ----- */
  if (b.env === 'stadio') {
    const a: CamKey = {pos: [0, 3.4, 8.5], look: [0, 3.0, -14], fov: 52};
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push * 1.2), ease: 'inOut', lead: 0.3, handheld: 0.15, dof: 8, focus: [{t: 0, p: [0, 1.4, -1]}]},
      actors: [c.subjActor([0, -1], {y: undefined, legs: true, facing: 0.15 * side, scale: 1.0})],
      extras: React.createElement(Stadium, {count: b.stadium ?? 420, seed}),
    };
  }

  /* ----- bathroom mirror: foreground back-of-head + matched, mirrored reflection standing in the reflected room ----- */
  if (b.env === 'bagno_nico' && b.mirror) {
    const nd = Math.max(0.6, Math.min(1.2, dur / 4));
    const refl: P2 = [0, -3.85];
    // camera = Nico's own eye line facing the mirror: the reflection is never hidden by a foreground head (physically correct POV)
    // v22 CRIT-P7: the old fov 21/24 framing left 60% empty tiles and a tiny reflection at the story's BIGGEST beats. The mirror now
    // fills with head+chest (or face on the close variants); `blinks: []` keeps the eyes OPEN through the reveal (a random blink used
    // to land on the shock frame = "ti blocchi" with closed eyes).
    const a: CamKey = {pos: [0.06 * side, 1.55, b.close ? -1.3 : -0.3], look: [0, 1.53, -3.85], fov: b.close ? 17 : 19};
    const shared = {seed, y: undefined as number | undefined};
    void shared; void nd;
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push * 0.6), handheld: 0.25, dof: 18, focus: [{t: 0, p: [refl[0], 1.55, refl[1]]}]},
      actors: [
        c.subjActor(refl, {y: undefined, legs: false, flip: true, facing: -0.12 * side, blinks: [], ...hold, light: {shadeAmt: 0.22}}),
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
        ...fillCrowd(a, NF, [S1, P1]),
        ...(b.env === 'liceo_corridor' ? c.walkers(seed + 9, 1, 'x', [-8.0], [-2.0, 2.0]) : []),
      ],
    };
  }

  /* ----- over the shoulder ----- */
  if (b.framing === 'ots' && two) {
    // v20 P2-10 FIX: the old fg head at u=-1.1*side sat ~26° off axis at 1.65 m -> its centre was OUTSIDE the frame (cut by the edge
    // for the whole shot). Pulled in to -0.62*side so the blurred back-of-head reads as a proper OTS third, fully inside the frame.
    const P1: P2 = rel(S0, -0.62 * side, 2.1);
    const a: CamKey = {pos: camAt(S0, -0.3 * side, 3.9, eye(y1) + 0.03), look: lookAt(S0, -0.35 * side, -1.9, eye(y1)), fov: 28, roll: 0.01 * side};
    return {
      ...c.base, ...c.whip,
      cam: {a, b: c.pushed(a, c.push), handheld: 0.45, dof: 14, focus: [{t: 0, p: [rel(S0, 0.4 * side, 0)[0], eye(y1), rel(S0, 0.4 * side, 0)[1]] as [number, number, number]}]},
      actors: [
        c.mateActor(P1, {y: y2 === undefined ? undefined : y2, legs: false, lookX: 0.9 * side, scale: 1.05, back: true}),
        c.subjActor(rel(S0, 0.4 * side, 0), subjX({facing: -0.3 * side, ...c.lookBias(c.A0, -0.45 * side)})),
        ...bg(crowd, grp),
        ...fillCrowd(a, NF, [S0, P1]),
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
      cam: {a, b: c.pushed(a, c.push), handheld: 0.4, dof: 10, focus: [{t: 0, p: [S0[0], eye(y1), S0[1]]}, {t: Math.max(1, dur * 0.6), p: [P1[0], eye(y2), P1[1]]}]},
      actors: [
        c.subjActor(S0, subjX({facing: 0.45 * side, ...c.lookBias(c.A0, 0.4 * side)})),
        c.mateActor(P1, mateX({facing: -0.45 * side, ...c.lookBias(c.A1, -0.4 * side)})),
        ...bg(crowd, grp),
        ...fillCrowd(a, NF, [S0, P1]),
      ],
    };
  }

  /* ----- close (default, incl. 'insert' with a screen overlay, and single-cast 'ots'/'two') ----- */
  const cu = b.phone ? 0 : (b.screen ? 0.66 : 0.46) * side, // v18: hero no longer glued to the left/right edge (0.95/0.7 m put him at 22-28 % of the frame width); v17: with a phone overlay the hero is pushed further off-centre (head was clipped by the phone)
     lu = b.phone ? 0 : (b.screen ? 0.12 : 0.08) * side; // recorded phone video: the speaker is centred in the portrait window
  /* v19 P0-3: 9 close-up variants (storyboard `cv`, assigned by scripts/assign-camera.mjs; lint forbids equal neighbours and > 25 % share).
     Overlays (phone / screen) and walk-ins keep the standard lens: their composition is fixed by the UI. */
  const cv = b.walk || ((b.phone || b.screen) && ['ots', 'profile', 'xcu'].includes(b.cv ?? 'std')) ? 'std' : b.cv ?? 'std'; // UI overlays own the horizontal composition
  const dist0 = b.env === 'camera_nico' ? 2.7 : b.phone ? 2.5 : 3.1, e0 = eye(y1);
  let camU = cu, camV = dist0, camH = e0 + 0.02, lookH = e0, fovC = b.screen ? 30 : 27, rollC = b.phone ? 0 : 0.02 * side, lookU = lu, dofC = 15;
  let subjFacing = (two ? 0.4 : 0.28) * side, fg = false;
  switch (cv) {
    case 'low': camH = e0 - 0.6; lookH = e0 + 0.12; camV = dist0 - 0.3; break;                       // looking up at the hero
    case 'high': camH = e0 + 0.7; lookH = e0 - 0.12; camV = dist0 - 0.1; rollC = 0.0; break;          // looking down
    case 'ots': camU = -0.55 * side; lookU = 0.35 * side; camV = dist0 + 0.5; fg = true; break;        // back of a foreground head, hero off-centre
    case 'profile': camU = 0.9 * side; lookU = -0.1 * side; camV = dist0 - 0.2; subjFacing = -0.95 * side; break; // hero turned away from the lens (max body/head yaw)
    case 'xcu': camV = 1.55; fovC = 22; camH = e0 + 0.04; lookH = e0 + 0.03; dofC = 20; break;           // extreme close-up (eyes / brow)
    case 'dutch': rollC = 0.11 * side; break;
    case 'pullout': camV = dist0 - 0.5; break;                                                          // starts tight (the pull itself = motion 'pull')
    default: break;                                                                                     // 'std' and 'locked' share the classic lens
  }
  // v20 P2-10: on a two-shot the tight single-subject lenses must widen a little or the partner is pushed off the frame edge
  if (two) {
    if (cv === 'profile') { camU = 0.5 * side; lookU = -0.12 * side; camV = dist0 + 0.55; fovC = 31; subjFacing = -0.85 * side; }
    else if (cv === 'xcu') { fovC = 24; camV = 1.75; }
    else if (cv === 'low' || cv === 'high') { fovC = 29; camV = dist0 + 0.25; }
    else { fovC = 29; camV = dist0 + 0.25; } // v20b std/locked two: head-room for both heads under the handheld sway
  }
  const a: CamKey = {pos: camAt(S0, camU, camV, camH), look: lookAt(S0, lookU, -2, lookH), fov: fovC, roll: rollC};
  const enterC = !!b.walk && dur >= 1.6;
  // v20 P2-10 FIX: mate was at rel(S0, -1.5*side, -1.5) — on a 27° lens its head sat 27° off axis and was CUT by the frame edge for the
  // whole shot (f5570-5593). Now at -0.95*side / -0.85 it fills the opposite third; on the tight xcu lens it stays fully OUT of frame
  // (a clean absence beats a sliver of head at the edge); the profile variant widens to 31° so both heads fit.
  // v20b: explicit at2 anchors can sit 1.3-1.4 m off axis (= 18-19° > the 13.5° half-lens) and the partner was STILL cut at the
  // frame edge (f2262). Clamp the partner's lateral offset to ~11° of the lens so both heads always stay inside the frame.
  const mateAtRaw: P2 = b.at2 ?? (cv === 'xcu' ? rel(S0, -2.2 * side, -0.6) : rel(S0, -0.95 * side, -0.85));
  const latM = mateAtRaw[0] - S0[0], maxLat = Math.tan(0.19) * (Math.abs(mateAtRaw[1] - S0[1]) + 3.1);
  const mateAt: P2 = [S0[0] + Math.sign(latM) * Math.min(Math.abs(latM), maxLat), mateAtRaw[1]];
  const mate: ActorSpec[] = two ? [c.mateActor(mateAt, mateX({legs: true, y: undefined, facing: 0.4 * side, ...c.lookBias(c.A1, 0.3 * side)}))] : [];
  // single-cast 'ots' variant: a pool extra stands in the foreground with his/her back to the lens. v20b: at -0.7/1.75 the head filled
  // ~95 % of the frame height as a featureless dark ball (f13118 = the audit's "weird dark blur right side"). The ots2 recipe's
  // proportions (partially cut at the frame edge, ~60-70 % height, blurred) read as a real over-the-shoulder — mirror those.
  // v21 A5: at rel(S0, -0.82*side, 1.35) the "foreground head" sat only 0.27 m off the camera axis (camU -0.55*side on 'ots') = a giant
  // blur BALL dead centre (f10740). It now matches the good ots2 proportion (v20b): mostly OUTSIDE the frame edge, partially cut, blurred,
  // and its depth is clamped to ≥2.6 m from the lens so it can never fill the frame whatever the dolly does.
  const fgV = Math.max(0.35, camV - 2.6);
  // v23 C4: u -1.35→-1.7 + scale 0.92 — at 17° off-axis it still ate 30% of the frame (f19680); now it hugs the frame edge
  const fgHead: ActorSpec[] = fg && !two ? [{look: c.pool.filter((p) => !b.cast.includes(p))[seed % 5] ?? c.pool[0], at: rel(S0, -1.7 * side, fgV), y: y1 === undefined ? undefined : y1, legs: false, back: true, scale: 0.92, seed: seed + 77}] : [];
  return {
    ...c.base, ...c.whip,
    cam: {a, b: c.pushed(a, c.push), handheld: 0.35, dof: dofC, focus: [{t: 0, p: [S0[0], eye(y1), S0[1]]}], bob: enterC ? 0.6 : undefined},
    actors: [
      enterC
        ? c.subjActor(rel(S0, -2.4 * side, 0.3), subjX({legs: true, y: undefined, walk: {to: S0, t0: 0, t1: Math.min(2.2, dur * 0.8)}, facing: 0.5 * side}))
        : c.subjActor(S0, subjX({facing: subjFacing, ...(two ? c.lookBias(c.A0, 0.3 * side) : {})})),
      ...mate,
      ...fgHead,
      ...bg(crowd, grp),
      ...fillCrowd(a, NF, [S0, ...(two ? [mateAt] : [])]),
    ],
  };
}
