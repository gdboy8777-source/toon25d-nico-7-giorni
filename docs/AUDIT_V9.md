# AUDIT v9 — "no white border · 5-second shots · 16 camera moves · whisper-quiet SFX · 51 faces · inked world"

Inputs read (rule 12): Drive 1 = the user's own Bangla engine (zip, source only → *discipline*, not pixels); Drive 2 = reference film
"What If You Could See How Long Someone Has Crush on You" (13:44, 1080p30, VP9). Frames re-checked: thick dark ink outline, pale faces,
**world geometry is also inked** (desk, wall/floor edges), soft DOF, no hard sticker border on characters.

## What the previous agent (v8) got wrong — found by rendering stills, not by reading code
| # | Finding | Evidence | Fix (v9) |
|---|---|---|---|
| H1 | **White "paper-sticker" border around every character** — v8 F3 *added* it on purpose (12 offset copies of the silhouette filled `rgb(236,233,247)`) | `docs/preview/v8_*.jpg`, baseline still f0060 | `characterCanvas.ts`: halo block deleted. Characters carry the dark ink line only. |
| H2 | **DOF re-created the white glow on out-of-focus characters**: bokeh weight `1 + l²·2.5` made a pale face out-weigh its own thin dark outline | blurred chef in `v9_faces_b.jpg` (before) vs `v9_nohalo_wide.jpg` | `Post.tsx`: weight only HDR highlights (`smoothstep(1,2.6,l)`: lamps/orbs) |
| S1 | Shots up to 9 s (`maxShot: 9`), lint only *failed*, nothing split them | `channels/*.json` | `maxShot: 5`; `src/episode/split.ts` auto-cuts every long phrase into ≤4.8 s shots with a **different angle** (close → OTS → reverse close on the listener → two-shot) on word boundaries; speaker flag, emotions, orb timers follow |
| S2 | Split bug found while testing: after a shot/reverse-shot the partner kept the *wrong* emotion (`emo2` is the partner's) | rage beat: both people crying | emo/emo2 swap with the cast swap |
| C1 | Camera = 5 moves (push/pull/truck/rise/dutch), cubic in-out ease (looks like a motorised slider), handheld = one noise octave | `recipes.moveVariant`, `camera.ts` | **16 moves** (`CAM_KINDS`): push, handheld push, pull-out reveal, truck L/R, pedestal rise, crane down, dutch drift, arc L/R (true orbit), dolly-zoom, crash zoom, low-angle hero push, high-angle push, tilt-up reveal, run-and-gun. Never the same kind twice (`camKind`). New eases `op` (operator) & `snap`. Handheld = drift + wobble + grip jitter + breathing; `bob` = walking-operator footfall |
| E1 | 38 faces; no cheeky / kiss / anime-stunned / rage / waterfall-sob / puppy-eyes / evil / suspicious / giggle / dreamy / yum / whistle / awkward | `FACES` | **+13 faces (51)**: new eyes `blank puppy slit`, mouths `tongue kiss cat(:3)`, `streams` tears, FX `steam petals sweatdrop`, each with a body motion in `motion.ts`, a keyword cue (IT+EN) in `acting.ts`, a `drift` partner |
| A1 | No sound design at all (CI even rendered `--muted`) | `Episode.tsx` | `scripts/make-sfx.mjs` synthesises 15 SFX + 7 ambience loops (licence-free, deterministic) → `public/sfx`; `src/episode/sfx.tsx` plans them from the storyboard. **Law: sfx/ambience ≤ 0.1 × narration** (clamped in code, checked by lint), another −30 % when a narration track exists. Sparse: sting only when the feeling changes, whoosh only on scene change / crash zoom / run-and-gun, steps only for principals that walk, one quiet ambience bed per set with fades |
| A2 | `mux-audio.sh` dropped any audio already in the video | script | mixes narration (loudnorm) **with** the render's SFX track; CI no longer passes `--muted` |
| W1 | The 3-D world had no line work (the reference inks it) | frames | `Post.tsx` WORLD INK: Laplacian of inverse depth (≈0 on planes, spikes on depth jumps/creases) → dark contour, faded where DOF blurs; `grade.ink` (default .7) |

## Still open (honest list)
* Staging in `piazza` wide: principals still sit on one z-row (rule 34) — stagger z ≥ 1.5 m in the wide recipe.
* Foot contact: sprites are billboards with a blob shadow; a directional stretched shadow per set light would sell the contact more.
* Split cuts are at word boundaries, not on true phrase pauses — feed `transcript.tsv` pauses into `splitWords` next.
* SFX are synthesised sketches; swap any `public/sfx/*.wav` with a real sample, keep the gain law.

## How to use
```bash
npm ci && node scripts/make-sfx.mjs              # (files are committed; regenerate only if you change the synth)
npx remotion studio                               # Episode-it-v9 = showcase of all 51 faces + split shots
npm run check                                     # tsc + lint of all episodes (audio law included)
bash scripts/mux-audio.sh video.mp4 narration.mp3 final.mp4 <start_s>   # narration + soft SFX
```
