// v19 authoring step (deterministic, idempotent):  node scripts/assign-camera.mjs episodes/nico-7-giorni.json
//  1. converts ~one beat per 29 s into a 3-D `insert` (object shot) — narration beats only, never a dialogue beat
//  2. assigns `motion` (hold >= 38 % / push / pull / drift) and, for close shots, a camera variant `cv` (9 variants, no equal neighbours, none > 18 %)
import fs from 'node:fs';
const file = process.argv[2] || 'episodes/nico-7-giorni.json';
const sb = JSON.parse(fs.readFileSync(file, 'utf8')); const B = sb.beats;
let s = 12345; const R = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
for (const b of B) { delete b.cv; delete b.motion; if (b.framing === 'insert' && b.insert?.auto) { /* reset previous auto inserts */ } }
const total = B[B.length - 1].end;

/* ---- 1b. the one stadium-scale 'whole school' metaphor shot (300+ instanced billboards, env 'stadio') ---- */
const st = B.find((b) => /tutti quelli del liceo/i.test(b.text || ''));
if (st) { st.env = 'stadio'; st.framing = 'wide'; st.stadium = 420; st.pose = 'stand'; delete st.at; delete st.walk; delete st.hold; st.tod = 'night'; }

/* ---- 1. inserts ---- */
const KINDS = ['phone', 'writing', 'watch', 'notebook', 'board', 'window', 'case', 'phone', 'writing', 'watch', 'board', 'notebook'];
const POSES = ['hold', 'point', 'hold', 'relax', 'open'];
const used = new Set(); let k = 0;
const frag = (t) => { const w = (t || '').replace(/[.?!]+$/, '').split(/\s+/); const out = []; for (let i = 0; i < w.length && out.length < 5; i += 4) out.push(w.slice(i, i + 4).join(' ')); return out.length ? out : ['...']; };
const existing = B.filter((b) => b.framing === 'insert').length; // idempotent: never add inserts twice
for (let t = 16; t < total - 8 && !existing; t += 29) {
  let best = -1, bd = 1e9;
  B.forEach((b, i) => {
    if (i < 2 || i > B.length - 3 || b.framing === 'insert' || b.env === 'stadio' || b.speaker !== undefined || b.walk || b.mirror || b.orb !== undefined || b.stamp || b.title) return;
    if (used.has(i - 1) || used.has(i + 1) || used.has(i)) return;
    const d = Math.abs((b.start + b.end) / 2 - t) + (b.end - b.start < 1.2 ? 4 : 0); if (d < bd) { bd = d; best = i; }
  });
  if (best < 0) continue;
  const b = B[best], kind = KINDS[k % KINDS.length]; used.add(best);
  const lines = kind === 'board' ? ['ATTENZIONE', 'seguaci / giorno'] : kind === 'phone' ? frag(b.text).concat(['ok', ]).slice(0, 4) : frag(b.text);
  b.framing = 'insert'; b.cast = b.cast || []; b.insert = {kind, lines, pose: POSES[k % POSES.length]};
  delete b.screen; delete b.phone; delete b.hold; delete b.tag; k++;
}

/* ---- 2. motion + camera variants ---- */
const MOT = ['hold', 'hold', 'hold', 'push', 'push', 'drift', 'pull', 'hold'];   // hold ~ 50 % of the draws
const WCLOSE = {std: 13, low: 12, high: 11, ots: 12, profile: 10, xcu: 11, locked: 13, pullout: 8, dutch: 9};
const cnt = Object.fromEntries(Object.keys(WCLOSE).map((x) => [x, 0])); let nClose = 0, prev = '';
const nTotal = B.length, cap = Math.floor(nTotal * 0.15);
B.forEach((b, i) => {
  if (b.framing === 'insert') { b.motion = R() < 0.5 ? 'hold' : 'push'; prev = 'insert'; return; }
  let m = b.walk ? 'push' : MOT[Math.floor(R() * MOT.length)];
  if (b.framing === 'close' && !b.mirror) {
    const ui = !!(b.screen || b.phone);
    const allowed = Object.keys(WCLOSE).filter((v) => v !== prev && cnt[v] < cap && !(ui && ['ots', 'profile', 'xcu'].includes(v)) && !(b.walk && v !== 'std'));
    let pool = allowed.length ? allowed : Object.keys(WCLOSE).filter((v) => v !== prev);
    const tot = pool.reduce((a, v) => a + WCLOSE[v], 0); let r = R() * tot, pick = pool[0];
    for (const v of pool) { r -= WCLOSE[v]; if (r <= 0) { pick = v; break; } }
    b.cv = pick; cnt[pick]++; nClose++; prev = pick;
    if (pick === 'locked') m = 'hold'; if (pick === 'pullout') m = 'pull'; if (pick === 'xcu' && m === 'pull') m = 'hold';
  } else prev = b.framing;
  b.motion = m;
});
fs.writeFileSync(file, JSON.stringify(sb, null, 1) + '\n');
const hold = B.filter((b) => b.motion === 'hold').length;
console.log(`inserts ${B.filter((b) => b.framing === 'insert').length}  hold ${(hold / B.length * 100).toFixed(0)} %  close variants`, cnt);
