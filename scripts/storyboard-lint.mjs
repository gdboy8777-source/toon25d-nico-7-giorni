// Rule check for a storyboard. Thresholds come from the CHANNEL json (channels/<id>.json), names from the kit sources.  Exit 1 on failure.
//   node scripts/storyboard-lint.mjs episodes/bn-demo.json [--channel=id]
import fs from 'node:fs';
const file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error('usage: storyboard-lint.mjs episodes/<name>.json [--channel=id]'); process.exit(2); }
const sb = JSON.parse(fs.readFileSync(file, 'utf8'));
const chId = (process.argv.find((a) => a.startsWith('--channel=')) || `--channel=${sb.channel || 'night-toon'}`).split('=')[1];
const ch = JSON.parse(fs.readFileSync(`channels/${chId}.json`, 'utf8')), G = ch.grammar;
const b = sb.beats || [];
if (!b.length) { console.log('FAIL  storyboard has no beats'); process.exit(1); }

// names come from the source of truth (no copy that can drift)
const src = (f) => fs.readFileSync(f, 'utf8');
const looks = [...src('src/style/characterCanvas.ts').matchAll(/^  (\w+): \{hair:/gm)].map((m) => m[1]);
const faces = (src('src/style/characterCanvas.ts').match(/export type Face = ([^;]+);/)?.[1] || '').match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) || [];
const envs = [...(src('src/style/envs/index.tsx').match(/export const ENVS = \{([\s\S]*?)\n\} (?:as|satisfies)/)?.[1] || '').matchAll(/^  (\w+):/gm)].map((m) => m[1]);
// v13: emotions come from the source of truth too. `emo: "curious"` (a Face, not an Emotion) used to pass lint and then crash the renderer with "reading 'lid'" of undefined.
const emos = (src('src/perform/acting.ts').match(/export type Emotion = ([^;]+);/)?.[1] || '').match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) || [];
const framings = ['close', 'ots', 'two', 'wide', 'orbs', 'insert'];

