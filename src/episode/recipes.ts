import type {ShotSpec} from '../style/Stage';
import type {ActorSpec} from '../style/Actor';
import type {CamKey} from '../style/camera';
import {LOOKS} from '../style/characterCanvas';
import {rng, V3, Timeline, K, clamp} from '../style/util';
import type {CamSpec} from '../style/camera';
import {act, inferEmotion} from '../perform/acting';
import type {Arms, Face} from '../style/characterCanvas';
import type {Channel} from '../channel';
import type {Beat} from './types';
import {epShot, EP_ENVS, TEEN_POOL} from './epshot';

/**
 * Framing recipes: (beat, duration, index) -> ShotSpec.
 * They encode the SHOT GRAMMAR measured on the reference (docs/ANALYSIS.md §2, AUDIT_V3 §3):
 *   - eye level (1.1-1.5 m), seated cast, head-and-shoulders dominates, wide = punctuation
 *   - slow push-in of ≈0.5 m per 4 s + handheld breathing 0.3-0.5, hard cuts
 *   - asymmetric: the subject sits off-centre, the partner/foreground is out of focus
 *   - shallow DOF, focus on the subject (rack focus only when the beat names two people)
 */
const EXTRAS = Object.keys(LOOKS).filter((k) => !/^(it|bn)/.test(k)); // generic pool (v5: no longer mixes Italian/Bangla specials into other channels' crowds)
const ITALIAN = Object.keys(LOOKS).filter((k) => k.startsWith('it'));
const POOLS: Record<string, string[]> = {it: ITALIAN, bn: Object.keys(LOOKS).filter((k) => /^bn/.test(k)).concat(EXTRAS.slice(0, 4))};

function crowdAt(seed: number, n: number, xs: number[], zr: [number, number], opts: Partial<ActorSpec> = {}, pool: string[] = EXTRAS): ActorSpec[] {
  const r = rng(seed);
  return Array.from({length: n}, (_, i) => ({
    look: pool[Math.floor(r() * pool.length)],
    at: [xs[Math.floor(r() * xs.length)] + (r() - 0.5) * 0.5, zr[0] + r() * (zr[1] - zr[0])] as [number, number],
    res: 0.32,
    seed: seed + i,
    face: 'attentive' as const,
    lookX: (r() - 0.5) * 0.6,
    scale: 0.94 + r() * 0.14, // v6: identical heights read as clones
    ...opts,
  }));
}

/**
 * v7 conversation groups. v6 placed 2-3 people in a cluster but they stood like statues: same neutral face, nobody talking, nobody
 * turning (every actor was a billboard square to the lens).  Now every group is a SCENE in miniature:
 *   - members stand 3/4 toward the group centre (`facing`), glance at each other on irregular beats (lookX track)
 *   - turn-taking: 1.2-2.4 s speaking windows pass between members; the speaker flaps, gestures (Italian hands!), the others
 *     listen with a different expression each, a nod, a head tilt
 * Deterministic per seed.
 */
const BG_FACES: Face[] = ['attentive', 'smile', 'amused', 'curious', 'worried', 'awe', 'shy', 'smug', 'laugh', 'attentive', 'smile', 'bored']; // v10: 1 in 12 is bored (v9: 3 in 11 were neutral/bored = a dead crowd)
const BG_SPEAK: Face[] = ['smile', 'smirk', 'amused', 'worried', 'awe', 'smug', 'shout', 'curious'];
// v23 B4: dark-beat pools — crowds keep their conversations but no giggling at the ominous beats
const BG_FACES_DARK: Face[] = ['attentive', 'curious', 'worried', 'bored', 'shy', 'attentive', 'neutral', 'smirk'];
const BG_SPEAK_DARK: Face[] = ['worried', 'curious', 'smirk', 'attentive'];
const NEG_EMOS = new Set(['sad', 'angry', 'worried', 'tense', 'disgust', 'sob', 'rage', 'shock', 'fear', 'evil']);
const BG_GEST: Arms[] = ['hold', 'purse', 'shrug', 'heart', 'hip', 'up', 'think', 'beckon', 'purse', 'shrug'];
function groupsAt(seed: number, centers: Array<[number, number]>, pool: string[], dur: number, opts: Partial<ActorSpec> = {}, faces?: Face[]): ActorSpec[] {
  const r = rng(seed * 3 + 1);
  const out: ActorSpec[] = [];
  centers.forEach(([cx, cz], g) => {
    const n = 2 + (r() < 0.35 ? 1 : 0);
    // speaking windows
    const wins: Array<[number, number, number]> = [];
    let t = r() * 0.6, who = Math.floor(r() * n);
    while (t < dur) { const len = 1.2 + r() * 1.2; wins.push([t, Math.min(dur, t + len), who]); t += len + 0.15 + r() * 0.4; who = (who + 1 + Math.floor(r() * (n - 1))) % n; }
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * (0.62 + r() * 0.16);
      const mid = (n - 1) / 2;
      const speakerFirst = wins[0]?.[2] ?? 0;
      const sgn = k < mid ? 1 : k > mid ? -1 : (speakerFirst < k ? -1 : 1);
      const mine = wins.filter((w) => w[2] === k);
      const gl: Array<[number, number]> = [[0, sgn * (0.35 + r() * 0.3)]];
      for (let q = 0.8 + r() * 1.4; q < dur; q += 1.4 + r() * 2.4) gl.push([q, sgn * (r() < 0.3 ? -0.15 : 0.1 + r() * 0.5)]);
      const F0 = faces ?? BG_FACES, SP0 = faces ? BG_SPEAK_DARK : BG_SPEAK;
      const f0 = F0[Math.floor(r() * F0.length)];
      const faceKeys: Array<[number, Face]> = [[0, f0]];
      mine.forEach(([a0]) => faceKeys.push([a0, SP0[Math.floor(r() * SP0.length)]]));
      if (dur > 2.4) faceKeys.push([dur * (0.5 + r() * 0.3), F0[Math.floor(r() * F0.length)]]);
      faceKeys.sort((x, y) => x[0] - y[0]);
      const armKeys: Array<[number, Arms]> = [[0, 'rest']];
      mine.forEach(([a0, a1], q) => { if (a1 - a0 > 0.9 && (q + k) % 2 === 0) armKeys.push([a0 + 0.2, BG_GEST[Math.floor(r() * BG_GEST.length)]], [a1 - 0.1, 'rest']); });
      const tilt: Array<[number, number]> = [[0, 0]];
      if (!mine.length && dur > 1.5) { const tq = 0.6 + r() * (dur - 1.2); tilt.push([tq, 0.07 * sgn], [Math.min(dur, tq + 0.9), 0]); }
      out.push({
        look: pool[Math.floor(r() * pool.length)],
        at: [cx + off + (r() - 0.5) * 0.16, cz + (n === 3 ? (k === 1 ? -0.42 : 0.12) : (k === 0 ? 0.2 : -0.2)) + (r() - 0.5) * 0.3],
        // v17: members form a small triangle/stagger in depth instead of a ruler-straight row of identical statues
        scale: 0.92 + r() * 0.18,
        // v21 A4: a trailing comment used to swallow `res` + `seed` on this line — every group member rendered with the SAME seed
        // (identical blink/breath phase = "school-photo lineup" statues) and the shared low res. Restored.
        res: 0.34, seed: seed + g * 5 + k,
        face: K(faceKeys),
        // v22 CRIT-P8: even staggered groups read as a LINEUP when everyone faces the lens — 1 in 4 turns near-profile/back now
        facing: r() < 0.25 ? sgn * (1.15 + r() * 0.5) : sgn * (0.5 + r() * 0.4), lookX: K(gl), arms: K(armKeys), tilt: K(tilt),
        talk: mine.map(([a0, a1]) => [a0, a1] as [number, number]),
        ...opts,
      });
    }
  });
  return out;
}

