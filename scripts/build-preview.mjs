#!/usr/bin/env node
/**
 * v20: build the 1-minute preview montage from `episodes/nico-7-giorni.json`.
 *
 *   node scripts/build-preview.mjs                 # write episodes/nico-preview.json (no audio)
 *   node scripts/build-preview.mjs --write-audio   # + slice narration -> public/audio/preview.wav (needs ffmpeg)
 *   node scripts/build-preview.mjs --write-audio --narration private/Narration.wav
 *
 * The 22 beats below are hand-picked as an animator's reel: the whole story arc (invisible -> transformed -> the fall),
 * every set (aula · corridoio · camera · bagno · festa · stadio · piazza), every visual language (wide crowds, close
 * variants, two-shots, OTS, the 3-D inserts, the mirror, the phone-screen UI, the 420-head stadium shot).
 * Each beat is kept WHOLE (the narration phrase is never cut mid-word) and the timeline is rewritten contiguously
 * from 0 so the sliced narration lines up exactly.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const writeAudio = args.includes('--write-audio');
const narration = args.find((a) => a.startsWith('--narration='))?.split('=')[1] ?? 'private/Narration.wav';

/** hand-picked reel (beat indexes into nico-7-giorni.json). Total ≈ 60.4 s. */
const PICKS = [0, 11, 12, 20, 22, 37, 42, 44, 54, 62, 65, 96, 97, 99, 103, 124, 131, 137, 147, 182, 220, 261];

const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes/nico-7-giorni.json'), 'utf8'));
const fps = src.fps ?? 30;
let t = 0;
const beats = PICKS.map((i) => {
  const b = src.beats[i];
  if (!b) throw new Error(`beat ${i} does not exist`);
  const dur = b.end - b.start;
  const out = {...b, start: Math.round(t * 100) / 100, end: Math.round((t + dur) * 100) / 100, seed: (b.seed ?? i * 7 + 100) % 100000};
  t += dur;
  return out;
});

const sb = {
  title: `${src.title} — 1 min preview`,
  channel: src.channel ?? 'italiano',
  fps,
  audio: 'audio/preview.wav',
  captions: false,
  beats,
};
const outJson = path.join(ROOT, 'episodes/nico-preview.json');
fs.writeFileSync(outJson, JSON.stringify(sb, null, 1));
console.log(`episodes/nico-preview.json: ${beats.length} beats, ${t.toFixed(1)} s (${Math.round(t * fps)} frames @ ${fps} fps)`);

if (!writeAudio) process.exit(0);

const inWav = path.resolve(ROOT, narration);
if (!fs.existsSync(inWav)) { console.error(`narration not found: ${inWav}`); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'public/audio'), {recursive: true});
const outWav = path.join(ROOT, 'public/audio/preview.wav');
// sample-exact slice + concat in ONE ffmpeg pass (atrim on the decoded source, then concat)
const orig = PICKS.map((i) => src.beats[i]);
const fc = orig.map((b, k) => `[0:a]atrim=start=${b.start}:end=${b.end},asetpts=PTS-STARTPTS[a${k}]`).join(';')
  + ';' + orig.map((_, k) => `[a${k}]`).join('') + `concat=n=${orig.length}:v=0:a=1[out]`;
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', inWav, '-filter_complex', fc, '-map', '[out]', '-ar', '44100', outWav], {stdio: 'inherit'});
console.log(`public/audio/preview.wav written (${t.toFixed(1)} s)`);