const errs = [], warn = [];
const d = b.map((x) => x.end - x.start), med = [...d].sort((x, y) => x - y)[d.length >> 1];
const total = b[b.length - 1].end - b[0].start;
const cnt = (k) => b.filter((x) => x.framing === k).length / b.length;
b.forEach((x, i) => {
  const at = `beat ${i}`;
  if (!(x.end > x.start)) errs.push(`${at}: end must be > start`);
  if (i && Math.abs(x.start - b[i - 1].end) > 0.02) errs.push(`${at} not contiguous with beat ${i - 1}`);
  if (envs.length && !envs.includes(x.env)) errs.push(`${at}: unknown env "${x.env}" (have ${envs.join(', ')})`);
  for (const k of ['emo', 'emo2']) if (x[k] && emos.length && !emos.includes(x[k])) errs.push(`${at}: unknown ${k} "${x[k]}" (an Emotion is required, not a Face name; have ${emos.join(', ')})`);
  if (!framings.includes(x.framing)) errs.push(`${at}: unknown framing "${x.framing}"`);
  if (x.framing !== 'insert' && !(x.cast && x.cast.length)) errs.push(`${at}: empty cast`);
  for (const c of x.cast || []) if (looks.length && !looks.includes(c)) errs.push(`${at}: unknown cast "${c}" (have ${looks.join(', ')})`);
  if (x.face && faces.length && !faces.includes(x.face)) errs.push(`${at}: unknown face "${x.face}" (have ${faces.join(', ')})`);
  if (x.framing === 'insert' && !(x.insert && x.insert.lines && x.insert.lines.length)) errs.push(`${at}: insert needs insert.lines`);
  if (x.speaker !== undefined && !(x.cast || [])[x.speaker]) errs.push(`${at}: speaker ${x.speaker} not in cast`);
  if (x.orb === 'cont' && i === 0) errs.push(`${at}: orb 'cont' on first beat`);
});
if (med < G.medianShot[0] || med > G.medianShot[1]) errs.push(`median shot ${med.toFixed(2)} s — wanted ${G.medianShot.join('–')} (reference 2.3–2.8 s)`);
if (d.filter((x) => x < 0.9).length / d.length > G.shortShotShare) warn.push(`more than ${G.shortShotShare * 100} % of shots shorter than 0.9 s`);
// v9: the engine auto-splits any beat longer than maxShot into several angles (src/episode/split.ts) -> warn, don't fail
if (Math.max(...d) > G.maxShot) warn.push(`${d.filter((x) => x > G.maxShot).length} beat(s) longer than ${G.maxShot} s (longest ${Math.max(...d).toFixed(1)} s) — Episode will auto-split them into several camera angles`);
// v9 audio law: SFX / ambience must stay <= 10 % of the narration gain
if (ch.audio && (ch.audio.sfx > 0.1 * ch.audio.narration || ch.audio.ambience > 0.1 * ch.audio.narration)) errs.push(`channel audio: sfx ${ch.audio.sfx} / ambience ${ch.audio.ambience} exceed 10 % of narration ${ch.audio.narration}`);
if (cnt('wide') > G.wideMax) errs.push(`wide shots ${(cnt('wide') * 100) | 0} % — wides are punctuation (< ${G.wideMax * 100} %)`);
if (cnt('close') + cnt('ots') + cnt('two') < G.closeOtsTwoMin) errs.push(`close + ots + two must be ≥ ${G.closeOtsTwoMin * 100} % of shots`);
let last = b[0].start, maxGap = 0;
for (const x of b) if (x.framing === 'insert') { maxGap = Math.max(maxGap, x.start - last); last = x.start; }
maxGap = Math.max(maxGap, b[b.length - 1].end - last);
const nIns = b.filter((x) => x.framing === 'insert').length;
if (total > 60 && maxGap > G.insertEverySec) errs.push(`no insert (object shot) for ${maxGap.toFixed(0)} s — channel.grammar.insertEverySec = ${G.insertEverySec}`); // v19: was a warning (and the value 40 was unused)
if (total > 60 && nIns < Math.floor(total / 35)) errs.push(`only ${nIns} insert beats — need ≥ ${Math.floor(total / 35)} (≈ one per 30 s)`);
// ---- v19 P0-3: camera variants + motion (only enforced when the storyboard carries them) ----
const label = (x) => (x.framing === 'close' ? x.cv || 'std' : x.framing);
const hist = {}; b.forEach((x) => { hist[label(x)] = (hist[label(x)] || 0) + 1; });
console.log('camera variants:', Object.entries(hist).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${v} (${((v / b.length) * 100).toFixed(0)} %)`).join(' · '));
if (b.some((x) => x.motion)) {
  for (const [k, v] of Object.entries(hist)) if (k !== 'close' && v / b.length > 0.25) errs.push(`variant "${k}" is ${((v / b.length) * 100).toFixed(0)} % of the shots (max 25 %)`);
  for (let i = 1; i < b.length; i++) if (b[i].framing === 'close' && b[i - 1].framing === 'close' && b[i].cv && b[i].cv === b[i - 1].cv) errs.push(`beats ${i - 1}/${i}: identical camera variant "${b[i].cv}" back to back`);
  const mh = {}; b.forEach((x) => { mh[x.motion] = (mh[x.motion] || 0) + 1; });
  console.log('motion:', Object.entries(mh).map(([k, v]) => `${k} ${v} (${((v / b.length) * 100).toFixed(0)} %)`).join(' · '));
  if ((mh.hold || 0) / b.length < 0.35) errs.push(`hold shots ${(((mh.hold || 0) / b.length) * 100) | 0} % — need ≥ 35 %`);
  const whips = b.filter((x) => x.transition === 'whip').length; if (whips / b.length > 0.1) errs.push(`whip transitions ${((whips / b.length) * 100) | 0} % — max 10 %`);
}
for (let i = 1; i < b.length; i++) if (b[i].framing === b[i - 1].framing && b[i].env === b[i - 1].env && (b[i].cast || [])[0] === (b[i - 1].cast || [])[0] && b[i].framing !== 'insert') warn.push(`beats ${i - 1}/${i}: identical framing+env+subject (jump cut)`);
// Bangla counts words by whitespace too; wpm is language dependent so it is only a warning
const words = b.reduce((n, x) => n + (x.text || '').split(/\s+/).filter(Boolean).length, 0);
if (words && (words / total) * 60 > G.wpmMax) warn.push(`${((words / total) * 60) | 0} wpm — channel max ${G.wpmMax}`);
// continuity of running timers
for (let i = 1; i < b.length; i++) {
  const p = b[i - 1], x = b[i];
  if (typeof p.orb === 'number' && typeof x.orb === 'number' && p.cast?.[0] === x.cast?.[0] && x.orb !== p.orb + (p.end - p.start) && Math.abs(x.orb - (p.orb + p.end - p.start)) > 1.5) warn.push(`beats ${i - 1}/${i}: same subject, timer jumps ${p.orb}→${x.orb} (use orb:"cont")`);
}
console.log(`[${chId}] ${b.length} beats, ${total.toFixed(1)} s, median ${med.toFixed(2)} s, close/ots/two ${((cnt('close') + cnt('ots') + cnt('two')) * 100) | 0} %, wide ${(cnt('wide') * 100) | 0} %, insert ${(cnt('insert') * 100) | 0} %`);
warn.forEach((w) => console.log('WARN ', w)); errs.forEach((e) => console.log('FAIL ', e));
process.exit(errs.length ? 1 : 0);