/**
 * v7 ambient walkers: a living set has people passing THROUGH it. 'x' lane = cross the frame (piazza, mercato, stazione, caffè),
 * 'z' lane = walk toward the lens down an alley. Speed 1.0-1.4 m/s so feet and ground do not slide.
 */
function walkersAt(seed: number, n: number, dur: number, lane: 'x' | 'z', pool: string[], zs: number[], bounds: [number, number]): ActorSpec[] {
  const r = rng(seed * 11 + 5);
  return Array.from({length: n}, (_, i) => {
    const look = pool[Math.floor(r() * pool.length)];
    const speed = 1.0 + r() * 0.4;
    const span = bounds[1] - bounds[0];
    if (lane === 'z') {
      const x = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.7);
      const dist = Math.max(1.4, speed * dur);
      const z0 = zs[0] - r() * 3 - i * 1.6;
      const z1 = Math.min(zs[1], z0 + dist);
      return {look, at: [x, z0] as [number, number], walk: {to: [x + (r() - 0.5) * 0.4, z1] as [number, number], t0: 0, t1: dur}, legs: true, res: 0.36, seed: seed + 70 + i, scale: 0.95 + r() * 0.1};
    }
    const dir = r() < 0.5 ? 1 : -1;
    const dist = Math.min(span * 0.9, Math.max(1.4, speed * dur));
    const x0 = dir > 0 ? bounds[0] + r() * (span - dist) : bounds[1] - r() * (span - dist);
    return {look, at: [x0, zs[i % zs.length] - r() * 0.8] as [number, number], walk: {to: [x0 + dir * dist, zs[i % zs.length] - r() * 0.8] as [number, number], t0: 0, t1: dur}, legs: true, res: 0.36, seed: seed + 70 + i, scale: 0.95 + r() * 0.1};
  });
}

/** shift every key of an acting lookX track toward the partner (+ = viewer-right). Principals now turn to each other (3/4 body), not to the lens. */
function lookBias(A: {lookX: unknown}, d: number): Partial<ActorSpec> {
  const L = A.lookX;
  if (L instanceof Timeline) return {lookX: K(L.keys.map(([t, v]) => [t, clamp(v + d, -1, 1)] as [number, number]))};
  if (typeof L === 'number') return {lookX: clamp(L + d, -1, 1)};
  return {};
}

/**
 * v9 camera vocabulary — a cinematographer's kit (v6 had 5 moves; shots could still feel like one move repeated).
 * 16 moves, picked deterministically per beat, NEVER the same kind twice in a row:
 *  0 push · 1 handheld push · 2 pull-out reveal · 3/4 truck L/R (parallax) · 5 pedestal rise · 6 crane down · 7 dutch drift ·
 *  8/9 arc L/R (true orbit) · 10 dolly-zoom (vertigo) · 11 crash zoom · 12 low-angle hero push · 13 high-angle push ·
 *  14 tilt-up reveal · 15 run-and-gun (walking operator: bob + heavy shake)
 */
export const CAM_KINDS = 16;
const camKindRaw = (seed: number, i: number) => Math.abs(Math.imul(seed + i * 7919, 2654435761) >>> 8) % CAM_KINDS;
export function camKind(seed: number, i: number): number {
  const k = camKindRaw(seed, i);
  // beats are authored with `seed = 100 + i*7` — compare with what the previous beat would have chosen
  const prev = i > 0 ? camKindRaw(seed - 7, i - 1) : -1;
  return k === prev ? (k + 5) % CAM_KINDS : k;
}
function moveVariant(cam: CamSpec, i: number, seed: number, dur: number): CamSpec {
  if (cam.orbit) return cam;
  const kind = camKind(seed, i);
  const a = cam.a, k = Math.min(1.25, dur / 4);
  const f: V3 = [a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]];
  const n = Math.hypot(...f) || 1;
  const fwd: V3 = [f[0] / n, f[1] / n, f[2] / n];
  const right: V3 = [-fwd[2], 0, fwd[0]];
  const dir = kind % 2 ? 1 : -1;
  const fov0 = a.fov ?? 35;
  const hh = (m: number) => Math.max(cam.handheld ?? 0, m);
  switch (kind) {
    case 1: return {...cam, b: pushed(a, 0.6 * k), ease: 'op', handheld: hh(1.15)};
    case 2: return {...cam, b: pushed(a, -0.55 * k), ease: 'op', handheld: hh(0.6)};
    case 3: case 4: {
      const d = 0.55 * k * dir;
      return {...cam, ease: 'op', handheld: hh(0.7), b: {...a, pos: [a.pos[0] + right[0] * d, a.pos[1], a.pos[2] + right[2] * d], look: [a.look[0] + right[0] * d * 0.7, a.look[1], a.look[2] + right[2] * d * 0.7]}};
    }
    case 5: return {...cam, ease: 'soft', b: {...a, pos: [a.pos[0], a.pos[1] + 0.2 * k, a.pos[2]], look: [a.look[0], a.look[1] + 0.05, a.look[2]]}};
    case 6: return {...cam, ease: 'soft', a: {...a, pos: [a.pos[0], a.pos[1] + 0.22, a.pos[2]]}, b: {...a, pos: [a.pos[0], a.pos[1] - 0.02, a.pos[2]]}};
    case 7: return {...cam, ease: 'op', b: {...pushed(a, 0.4 * k), roll: (a.roll ?? 0) + 0.03 * dir}};
    case 8: case 9: {
      const c0: V3 = a.look;
      const dx = a.pos[0] - c0[0], dz = a.pos[2] - c0[2];
      const r = Math.hypot(dx, dz);
      if (r < 1.2) return {...cam, b: pushed(a, 0.4 * k)};
      const ang = (Math.atan2(dx, dz) * 180) / Math.PI;
      return {...cam, ease: 'op', handheld: hh(0.5), orbit: {center: c0, radius: r, from: ang, to: ang + 15 * k * dir, height: a.pos[1]}};
    }
    case 10: return {...cam, ease: 'soft', b: {...pushed(a, 0.7 * k), fov: fov0 * 1.32}};
    case 11: return {...cam, ease: 'snap', handheld: hh(0.8), b: {...a, fov: fov0 * 0.6}};
    case 12: return {...cam, ease: 'op', a: {...a, pos: [a.pos[0], a.pos[1] - 0.4, a.pos[2]], look: [a.look[0], a.look[1] + 0.12, a.look[2]]}, b: {...pushed({...a, pos: [a.pos[0], a.pos[1] - 0.34, a.pos[2]], look: [a.look[0], a.look[1] + 0.1, a.look[2]]}, 0.5 * k)}};
    case 13: return {...cam, ease: 'op', a: {...a, pos: [a.pos[0], a.pos[1] + 0.55, a.pos[2]], look: [a.look[0], a.look[1] - 0.12, a.look[2]]}, b: pushed({...a, pos: [a.pos[0], a.pos[1] + 0.48, a.pos[2]], look: [a.look[0], a.look[1] - 0.1, a.look[2]]}, 0.45 * k)};
    case 14: return {...cam, ease: 'soft', a: {...a, look: [a.look[0], a.look[1] - 0.55, a.look[2]]}, b: {...a, look: [a.look[0], a.look[1] + 0.02, a.look[2]]}};
    case 15: return {...cam, ease: 'linear', handheld: hh(1.5), bob: 1, b: pushed(a, 0.9 * k)};
    default: return {...cam, handheld: hh(0.9)};                                                  // 0: push-in (already authored by the recipe)
  }
}

