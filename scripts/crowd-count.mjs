// v19 P0-2 acceptance helper: count the heads that project INSIDE the frame for every wide/two/ots beat.
//   node scripts/crowd-count.mjs [episodes/nico-7-giorni.json]
import {build} from 'esbuild';
import fs from 'node:fs';
const sbFile = process.argv[2] || 'episodes/nico-7-giorni.json';
await build({entryPoints: ['src/episode/recipes.ts'], bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/recipes.bundle.mjs', logLevel: 'error', jsx: 'transform', loader: {'.ttf': 'empty', '.woff2': 'empty'},
  banner: {js: "import {createRequire} from 'module'; const require = createRequire(import.meta.url); globalThis.document = globalThis.document || {createElement: () => ({getContext: () => ({}), style: {}})};"}});
const {compileEpisode} = await import('/tmp/recipes.bundle.mjs');
const {splitBeats} = await import('/tmp/recipes.bundle.mjs').catch(() => ({}));
const sb = JSON.parse(fs.readFileSync(sbFile, 'utf8'));
const shots = compileEpisode(sb.beats, undefined);
const by = {};
shots.forEach((s, i) => {
  const b = sb.beats[i]; if (!['wide', 'two', 'ots'].includes(b.framing) || !s.actors) return;
  const cam = s.cam.a, fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], n = Math.hypot(fx, fz) || 1, tanH = Math.tan(((cam.fov || 35) * Math.PI) / 360) * (16 / 9);
  const vis = s.actors.filter((a) => { const dx = a.at[0] - cam.pos[0], dz = a.at[1] - cam.pos[2], d = (dx * fx + dz * fz) / n, l = Math.abs((-dx * fz + dz * fx) / n); return d > 0.8 && l < tanH * d; }).length;
  (by[`${b.env}/${b.framing}`] ||= []).push(vis);
});
for (const [k, v] of Object.entries(by)) console.log(k.padEnd(28), `n=${String(v.length).padStart(3)}  min ${Math.min(...v)}  median ${v.sort((a, b) => a - b)[v.length >> 1]}  max ${Math.max(...v)}`);
