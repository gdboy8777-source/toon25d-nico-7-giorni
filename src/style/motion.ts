/**
 * v8 whole-body emotion motion. Until v7 an emotion only changed the FACE; the body stood still. An animator's first note:
 * "surprise without a jump, fear without a shiver, a sob without shoulders = a mask". All functions are pure of (emotion, time).
 * Returned units are metres (dy, dx at scale 1), radians (rz) and scale factors (sx, sy) about the FEET.
 */
import type {Face} from './characterCanvas';
import {clamp} from './util';

export interface EmoMotion {dx: number; dy: number; rz: number; sx: number; sy: number}
const ID: EmoMotion = {dx: 0, dy: 0, rz: 0, sx: 1, sy: 1};

/** hop with anticipation (crouch), flight (stretch), landing (squash), settle. u = seconds since the expression started */
function hop(u: number, h: number): EmoMotion {
  if (u < 0 || u > 0.9) return ID;
  if (u < 0.1) { const k = u / 0.1; return {dx: 0, dy: -0.01 * k, rz: 0, sx: 1 + 0.05 * k, sy: 1 - 0.07 * k}; }          // anticipation: crouch
  if (u < 0.45) { const k = (u - 0.1) / 0.35; const y = Math.sin(Math.PI * k) * h; return {dx: 0, dy: y, rz: 0, sx: 1 - 0.04 * Math.sin(Math.PI * k), sy: 1 + 0.06 * Math.sin(Math.PI * k)}; } // flight: stretch
  const k = (u - 0.45) / 0.45;                                                                                        // landing: damped squash
  const d = Math.exp(-k * 4) * Math.cos(k * 11);
  return {dx: 0, dy: 0, rz: 0, sx: 1 + 0.06 * d, sy: 1 - 0.08 * d};
}