/**
 * v19 P0-3: the four moves of the reference film. `hold` = locked-off (handheld <= 0.08: breathing only), the others are cubic in-out
 * with a 0.3 s lead-in (the operator needs a moment to start) so a push is bell-shaped instead of "fastest at frame 0".
 */
export function motionCam(cam: CamSpec, m: NonNullable<Beat['motion']>, dur: number, side: 1 | -1): CamSpec {
  if (cam.orbit) return cam;
  const a = cam.a, k = Math.min(1.25, dur / 4), lead = Math.min(0.3, dur * 0.2);
  if (m === 'hold') return {...cam, b: undefined, ease: 'inOut', handheld: Math.min(cam.handheld ?? 0, 0.08)};
  const hh = Math.min(cam.handheld ?? 0.25, 0.25);
  if (m === 'push') return {...cam, b: pushed(a, 0.5 * k), ease: 'inOut', lead, handheld: hh};
  if (m === 'pull') return {...cam, b: pushed(a, -0.5 * k), ease: 'inOut', lead, handheld: hh};
  const f: V3 = [a.look[0] - a.pos[0], 0, a.look[2] - a.pos[2]], n = Math.hypot(...f) || 1, right: V3 = [-f[2] / n, 0, f[0] / n], d = 0.4 * k * side; // drift = slow truck
  return {...cam, ease: 'inOut', lead, handheld: hh, b: {...a, pos: [a.pos[0] + right[0] * d, a.pos[1], a.pos[2] + right[2] * d], look: [a.look[0] + right[0] * d * 0.8, a.look[1], a.look[2] + right[2] * d * 0.8]}};
}

/** move camera key `d` metres along its viewing direction (a push-in) */
function pushed(k: CamKey, d: number): CamKey {
  const v: V3 = [k.look[0] - k.pos[0], k.look[1] - k.pos[1], k.look[2] - k.pos[2]];
  const n = Math.hypot(...v) || 1;
  return {...k, pos: [k.pos[0] + (v[0] / n) * d, k.pos[1] + (v[1] / n) * d, k.pos[2] + (v[2] / n) * d]};
}

const mirrorX = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];
const flipKey = (k: CamKey, s: number): CamKey => ({...k, pos: mirrorX(k.pos, s), look: mirrorX(k.look, s)});

export interface CompileCtx {
  ch?: Channel;
  /** gestures used by the previous beat for [subject, partner] (filled by compileEpisode) */
  last?: [Arms | undefined, Arms | undefined];
}
export type CompiledShot = ShotSpec & {used?: [Arms | undefined, Arms | undefined]};

/** compile a whole storyboard, threading per-actor gesture memory from beat to beat (so the same gesture is not repeated back-to-back) */
export function compileEpisode(beats: Beat[], ch?: Channel): CompiledShot[] {
  const out: CompiledShot[] = [];
  beats.forEach((b, i) => out.push(compileBeat(b, i, {ch, last: out[i - 1]?.used})));
  return out;
}

/**
 * v13 (animator audit S1): bodies passed through each other. A head is ~0.62 m across (HR 150 px x 2 x PX) but extras were jittered at >= 0.62 m
 * centre-to-centre with random depth, so neighbours' heads/torsos interpenetrated (v12 lungomare wide: a beanie head inside a yellow jacket, a
 * top hat inside a bow-tie). The user's own engine has a `bodies` validator that measures every pair; this is the same idea at authoring time:
 * extras are pushed apart (principals never move, walkers are skipped), at most 6 relaxation passes.
 */
const isExtra = (a: ActorSpec) => a.res !== undefined && a.res < 0.5 && !a.walk && !a.orb;
export function declump(actors: ActorSpec[]): ActorSpec[] {
  const out = actors.map((a) => ({...a, at: [a.at[0], a.at[1]] as [number, number]}));
  for (let it = 0; it < 6; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const A = out[i], B = out[j];
      if (A.walk || B.walk) continue;
      const ea = isExtra(A), eb = isExtra(B);
      if (!ea && !eb) continue;
      const sc = ((A.scale ?? 1) * (LOOKS[String(A.look)]?.size ?? 1) + (B.scale ?? 1) * (LOOKS[String(B.look)]?.size ?? 1)) / 2;
      const rx = 0.72 * sc, rz = 0.5;
      const dx = B.at[0] - A.at[0], dz = B.at[1] - A.at[1];
      const n = Math.hypot(dx / rx, dz / rz);
      if (n >= 1) continue;
      const dir = dx === 0 ? (i % 2 ? 1 : -1) : Math.sign(dx);
      const push = (rx - Math.abs(dx)) + 0.02;
      const wA = ea ? (eb ? 0.5 : 1) : 0, wB = eb ? (ea ? 0.5 : 1) : 0;
      A.at[0] -= dir * push * wA; B.at[0] += dir * push * wB;
      moved = true;
    }
    if (!moved) break;
  }
  return out;
}

/** v13 P1: nobody ever sat on a bench (v12 lungomare: an empty bench with 8 people standing in a row in front of it). Extras whose spot is on a bench sit on it. */
const BENCHES: Record<string, Array<{x: number; z: number; w: number}>> = {lungomare: [{x: -1.4, z: -2.5, w: 1.8}]};
export function seatOnBenches(env: string, actors: ActorSpec[]): ActorSpec[] {
  const bs = BENCHES[env];
  if (!bs) return actors;
  return actors.map((a) => {
    if (!isExtra(a)) return a;
    const bn = bs.find((b) => Math.abs(a.at[0] - b.x) < b.w / 2 + 0.1 && Math.abs(a.at[1] - b.z) < 1.1);
    return bn ? {...a, sit: true, legs: true, at: [Math.max(bn.x - bn.w / 2 + 0.3, Math.min(bn.x + bn.w / 2 - 0.3, a.at[0])), bn.z + 0.02] as [number, number]} : a;
  });
}

/**
 * v14 (blocking B4): an extra standing NEARER the lens than the principals becomes a huge blurry blob in front of the face (v14 first render: a blue-beanie
 * extra at z 2.4 filled half the OTS frame, a top-hat extra covered the hero in the wide). In every non-wide framing extras now stay >= 0.8 m BEHIND the
 * nearest principal; wides keep only the lateral rule (never within 1.1 m of a principal's x while in front of it). Principals / walkers / orb people never move.
 */
export function clearFront(framing: string, actors: ActorSpec[]): ActorSpec[] {
  const pr = actors.filter((a) => !isExtra(a) && !a.walk);
  if (!pr.length) return actors;
  const minZ = Math.min(...pr.map((a) => a.at[1]));
  let k = 0;
  return actors.map((a) => {
    if (!isExtra(a)) return a;
    const front = a.at[1] > minZ - 0.4;
    if (!front) return a;
    if (framing === 'wide' || framing === 'orbs') {
      const near = pr.find((p) => Math.abs(p.at[0] - a.at[0]) < 1.1 && a.at[1] > p.at[1]);
      return near ? {...a, at: [a.at[0], near.at[1] - 0.9 - 0.25 * (k++ % 3)] as [number, number]} : a;
    }
    return {...a, at: [a.at[0], minZ - 0.8 - 0.3 * (k++ % 3)] as [number, number]};
  });
}

/**
 * v18 EYE CONTACT. v17 wrote the gaze of both people in a conversation from `side` (a camera-drift flag), not from where the partner
 * actually stands on screen: the default 'base' gaze even pointed AWAY from the partner, so nobody ever looked at anybody.
 * Now, for every beat with two principals, the screen direction to the partner is measured from the real camera + floor positions;
 * body yaw turns 50 % toward them and the eyes the rest. The listener holds the speaker's eyes (brief glances down / away every 2-4 s),
 * the speaker looks away while thinking at the start of a line then returns to the partner.  Explicit `gaze` / phone-holding beats are left alone.
 */
function eyeContact(shot: any, b: Beat, seed: number): any {
  if (!shot.actors || b.cast.length < 2 || b.gaze || b.hold || b.phone || !EP_ENVS.has(String(b.env))) return shot;
  const a = shot.cam?.a; if (!a) return shot;
  const fx = a.look[0] - a.pos[0], fz = a.look[2] - a.pos[2], n = Math.hypot(fx, fz) || 1;
  const rx = -fz / n, rz = fx / n; // screen-right on the floor
  const P: any[] = shot.actors;
  const iA = P.findIndex((x) => x.look === b.cast[0] && x.focus), iB = P.findIndex((x) => x.look === b.cast[1] && !x.back && !x.focus);
  if (iA < 0 || iB < 0) return shot;
  const endOf = (x: any): [number, number] => (x.walk ? x.walk.to : x.at);
  const dur = shot.dur as number;
  const make = (self: any, other: any, speaking: boolean, salt: number) => {
    const s = endOf(self), o = endOf(other);
    const dx = o[0] - s[0], dz = o[1] - s[1], dist = Math.hypot(dx, dz) || 1;
    const sx = dx * rx + dz * rz;
    let tw = Math.max(-0.9, Math.min(0.9, (sx / Math.max(0.7, dist)) * 1.25));
    if (Math.abs(tw) < 0.3) tw = (tw < 0 ? -1 : 1) * 0.3;
    const r = rng(seed * 17 + salt);
    const eyes = tw * 0.5, away = -Math.sign(tw) * 0.28;
    const lx: Array<[number, number]> = [], ly: Array<[number, number]> = [];
    if (speaking && dur > 1.6) { lx.push([0, eyes + away * 1.2]); ly.push([0, -0.25]); lx.push([0.35 + r() * 0.35, eyes]); ly.push([0.35, 0]); }
    else { lx.push([0, eyes]); ly.push([0, 0]); }
    for (let t = (speaking ? 1.6 : 1.1) + r() * 1.2; t < dur - 0.5; t += (speaking ? 2.2 : 2.8) + r() * 1.6) {
      const down = r() < 0.5;
      lx.push([t, eyes + (down ? away * 0.4 : away * 1.1)]); ly.push([t, down ? 0.4 : -0.15]);
      lx.push([t + 0.45 + r() * 0.4, eyes]); ly.push([t + 0.45, 0]);
    }
    return {facing: tw * 0.5, lookX: K(lx.sort((p, q) => p[0] - q[0])), lookY: K(ly.sort((p, q) => p[0] - q[0]))};
  };
  const spk = b.speaker;
  const out = P.map((x) => x);
  out[iA] = {...P[iA], ...make(P[iA], P[iB], spk === 0, 1)};
  out[iB] = {...P[iB], ...make(P[iB], P[iA], spk === 1, 2)};
  return {...shot, actors: out};
}

export function compileBeat(b: Beat, i: number, ctx: CompileCtx = {}): CompiledShot {
  const shot0: CompiledShot = eyeContact(compileShot(b, i, ctx), b, b.seed ?? 100 + i * 7);
  const shot = shot0.actors ? {...shot0, actors: declump(seatOnBenches(String(b.env), clearFront(String(b.framing), shot0.actors)))} : shot0;
  const seed = b.seed ?? 100 + i * 7;
  const walks = (shot.actors ?? []).some((a) => a.walk); // walking shots keep the authored push (the walkers define the move)
  const cam = walks || b.cam === 'push' ? shot.cam : b.motion ? motionCam(shot.cam, b.motion, shot.dur, (b.side ?? (i % 2 ? 1 : -1)) as 1 | -1) : moveVariant(shot.cam, i, seed, shot.dur);
  return {...shot, cam: {...cam, seed}};
}