export function emoMotion(face: Face, since: number, t: number, seed: number): EmoMotion {
  const u = Math.max(0, since);
  const ph = seed * 1.7;
  switch (face) {
    case 'surprise': case 'gasp': return hop(u, 0.07);
    case 'awe': { const h = hop(u, 0.035); return {...h, dy: h.dy + Math.sin(t * 2.2 + ph) * 0.004}; }
    case 'excited': { const b = Math.abs(Math.sin(t * 7 + ph)) * 0.03 * clamp(u / 0.2); return {dx: 0, dy: b, rz: Math.sin(t * 7 + ph) * 0.01, sx: 1 - b * 0.4, sy: 1 + b * 0.5}; }
    case 'terrified': { const sh = Math.sin(t * 58 + ph) * 0.014; const h = hop(u, 0.09); return {dx: sh * 0.5 + h.dx, dy: h.dy, rz: sh * 0.5, sx: h.sx, sy: h.sy}; }
    case 'nervous': case 'worried': return {dx: Math.sin(t * 34 + ph) * 0.004, dy: 0, rz: Math.sin(t * 2.1 + ph) * 0.006, sx: 1, sy: 1};
    case 'laugh': case 'joycry': { const j = Math.abs(Math.sin(t * 13 + ph)); return {dx: 0, dy: j * 0.014, rz: Math.sin(t * 6.5 + ph) * 0.016, sx: 1 + j * 0.01, sy: 1 - j * 0.016}; }
    case 'cry': { const sob = Math.pow(Math.max(0, Math.sin(t * 5.2 + ph)), 3); return {dx: 0, dy: -sob * 0.014, rz: 0, sx: 1 + sob * 0.015, sy: 1 - sob * 0.02}; }
    case 'angry': case 'shout': { const tr = Math.sin(t * 46 + ph) * 0.006; const p = clamp(u / 0.15); return {dx: tr, dy: 0, rz: -0.012 * p, sx: 1 + 0.02 * p, sy: 1 + 0.01 * p}; }
    case 'determined': return {dx: 0, dy: 0, rz: 0, sx: 1 + 0.012 * clamp(u / 0.3), sy: 1 + 0.018 * clamp(u / 0.3)};
    case 'proud': return {dx: 0, dy: 0.006 * clamp(u / 0.4), rz: 0, sx: 1, sy: 1 + 0.025 * clamp(u / 0.4)};
    case 'love': return {dx: Math.sin(t * 1.6 + ph) * 0.012, dy: Math.abs(Math.sin(t * 3.2 + ph)) * 0.008, rz: Math.sin(t * 1.6 + ph) * 0.02, sx: 1, sy: 1};
    case 'dizzy': return {dx: Math.sin(t * 4 + ph) * 0.02, dy: 0, rz: Math.sin(t * 4 + ph) * 0.05, sx: 1, sy: 1};
    case 'tired': case 'sleep': case 'bored': { const k = clamp(u / 0.6); return {dx: 0, dy: -0.006 * k, rz: Math.sin(t * 0.8 + ph) * 0.01, sx: 1 + 0.01 * k, sy: 1 - 0.022 * k}; }
    case 'relieved': { const k = Math.sin(Math.PI * clamp(u / 1.0)); return {dx: 0, dy: -0.01 * k, rz: 0, sx: 1 + 0.012 * k, sy: 1 - 0.03 * k}; } // big exhale
    case 'embarrassed': case 'shy': return {dx: Math.sin(t * 2.4 + ph) * 0.006, dy: 0, rz: 0.018 * clamp(u / 0.4), sx: 1, sy: 1};
    case 'confused': return {dx: 0, dy: 0, rz: Math.sin(Math.PI * clamp(u / 0.6)) * 0.03, sx: 1, sy: 1};
    case 'smug': case 'scheming': return {dx: 0, dy: 0, rz: Math.sin(t * 1.4 + ph) * 0.006, sx: 1, sy: 1 + 0.012 * clamp(u / 0.5)};
    case 'smile': case 'wink': { const k = Math.sin(Math.PI * clamp(u / 0.35)); return {dx: 0, dy: k * 0.01, rz: 0, sx: 1, sy: 1 + k * 0.012}; }
    // v9
    case 'cheeky': { const k = Math.abs(Math.sin(t * 5 + ph)) * clamp(u / 0.2); return {dx: 0, dy: k * 0.012, rz: Math.sin(t * 5 + ph) * 0.02, sx: 1, sy: 1 + k * 0.01}; }
    case 'kiss': { const k = Math.sin(Math.PI * clamp(u / 0.5)); return {dx: 0, dy: 0, rz: -0.03 * k, sx: 1 - 0.015 * k, sy: 1 + 0.03 * k}; }
    case 'awkward': return {dx: Math.sin(t * 2.6 + ph) * 0.007, dy: 0, rz: Math.sin(t * 1.3 + ph) * 0.014, sx: 1, sy: 1 - 0.008 * clamp(u / 0.4)};
    case 'stunned': { const f = hop(u, 0.03); const sag = clamp((u - 0.5) / 1.2); return {...f, dy: f.dy - 0.01 * sag, sy: f.sy - 0.02 * sag}; }
    case 'rage': { const tr = Math.sin(t * 62 + ph) * 0.009; const p = clamp(u / 0.12); const pulse = 1 + Math.abs(Math.sin(t * 9)) * 0.012; return {dx: tr, dy: 0, rz: -0.014 * p + tr * 0.4, sx: (1 + 0.03 * p) * pulse, sy: (1 + 0.02 * p) * pulse}; }
    case 'sob': { const sob = Math.pow(Math.max(0, Math.sin(t * 6.4 + ph)), 2); return {dx: Math.sin(t * 3 + ph) * 0.004, dy: -sob * 0.02, rz: Math.sin(t * 3.2 + ph) * 0.012, sx: 1 + sob * 0.02, sy: 1 - sob * 0.028}; }
    case 'puppy': return {dx: Math.sin(t * 2 + ph) * 0.01, dy: 0, rz: Math.sin(t * 2 + ph) * 0.03 - 0.02 * clamp(u / 0.4), sx: 1, sy: 1 - 0.012 * clamp(u / 0.5)};
    case 'evil': return {dx: 0, dy: 0, rz: Math.sin(t * 1.1 + ph) * 0.008, sx: 1 + Math.abs(Math.sin(t * 14)) * 0.006 * clamp(u / 0.3), sy: 1 + 0.02 * clamp(u / 0.4)};
    case 'suspicious': { const k = clamp(u / 0.5); return {dx: 0.014 * k, dy: 0, rz: 0.03 * k, sx: 1, sy: 1}; }
    case 'giggle': { const j = Math.abs(Math.sin(t * 16 + ph)); return {dx: Math.sin(t * 8 + ph) * 0.004, dy: j * 0.016, rz: Math.sin(t * 8 + ph) * 0.02, sx: 1 + j * 0.008, sy: 1 - j * 0.012}; }
    case 'dreamy': return {dx: Math.sin(t * 0.9 + ph) * 0.018, dy: Math.sin(t * 1.8 + ph) * 0.008, rz: Math.sin(t * 0.9 + ph) * 0.03, sx: 1, sy: 1};
    case 'yum': { const w = Math.sin(t * 5 + ph); return {dx: w * 0.008, dy: Math.abs(w) * 0.008, rz: w * 0.03, sx: 1, sy: 1}; }
    case 'whistle': return {dx: Math.sin(t * 2.2 + ph) * 0.01, dy: 0, rz: Math.sin(t * 2.2 + ph) * 0.016, sx: 1, sy: 1};
    // v12
    case 'eyeroll': return {dx: 0, dy: 0, rz: Math.sin(Math.PI * clamp(u / 0.9)) * -0.035, sx: 1, sy: 1 - 0.008 * clamp(u / 0.5)};
    case 'panic': { const sh = Math.sin(t * 64 + ph) * 0.012; const h = hop(u, 0.08); return {dx: sh + h.dx, dy: h.dy + Math.abs(Math.sin(t * 9 + ph)) * 0.01, rz: sh * 0.6, sx: h.sx, sy: h.sy}; }
    case 'starstruck': { const h = hop(u, 0.045); const b = Math.abs(Math.sin(t * 4 + ph)) * 0.012; return {dx: 0, dy: h.dy + b, rz: Math.sin(t * 2 + ph) * 0.012, sx: h.sx, sy: h.sy + b}; }
    case 'cringe': { const k = clamp(u / 0.3); return {dx: Math.sin(t * 22 + ph) * 0.003, dy: -0.005 * k, rz: 0.03 * k, sx: 1 + 0.015 * k, sy: 1 - 0.035 * k}; }
    case 'mischief': { const w = Math.sin(t * 3.4 + ph); return {dx: w * 0.008, dy: Math.abs(w) * 0.005, rz: w * 0.022, sx: 1, sy: 1 + 0.01 * clamp(u / 0.4)}; }
    case 'freezing': { const sh = Math.sin(t * 52 + ph) * 0.011; return {dx: sh, dy: 0, rz: sh * 0.4, sx: 1 + 0.012 * clamp(u / 0.3), sy: 1 - 0.025 * clamp(u / 0.3)}; }
    case 'heroic': { const k = clamp(u / 0.35); return {dx: 0, dy: 0.008 * k, rz: Math.sin(t * 1.2 + ph) * 0.006, sx: 1 + 0.02 * k, sy: 1 + 0.04 * k}; }
    case 'blissful': return {dx: Math.sin(t * 0.8 + ph) * 0.014, dy: Math.sin(t * 1.6 + ph) * 0.006, rz: Math.sin(t * 0.8 + ph) * 0.028, sx: 1, sy: 1};
    // v13
    case 'passionate': { const k = clamp(u / 0.2); return {dx: Math.sin(t * 7 + ph) * 0.004, dy: Math.abs(Math.sin(t * 7 + ph)) * 0.008, rz: Math.sin(t * 3.5 + ph) * 0.022, sx: 1, sy: 1 + 0.02 * k}; }
    case 'offended': { const k = clamp(u / 0.3); return {dx: 0, dy: 0.006 * k, rz: -0.03 * k, sx: 1 + 0.015 * k, sy: 1 + 0.035 * k}; }
    case 'tipsy': return {dx: Math.sin(t * 1.3 + ph) * 0.022, dy: Math.abs(Math.sin(t * 1.3 + ph)) * 0.004, rz: Math.sin(t * 1.3 + ph + 1) * 0.05, sx: 1, sy: 1};
    case 'pensive': { const k = clamp(u / 0.5); return {dx: 0, dy: 0, rz: 0.03 * k + Math.sin(t * 0.9 + ph) * 0.006, sx: 1, sy: 1}; }
    case 'flirty': { const k = clamp(u / 0.35); return {dx: Math.sin(t * 2 + ph) * 0.006, dy: 0, rz: -0.035 * k, sx: 1, sy: 1}; }
    case 'nostalgic': return {dx: Math.sin(t * 0.6 + ph) * 0.01, dy: 0, rz: Math.sin(t * 0.6 + ph) * 0.018, sx: 1, sy: 1};
    // v14
    case 'chefkiss': { const k = Math.sin(Math.PI * clamp(u / 0.6)); return {dx: 0, dy: k * 0.012, rz: -0.045 * k, sx: 1 - 0.01 * k, sy: 1 + 0.03 * k}; }
    case 'scandalized': { const h = hop(u, 0.06); const rc = clamp(u / 0.2); return {dx: -0.02 * rc + Math.sin(t * 40 + ph) * 0.003, dy: h.dy, rz: 0.05 * rc, sx: h.sx, sy: h.sy}; } // recoils BACK, then trembles
    case 'triumphant': { const h = hop(u, 0.11); return {dx: 0, dy: h.dy + Math.abs(Math.sin(t * 3 + ph)) * 0.004, rz: Math.sin(t * 1.5 + ph) * 0.01, sx: h.sx, sy: h.sy + 0.02 * clamp(u / 0.4)}; }
    case 'skeptical': { const k = clamp(u / 0.4); return {dx: 0, dy: 0, rz: -0.045 * k, sx: 1, sy: 1 - 0.006 * k}; }
    case 'sheepish': { const k = clamp(u / 0.4); return {dx: Math.sin(t * 2.2 + ph) * 0.008, dy: -0.006 * k, rz: 0.04 * k, sx: 1 + 0.01 * k, sy: 1 - 0.03 * k}; } // shrinks into the shoulders
    case 'wistful': return {dx: Math.sin(t * 0.5 + ph) * 0.008, dy: Math.sin(t * 1.0 + ph) * 0.004 - 0.004, rz: Math.sin(t * 0.5 + ph) * 0.02 + 0.015, sx: 1, sy: 1 - 0.01};
    case 'grumpy': { const k = clamp(u / 0.3); return {dx: Math.sin(t * 9 + ph) * 0.003 * k, dy: -0.004 * k, rz: Math.sin(t * 4.5 + ph) * 0.012, sx: 1 + 0.02 * k, sy: 1 - 0.02 * k}; }
    case 'ecstatic': { const j = Math.abs(Math.sin(t * 9 + ph)); const h = hop(u, 0.1); return {dx: Math.sin(t * 4.5 + ph) * 0.01, dy: h.dy + j * 0.022, rz: Math.sin(t * 4.5 + ph) * 0.03, sx: h.sx - j * 0.01, sy: h.sy + j * 0.02}; }
    // v15
    case 'operatic': { const sw = Math.pow(Math.max(0, Math.sin(t * 1.3 + ph)), 2); const k = clamp(u / 0.5); return {dx: 0, dy: 0.012 * sw * k, rz: Math.sin(t * 1.1 + ph) * 0.022, sx: 1 + 0.02 * sw, sy: 1 + (0.03 + 0.03 * sw) * k}; } // chest fills, rises on the held note
    case 'stagefright': { const k = clamp(u / 0.3); const sh = Math.sin(t * 47 + ph) * 0.006 * k; return {dx: sh, dy: -0.006 * k, rz: sh * 0.8 + 0.02 * k, sx: 1 + 0.012 * k, sy: 1 - 0.03 * k}; } // locks up, knees tremble
    case 'moved': { const k = clamp(u / 0.6); return {dx: 0, dy: Math.sin(t * 1.5 + ph) * 0.004, rz: 0.028 * k + Math.sin(t * 0.8 + ph) * 0.006, sx: 1, sy: 1 - 0.012 * k + Math.pow(Math.max(0, Math.sin(t * 2.6 + ph)), 6) * 0.01}; } // slow breath, a catch in the chest
    case 'swoon': { const k = clamp(u / 1.1); const e = k * k * (3 - 2 * k); return {dx: -0.03 * e, dy: -0.03 * e, rz: -0.11 * e + Math.sin(t * 2 + ph) * 0.01 * e, sx: 1, sy: 1 - 0.035 * e}; } // sways, leans back, sinks
    case 'haughty': { const k = clamp(u / 0.4); return {dx: 0, dy: 0.01 * k, rz: 0.038 * k, sx: 1, sy: 1 + 0.03 * k}; } // chin up, spine long
    default: return ID;
  }
}