function compileShot(b: Beat, i: number, ctx: CompileCtx): CompiledShot {
  const lang = ctx.ch?.lang;
  // v15: backstage people for the opera stage (a stage full of street extras = wrong place)
  const OPERA = ['itMacchinista', 'itBallerina', 'itSuggeritrice', 'itMaestro', 'itCritico', 'itSoprano', 'itTenore', 'itImpresario'];
  const pool = EP_ENVS.has(String(b.env)) ? TEEN_POOL : b.env === 'palco' ? OPERA : (lang && POOLS[lang]) || EXTRAS;
  const boost = ctx.ch?.acting?.gestureBoost;
  // v6: principals never appear a second time in the background (v5 stills showed the hero's clone standing next to him)
  const principals = new Set<string>(b.cast);
  const bgPool = pool.filter((k) => !principals.has(k));
  const crowd = (seed: number, n: number, xs: number[], zr: [number, number], opts: Partial<ActorSpec> = {}) => crowdAt(seed, n, xs, zr, opts, bgPool.length ? bgPool : pool);
  const dur0 = Math.max(0.5, b.end - b.start);
  // v23 B4: conversation groups follow the beat's mood (negative emo / ominous black screens → the DARK pool)
  const darkTone = (() => { const e = b.emo ?? inferEmotion(b.text); return (!!e && NEG_EMOS.has(e)) || b.screen?.kind === 'black'; })();
  const groups = (seed: number, centers: Array<[number, number]>, opts: Partial<ActorSpec> = {}) => groupsAt(seed, centers, bgPool.length ? bgPool : pool, dur0, opts, darkTone ? BG_FACES_DARK : undefined);
  const walkers = (seed: number, n: number, lane: 'x' | 'z', zs: number[], bounds: [number, number]) => walkersAt(seed, n, dur0, lane, bgPool.length ? bgPool : pool, zs, bounds);
  const dur = Math.max(0.5, b.end - b.start);
  const side = (b.side ?? (i % 2 ? 1 : -1)) as 1 | -1;
  const push = 0.5 * (dur / 4); // metres
  const seed = b.seed ?? 100 + i * 7;
  const subj = b.cast[0] ?? 'curlKid';
  const mate = b.cast[1] ?? 'bunGirl';
  const orbOf = (v: Beat['orb']) => (typeof v === 'number' ? v : undefined); // 'cont' is resolved in Episode (resolveOrbs)
  const side0 = side;
  // v4 acting: one performance track per principal; crowd extras keep the rig's own idle
  const A0 = act(subj, {text: b.text, emo: b.emo, face: b.face, speaking: b.speaker === 0, react: b.react, gaze: b.gaze, gesture: b.gesture}, dur, seed, 0, side0, {lastGesture: ctx.last?.[0], boost});
  const A1 = act(mate, {text: undefined, emo: b.emo2, speaking: b.speaker === 1, react: b.react2}, dur, seed + 1, 1, side0, {lastGesture: ctx.last?.[1], boost});
  // a recipe may add a static seat lean (`tilt: number`); fold it into the acting tilt track instead of killing the reaction
  const withTilt = (A: typeof A0, extra: Partial<ActorSpec>): Partial<ActorSpec> => {
    if (typeof extra.tilt !== 'number' || !(A.tilt instanceof Timeline)) return {};
    const off = extra.tilt;
    return {tilt: K(A.tilt.keys.map(([t, v]) => [t, v + off] as [number, number]))};
  };
  const seated = b.env === 'cafeteria';
  const y = seated ? -0.4 : undefined;
  const base = {env: b.env, dur, used: [A0.gestureUsed, A1.gestureUsed] as [Arms | undefined, Arms | undefined]};
  const whip = b.transition === 'whip' ? {whipIn: 6, whipOut: 6} : {};

  // v7 audit: Look.size (children 0.72) pushed a child principal's head below the frame (and out of the OTS foreground entirely).
  // Principals keep the kid's smaller *feel* (0.9 of the adult scale) but are framed like adults.
  const kidK = (l: string) => { const sz = LOOKS[l]?.size ?? 1; return sz < 1 ? 0.9 / sz : 1; };
  const subjActor = (at: [number, number], extra: Partial<ActorSpec> = {}): ActorSpec => ({
    look: subj, at, y, focus: true, ...A0, orb: orbOf(b.orb) != null ? {timer: orbOf(b.orb)} : undefined, seed, ...extra, scale: (extra.scale ?? 1) * kidK(subj), ...withTilt(A0, extra),
  });
  const mateActor = (at: [number, number], extra: Partial<ActorSpec> = {}): ActorSpec => ({
    look: mate, at, y, ...A1, orb: orbOf(b.orb2) != null ? {timer: orbOf(b.orb2)} : undefined, seed: seed + 1,
    // v15: an OTS foreground head is a back-lit silhouette in the film (dark, soft rim) — never a bright disc that competes with the speaker
    ...(extra.back && !extra.tint ? {tint: '#8f88aa'} : {}), ...extra, scale: (extra.scale ?? 1) * kidK(mate), ...withTilt(A1, extra),
  });

  if (EP_ENVS.has(String(b.env))) return epShot({b, dur, side, push, seed, subjActor, mateActor, groups, walkers, pool: bgPool.length ? bgPool : pool, pushed, lookBias, A0, A1, base, whip}) as CompiledShot;

  /* ------------------------------------------------------------------ bus: two seats, window mullions */
  if (b.env === 'bus') {
    // v4: the v3 'close' camera sat 1 m from two seated heads (two giant overlapping faces) -> pull back, keep the lens tight
    const a: CamKey = b.framing === 'close' && b.cast.length > 1
      ? {pos: [-0.6, 1.25, -0.9], look: [0.8, 1.2, 0.62], fov: 50}
      : {pos: [0, 1.3, 0], look: [0.85, 1.4, 0.65], fov: b.framing === 'close' ? 40 : 52};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push * 0.5), handheld: 0.5, dof: b.framing === 'close' ? 30 : 22, focus: [{t: 0, p: [0.85, 1.45, 0.65]}]},
      actors: [
        subjActor([0.55, 0.62], {y: -0.2, scale: 0.92, tilt: 0.04}),
        ...(b.framing !== 'close' || b.cast.length > 1 ? [mateActor([1.05, 0.62], {y: -0.2, scale: 0.92, tilt: -0.1})] : []),
      ],
      overlay: undefined,
    };
  }

  /* ------------------------------------------------------------------ stage: lone figure in a white circle */
  if (b.env === 'stage') {
    const a: CamKey = b.framing === 'wide'
      ? {pos: [0, 1.0, 7.4], look: [0, 1.3, -2], fov: 30}
      : {pos: [0, 1.1, 5.0], look: [0, 1.4, -2], fov: 30};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push * 0.6), handheld: 0.3, dof: 12, focus: [{t: 0, p: [0, 1.4, -2]}]},
      actors: [subjActor([0, -2], {y: undefined, legs: true, scale: 1.25, light: {shadeAmt: 0.5}, arms: 'hold'})],
    };
  }

  /* ------------------------------------------------------------------ hallway: depth corridor, walkers */
  if (b.env === 'hallway') {
    if (b.framing === 'wide' || b.framing === 'two' || b.framing === 'orbs') {
      const a: CamKey = {pos: [0.1 * side, 1.15, 4.2], look: [0, 1.35, -8], fov: 34};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push * 1.4), handheld: 0.9, dof: 14, focus: [{t: 0, p: [0, 1.4, -4]}, {t: dur, p: [0, 1.4, -0.8]}]},
        actors: [
          subjActor([-0.35, -9], {y: undefined, walk: {to: [-0.35, 0.2], t0: 0, t1: dur}, legs: true}),
          mateActor([0.45, -9.8], {y: undefined, walk: {to: [0.45, -0.7], t0: 0, t1: dur}, legs: true}),
          ...crowd(seed, 3, [-1.4, 1.4], [-6, -11], {y: undefined, legs: true}),
        ],
      };
    }
    const a: CamKey = {pos: [0.25 * side, 1.4, 2.6], look: [0, 1.45, -3], fov: 27};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push), handheld: 0.5, dof: 36, focus: [{t: 0, p: [0, 1.45, -0.4]}]},
      actors: [
        subjActor([0, -0.4], {y: undefined, lookX: 0.5 * side}),
        ...(b.framing === 'ots' ? [mateActor([-0.5 * side, 1.2], {y: undefined, lookX: 0.9 * side, back: true})] : []),
        ...crowd(seed, 4, [-1.3, 1.3], [-4, -9], {y: undefined, legs: true}),
      ],
    };
  }

  /* ------------------------------------------------------------------ Italian sets: caffè · piazza · vicolo (v5/v6) + trattoria · mercato · stazione (v7) */
  if (b.env === 'caffe' || b.env === 'piazza' || b.env === 'vicolo' || b.env === 'trattoria' || b.env === 'mercato' || b.env === 'stazione' || b.env === 'canale' || b.env === 'gelateria' || b.env === 'pizzeria' || b.env === 'terrazza' || b.env === 'lungomare' || b.env === 'enoteca' || b.env === 'cucina' || b.env === 'palco') {
    const cf = b.env === 'caffe', vi = b.env === 'vicolo', tr = b.env === 'trattoria', me = b.env === 'mercato', stz = b.env === 'stazione';
    // v8 sets: each carries its own staging numbers (all positions verified inside the set bounds)
    const ca = b.env === 'canale', ge = b.env === 'gelateria', pz = b.env === 'pizzeria', te = b.env === 'terrazza', lm = b.env === 'lungomare', en = b.env === 'enoteca', cu = b.env === 'cucina', pa = b.env === 'palco';
    const ov = ca ? {
      centers: [[-4.8, -1.0], [4.6, 1.0], [-2.6, 2.6], [2.4, -0.2]] as Array<[number, number]>, wb: [-5, 5] as [number, number], wz: [-0.9, -0.2],
      wide: {pos: [1.0 * side, 2.1, 6.4], look: [0, 1.3, -6], fov: 40} as CamKey, orb: {pos: [0, 1.7, 5.4], look: [0, 1.5, -6], fov: 38} as CamKey,
    } : ge ? {
      centers: [[-3.2, -1.8], [3.2, -1.5], [-1.3, -2.2], [1.5, -2.0]] as Array<[number, number]>, wb: [-3.5, 3.5] as [number, number], wz: [-1.2, -2.2],
      wide: {pos: [0.8 * side, 1.9, 3.4], look: [0, 1.3, -4], fov: 46} as CamKey, orb: {pos: [0, 1.75, 3.6], look: [0, 1.4, -4], fov: 46} as CamKey,
    } : pz ? {
      centers: [[-3.6, -2.6], [3.0, -2.2], [-0.8, -2.9], [1.8, -3.2]] as Array<[number, number]>, wb: [-3.2, 3.2] as [number, number], wz: [-2.0, -2.9],
      wide: {pos: [0.8 * side, 1.9, 3.5], look: [0, 1.3, -4.5], fov: 46} as CamKey, orb: {pos: [0, 1.75, 3.7], look: [0, 1.4, -4.5], fov: 46} as CamKey,
    } : te ? {
      // v11 terrazza: table + pergola at z -2.4 .. 0.8, balustrade at z -4.85, camera stays inside z <= 5.6
      centers: [[-3.5, 0.9], [3.4, -0.5], [-1.4, -3.5], [1.9, -3.9]] as Array<[number, number]>, wb: [-3.8, 3.8] as [number, number], wz: [-3.3, -4.1],
      wide: {pos: [0.9 * side, 1.9, 5.4], look: [0, 1.5, -4.5], fov: 42, roll: 0.012 * side} as CamKey, orb: {pos: [0, 1.7, 4.8], look: [0, 1.7, -4.5], fov: 42} as CamKey,
    } : lm ? {
      // v12 lungomare: promenade z -2.9 .. 6, sea wall z -3.2; camera stays inside z <= 5.4, walkers stay in front of the wall
      centers: [[-4.2, 2.2], [3.8, 0.4], [-1.4, -1.9], [1.9, -2.5]] as Array<[number, number]>, wb: [-4, 4] as [number, number], wz: [-1.7, -2.4],
      wide: {pos: [1.1 * side, 2.7, 5.3], look: [0, 1.0, -7], fov: 44, roll: 0.01 * side} as CamKey, orb: {pos: [0, 1.7, 4.8], look: [0, 1.6, -6], fov: 42} as CamKey,
    } : en ? {
      // v13 enoteca: room x +-6, z -6.6 .. 6.5, ceiling 3.6; counter at z -3.7 (x 0.2..4.6), candle table (-3, -0.8): groups avoid both
      centers: [[-3.8, 2.4], [3.6, 1.0], [-1.0, -2.6], [0.4, -5.2]] as Array<[number, number]>, wb: [-3.5, 3.5] as [number, number], wz: [0.6, 1.8],
      wide: {pos: [1.0 * side, 1.9, 5.2], look: [0, 1.3, -4.5], fov: 46} as CamKey, orb: {pos: [0, 1.7, 4.6], look: [0, 1.4, -4.5], fov: 44} as CamKey,
    } : cu ? {
      // v14 cucina: room x +-5.1, z -6.1 .. 5.6, ceiling 3.4; table (1.2,-1.4) 2.7 x 1.1, stove (-3.2,-5.55): groups keep to the open floor
      centers: [[-3.6, 0.6], [3.8, 0.8], [-3.4, -2.4], [0.2, -4.4]] as Array<[number, number]>, wb: [-3.4, 3.4] as [number, number], wz: [0.2, 0.8],
      wide: {pos: [1.0 * side, 1.9, 4.6], look: [0, 1.3, -4], fov: 46} as CamKey, orb: {pos: [0, 1.7, 4.6], look: [0, 1.4, -4], fov: 44} as CamKey,
    } : pa ? {
      // v15 palco: stage x +-5.4, z -6.6 .. 5.6; piano (-3.7,-3.3), crates (3.9,-4.3), ghost light (2.3,-0.4): groups keep clear of them
      centers: [[-3.6, -0.6], [3.7, -1.6], [-0.8, -4.6], [1.0, -5.2]] as Array<[number, number]>, wb: [-3.4, 3.4] as [number, number], wz: [-0.8, -1.6],
      wide: {pos: [1.0 * side, 1.9, 5.0], look: [0, 1.4, -4.5], fov: 46} as CamKey, orb: {pos: [0, 1.7, 4.6], look: [0, 1.5, -4.5], fov: 44} as CamKey,
    } : null;
    const interior = cf || tr || ge || pz || en || cu || pa;
    // conversation groups, staggered in depth — never one line of identical scale
    const centers: Array<[number, number]> = ov ? ov.centers : cf
      ? [[-3.7, -1.6], [3.5, -2.2], [-2.0, -2.6], [1.6, -1.5]]
      : tr ? [[-3.4, -4.8], [3.0, -5.6], [-1.4, -8.0], [1.6, -9.8]]
      : me ? [[-1.6, -4.2], [1.6, -5.8], [-1.7, -8.0], [1.6, -9.8], [-1.5, -12], [1.5, -13.6]]
      : stz ? [[-2.4, -4.5], [1.0, -6.8], [-2.2, -9.5], [0.8, -11.5], [-2.0, -14], [0.6, -16]]
      : vi ? [[-1.7, -4.8], [1.7, -7.4], [-1.4, -10.2], [1.5, -12.8]]
      : [[-3.4, -4.2], [3.6, -5.8], [-1.4, -8.6], [1.8, -10.2], [-5, -7], [5.2, -3.4]];
    // ambient walkers (v7): the piazza/mercato/stazione/caffè have people crossing; the alley has people walking toward us
    const walkBounds: [number, number] = ov ? ov.wb : stz ? [-3.2, 2.2] : me ? [-2.3, 2.3] : cf ? [-3.5, 3.5] : tr ? [-3, 3] : [-5, 5];
    const walkZ: number[] = ov ? ov.wz : cf ? [-3.4, -4.6] : tr ? [-3.2, -6] : me ? [-3.4, -7] : stz ? [-4, -8] : [-4, -8];
    const ambient = (n: number) => (vi ? walkers(seed, n, 'z', [-9, -3.2], [-1.6, 1.6]) : walkers(seed, n, 'x', walkZ, walkBounds));
    // v14 (S2): a HOME kitchen is not a plaza -- at most one family group of 2-3, no passers-by
    const bg = (n: number) => (cu || pa) ? groups(seed, centers.slice(2, 3), {y: undefined, legs: true}).slice(0, 2) : [...groups(seed, centers.slice(0, Math.max(1, Math.ceil(n / 2.3))), {y: undefined, legs: true}), ...ambient(n > 5 ? 2 : 1)];
    const baristaIn = cf && !b.cast.includes('itBarista'); // v6: no second barista behind the one the beat already staged
    const barista: ActorSpec[] = baristaIn ? [{look: 'itBarista', at: [1.5 + (i % 2) * 0.7, -4.35] as [number, number], res: 0.5, seed: seed + 9, face: 'neutral' as const, lookX: -0.3 * side, blinks: undefined}] : [];
    const fz = -0.9;
    // camera rigs per set (every position verified INSIDE the set; v6 audit rule 21)
    const wideCam = (): CamKey => ov ? ov.wide : cf ? {pos: [1.0 * side, 2.0, 3.7], look: [0, 1.2, -4], fov: 46}
      : tr ? {pos: [0.8 * side, 1.9, 3.6], look: [0, 1.3, -5], fov: 46}
      : me ? {pos: [0.9 * side, 2.0, 6.0], look: [0, 1.5, -7], fov: 38}
      : stz ? {pos: [0.8 * side, 1.9, 6.0], look: [-0.5, 1.5, -10], fov: 36}
      : vi ? {pos: [0.9 * side, 1.9, 6.2], look: [0, 1.7, -7], fov: 36}
      : {pos: [1.2 * side, 2.4, 7.4], look: [0, 1.2, -5], fov: 38};
    const orbCam = (): CamKey => ov ? ov.orb : cf ? {pos: [0, 1.75, 4.0], look: [0, 1.4, -4], fov: 46}
      : tr ? {pos: [0, 1.75, 3.8], look: [0, 1.4, -6], fov: 46}
      : me ? {pos: [0, 1.7, 5.5], look: [0, 1.6, -8], fov: 36}
      : stz ? {pos: [-0.4, 1.7, 5.5], look: [-0.4, 1.6, -10], fov: 36}
      : vi ? {pos: [0, 1.7, 5.2], look: [0, 1.6, -8], fov: 36}
      : {pos: [0, 1.7, 6.5], look: [0, 1.3, -5], fov: 34};
    switch (b.framing) {
      case 'ots': {
        const a: CamKey = {pos: [0.25 * side, 1.45, 3.0], look: [0.2 * side, 1.45, -1], fov: 28, roll: 0.01 * side};
        return {...base, ...whip, cam: {a, b: pushed(a, push), handheld: 0.5, dof: 42, focus: [{t: 0, p: [0.5 * side, 1.45, fz]}]},
          // v7: both principals turn toward each other (3/4), the foreground head is the listener
          actors: [mateActor([-0.55 * side, 1.35], {y: -0.25, lookX: 0.9 * side, scale: 1.05, facing: 0.5 * side, back: true}), subjActor([0.55 * side, -0.9], {y: undefined, facing: -0.5 * side, ...lookBias(A0, -0.35 * side)}), ...barista, ...bg(interior ? 3 : 6)]};
      }
      case 'two': {
        const a: CamKey = {pos: [0.15 * side, 1.25, 3.6], look: [0, 1.3, -2], fov: 30};
        return {...base, ...whip, cam: {a, b: pushed(a, push), handheld: 0.4, dof: 28, focus: [{t: 0, p: [-0.5 * side, 1.3, -0.6]}, {t: Math.max(1, dur * 0.6), p: [0.7 * side, 1.3, -0.9]}]},
          actors: [subjActor([-0.55 * side, -0.6], {y: undefined, legs: true, facing: 0.5 * side, ...lookBias(A0, 0.45 * side)}), mateActor([0.75 * side, -1.05], {y: undefined, legs: true, facing: -0.5 * side, ...lookBias(A1, -0.5 * side)}), ...barista, ...bg(interior ? 3 : 6)]};
      }
      case 'wide': {
        const a = wideCam();
        return {...base, ...whip, cam: {a, b: pushed(a, push * 1.2), handheld: 0.4, dof: 10, focus: [{t: 0, p: [0, 1.1, -4]}]},
          // v14 (blocking B3): the two principals used to be PLACED standing in a wide (statues). They now WALK IN from opposite sides and meet (v13 foot-plant walk),
          // so a wide shot has a story beat of its own. Short beats (< 2.4 s) keep the static stance. Entrances stay inside +-2.9 m: valid for every set.
          actors: (() => {
            const zs = vi ? -0.2 : -1.1, zm = vi ? -2.0 : -2.8, enter = dur >= 2.4, e1 = Math.min(2.0, dur * 0.55);
            return [
              enter ? subjActor([-2.9, zs], {y: undefined, legs: true, facing: 0.7, walk: {to: [-0.95, zs], t0: 0, t1: e1}, ...lookBias(A0, 0.35)}) : subjActor([-0.95, zs], {y: undefined, legs: true, facing: 0.7, ...lookBias(A0, 0.35)}),
              enter ? mateActor([2.9, zm], {y: undefined, legs: true, facing: -0.7, walk: {to: [0.95, zm], t0: 0.35, t1: e1 + 0.35}, ...lookBias(A1, -0.35)}) : mateActor([0.95, zm], {y: undefined, legs: true, facing: -0.7, ...lookBias(A1, -0.35)}),
              ...barista, ...bg(cf ? 4 : te ? 5 : 9),
            ];
          })()};
      }
      case 'orbs': {
        const a = orbCam();
        // groups with their orbs (different heights, different depths) instead of one row
        const oc: Array<[number, number]> = cf ? [[-3.6, -1.2], [3.5, -1.8], [-1.8, -2.4], [1.9, -0.6], [-0.2, -2.9]] : tr || ov ? centers : vi ? [[-1.7, -3.6], [1.7, -6.0], [-1.4, -8.8], [1.6, -11.5]] : me || stz ? centers : [[-4.6, -2.2], [4.2, -3.4], [-2.2, -5.8], [2.4, -7.6], [-4.4, -9.4], [3.9, -11.2], [0, -12.8]];
        const people = groups(seed, oc, {y: undefined, legs: true, res: 0.4}).map((p, k) => ({...p, orb: {timer: (k * 37 + seed) % 600, size: 0.9}}));
        // v7: the hero stands to the SIDE (v6: dead centre, her head hid the nearest timer) and turns toward the crowd
        return {...base, ...whip, cam: {a, b: pushed(a, push), handheld: 0.4, dof: 12, focus: [{t: 0, p: [0, 1.3, -3]}]}, actors: [subjActor([(vi ? 1.45 : 1.7) * side, vi ? -0.9 : -0.8], {y: undefined, facing: -0.45 * side}), ...people, ...ambient(1)]};
      }
      case 'close':
      default: {
        const a: CamKey = {pos: [0.15 * side, 1.52, 2.6], look: [0.05 * side, 1.5, -1], fov: 27, roll: 0.02 * side};
        return {...base, ...whip, cam: {a, b: {...pushed(a, push), roll: 0.006 * side}, handheld: 0.5, dof: 44, focus: [{t: 0, p: [-0.55 * side, 1.5, -0.5]}]},
          actors: [subjActor([-0.55 * side, -0.5], {y: undefined, facing: (b.cast.length > 1 ? 0.4 : 0.28) * side, ...(b.cast.length > 1 ? lookBias(A0, 0.3 * side) : {})}), ...(b.cast.length > 1 ? [mateActor([0.7 * side, -2.1], {y: undefined, facing: -0.45 * side, ...lookBias(A1, -0.3 * side)})] : []), ...barista, ...bg(interior ? 3 : 6)]};
      }
    }
  }

  /* ------------------------------------------------------------------ cafeteria (default set) */
  switch (b.framing) {
    case 'ots': {
      const a: CamKey = {pos: [0.25 * side, 1.45, 3.0], look: [0.2 * side, 1.45, -1], fov: 28, roll: 0.01 * side};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.5, dof: 42, focus: [{t: 0, p: [0.5 * side, 1.45, -0.9]}]},
        actors: [
          mateActor([-0.55 * side, 1.35], {y: -0.3, lookX: 0.9 * side, scale: 1.05, back: true}), // out-of-focus foreground head
          subjActor([0.55 * side, -0.9], {y: -0.2}),
          ...crowd(seed, 10, [-4, -2.9, 2.9, 4], [-4, -9], {y: -0.42}),
        ],
      };
    }
    case 'two': {
      const a: CamKey = {pos: [0.15 * side, 1.25, 3.6], look: [0, 1.3, -2], fov: 30};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.4, dof: 28, focus: [{t: 0, p: [-0.5 * side, 1.3, -0.6]}, {t: Math.max(1, dur * 0.6), p: [0.7 * side, 1.3, -0.9]}]},
        actors: [
          subjActor([-0.5 * side, -0.6], {y: -0.35}),
          mateActor([0.7 * side, -0.9], {y: -0.35}),
          ...crowd(seed, 12, [-5.35, -3.45, 3.45, 5.35, -2.4, 2.4], [-3, -10.5], {y: -0.4}),
        ],
      };
    }
    case 'wide': {
      // elevated establishing wide at MODEST height (≈2.4 m) -- not a 7 m crane
      const a: CamKey = {pos: [1.2 * side, 2.4, 7.4], look: [0, 1.0, -4], fov: 38};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push * 1.2), handheld: 0.4, dof: 10, focus: [{t: 0, p: [0, 1.0, -4]}]},
        actors: [
          subjActor([-0.6, -1.5], {y: -0.4, lookX: 0.3}),
          mateActor([0.5, -1.9], {y: -0.4, lookX: -0.3}),
          ...crowd(seed, 22, [-5.9, -2.9, 0, 2.9, 5.9], [-2, -10], {legs: false, y: -0.4, res: 0.36}),
        ],
        overlay: undefined,
      };
    }
    case 'orbs': {
      const a: CamKey = {pos: [0, 1.7, 6.5], look: [0, 1.3, -5], fov: 34};
      const people = crowd(seed, 20, [-5.9, -2.9, 0, 2.9, 5.9], [-1.5, -10], {y: -0.4, res: 0.4}).map((p, k) => ({...p, orb: {timer: (k * 37 + seed) % 600, size: 0.9}, lookX: 0}));
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.4, dof: 12, focus: [{t: 0, p: [0, 1.3, -4]}]},
        actors: [subjActor([0.8 * side, -0.4]), ...people],
      };
    }
    case 'close':
    default: {
      const a: CamKey = {pos: [0.15 * side, 1.52, 2.6], look: [0.05 * side, 1.5, -1], fov: 27, roll: 0.02 * side};
      return {
        ...base, ...whip,
        cam: {a, b: {...pushed(a, push), roll: 0.006 * side}, handheld: 0.5, dof: 44, focus: [{t: 0, p: [-0.55 * side, 1.5, -0.5]}]},
        actors: [
          subjActor([-0.55 * side, -0.5], {y: undefined}),
          ...(b.cast.length > 1 ? [mateActor([0.7 * side, -2.1], {y: undefined})] : []),
          ...crowd(seed, 10, [-4, -2.9, 2.9, 4], [-4, -9], {y: -0.42}),
        ],
      };
    }
  }
}

export {flipKey};
