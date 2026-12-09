---
name: toon25d-video-reverse-engineering
description: Reverse-engineer a reference animated video into a Remotion project that mixes 2D inked characters with real 3D (three.js) sets, camera and lens, then author many new videos in that style. Use when asked to "recreate / make more videos in the style of <video>". Evidence-first, measured, whole-film.
---

# Skill — reverse-engineer a 2D-ink-in-3D animated explainer into Remotion (v15)

Read first: `docs/AUDIT_V15.md` (BACK-OF-HEAD OTS foreground · opera stage set `palco` with spotlight cones + dust · faces operatic/stagefright/moved/swoon/haughty · 8 opera cast), `docs/AUDIT_V13.md` (emotion-shaped talking mouths · warm inner rim light · distance-driven foot-plant walk · sit pose · `declump` body separation · lint checks emotions · set `enoteca` · 6 faces), `docs/AUDIT_V12.md` (star-eye white-fill bug · petals on the face · sly/smug twins · mouth parallax · FaceLab sheet · 8 new faces · 9 cast · set `lungomare`), `docs/AUDIT_V11.md` (egg heads · tapered neck + collar · hair strands + shine · sneakers · tapered brows · fuller beards · set `terrazza` · 7 cast · fog-proof skylines · crowd stagger), `docs/AUDIT_V10.md` (REAL hands with fingers · alive idle faces instead of bored 'neutral' · speaker feels from frame 0 · tear ribbons · time of day · directional contact shadow · 12 more cast with skin tones), `docs/AUDIT_V9.md` (NO white border on characters · every shot ≤ 5 s via auto-split · 16 camera moves · SFX ≤ 10 % of narration · 51 faces · inked 3-D world), `docs/AUDIT_V8.md` (crisp ink: auto-focus + DOF dead zone + adaptive sprite res + crisp sticker halo; 38 faces + comic FX; body acting; 14 props; canale/gelateria/pizzeria; 18 cast), `docs/AUDIT_V7.md` (20 faces, body yaw, living groups, 3 new sets, 10 new cast), `docs/AUDIT_V6.md` (animator pass: acting curves, OTS geometry, blocking, camera variants, vicolo set), `docs/AUDIT_V5.md` (Italian channel, 12 more bugs, what is still open), `docs/AUDIT_V4.md` (16 bugs found/fixed, what is still open), `docs/CHANNEL_STYLE.md` (channels: Bangla + Italian = reference art style + acting engine), `docs/AUDIT_V3.md` (why v2 still could not make a second video; the narration law), `docs/AUDIT_V2.md` (what the previous agent got wrong and why) and `docs/ANALYSIS.md` (full-film facts for the reference this kit was built from).

## 0. Iron rules (each one exists because an earlier run broke it)
1. **Watch the WHOLE film before concluding anything.** Run `scripts/analyze-video.sh`, then open *every* contact sheet. Sampling every 30 s is not watching. (F1)
2. **Every claim about look, timing or motion needs a number or a frame pair.** "Moody", "4–6 s shots", "orbit camera" are not evidence. (F2, F3, F6)
3. **Measure your own output**: `node scripts/palette.mjs out/stills/*.png` must land inside the targets in §5 before you move on. (F3, F9)
4. **Decide the tech from evidence on the environments, not from the characters.** (flat characters ≠ flat world)
5. **Rules before breadth.** Encode shot-length / framing / grade rules in the kit first; then add sets/props. Never hand-tune a 30 s demo and call it a skill. (F8)
6. **Stills first, video last.** 24 700 frames at ~3 s on 2 CPUs ≈ 20 h; final renders only in CI chunks or on a GPU. (F12)
7. Never commit the reference video/frames/audio. Keep them local and `.gitignore`d; commit numbers and your own renders.
8. **Listen before you cut.** Transcribe the audio (`scripts/transcribe.py`), run `scripts/narration-law.py`. In the reference 70 % of cuts sit within ±0.2 s of a phrase boundary (random 18 %). Shots are *phrases with a framing*, never "N seconds each". (R2, R3)
9. **A QA number must be able to fail.** Gates (`palette.mjs`, `storyboard-lint.mjs`) exit non-zero; do not write "fixed" without a PASS. (R4, R5)
10. **Build the authoring layer first** (storyboard → video), not a demo. (R1)
11. Never paste secrets into files/commands that persist. `git clone https://user:TOKEN@…` writes the token into `.git/config` — reset the remote to a clean URL right after, push with a transient URL, tell the user to rotate the token.
12. **Read every input the user links before assuming what it is** (v4: one Drive "video" was a zip of the user's own engine). State your reading in the audit.
13. **Author feelings, not frames**: use `emo / gaze / react / gesture / speaker` (src/perform/acting.ts). Never hand-key blinks or mouth flaps.
14. **One source of truth for numbers**: `channels/<id>.json` feeds runtime, lint and palette. Never copy a threshold into a doc or script.
15. A Bangla channel means Bangla *everywhere*: STT model (`--lang bn`, not `.en`), fonts with Bengali glyphs, numerals, keyword pack, cast styling. Test with real Bangla text before claiming support.
16. **Any non-English channel = test the regexes with real accented/Indic text.** JS `\b` is ASCII-only: use `tok()` (Unicode look-arounds) in `acting.ts` / `storyboard-from-transcript.mjs`. (v5 C2)
17. **A documented behaviour needs a caller.** If SKILL/CHANNEL_STYLE says "never twice in a row", grep for who passes the memory. (v5 C1)
18. **Per-shot randomness must be seeded per shot** (camera handheld, blinks, crowd). A constant seed makes every cut look like the same take. (v5 C3)
19. **Culture lives in sets, cast accessories and gesture vocabulary — never in a different art style.** The user's own engine (Drive 1) is a source of *discipline*, the reference film (Drive 2) is the source of *pixels*.
20. **Run an animator's checklist on every still**: ink weight vs the film · does the gesture have anticipation + overshoot · do two people face *each other* (body, not only eyes) · is the OTS foreground head actually inside the frame · any twin / duplicate extra · any row of people at one depth · is every cut the same camera move. (v6 D1-D8, B1-B4)
21. **Every camera position must be inside the set.** Check it against the room's walls before you pull a camera back (v6: z 4.8 sat outside the caffè's z 4.2 wall → V 0.161, caught only because the palette gate can fail).
22. Background people are *groups* (2-3, turned to each other, staggered in depth, scale ±7 %), never a scatter; principals are removed from the extras pool.
23. UI that can collide must declutter itself (orb labels nearest-first, stamp moves when an orb is on the beat); insert shots receive the same overlays as 3-D shots.

24. **Every emotion in the vocabulary needs its own face.** Aliasing (`shy→smile`, `worried→sad`) means the feeling can never appear; grep `EMOTION_FACE` for duplicate values. (v7 E2)
25. **A billboard that always faces the lens cannot act.** Body yaw (`facing`) is a separate channel from gaze; two people talking stand 3/4 to each other. (v7 E1)
26. **Background = scenes, not statues**: speaking windows, glances, a different face per person, ambient walkers and animals. (v7 E3/E5)
27. **A new accessory/size field must be run through the framing recipes** (child size pushed the head out of frame; a beard polygon covered the mouth; sunglasses hid a cry). Render the stills of every new look in close AND OTS before committing. (v7 R1-R4)
28. **Props must read as what they are**: if a stranger would call the Vespa a cart, rebuild it. (v7 E7)

29. **"Blur" has five causes, check all**: focus target ≠ hero, Euclidean vs view-depth focus, no DOF dead zone, sprite texture below screen resolution, blurred halo / un-antialiased alpha edge. Measure the ink line on a 1:1 crop before and after. (v8 F1-F6)
30. **A post effect must never mix blurred and unblurred samples** (v8 R1: raw R/B + blurred G = green ghosts). Apply per-channel offsets at the base sample.
31. **Emotion = face + FX + body**. A new face needs: its own eyes/mouth, a comic mark if the genre has one, a body motion in `motion.ts`, a keyword cue, a `drift` partner. grep `EMOTION_FACE` for aliases.
32. **Props are drawn before the head** — anything tall (balloon, umbrella, flower) must be placed beside the head or it hides behind it. Render each prop in a close-up.
33. **Props, hats and looks need a still in close AND wide** before commit; a QA gate that can FAIL caught two sets that were too hot/bright (v8 R3).
34. **Staging rows**: after adding a set, render the *wide*; if heads sit on one horizontal line, stagger z by ≥ 1.5 m.

35. **A character carries ONLY the dark ink outline — never a white/pale border.** (v9 H1) Any halo, glow, sticker or "rim" outside the silhouette is a bug; check blurred (out-of-focus) characters too, because the DOF can re-create it (v9 H2: highlight weighting must be HDR-only).
36. **No shot lasts more than `channel.grammar.maxShot` = 5 s.** Long phrases are split by `splitBeats` into several *different* angles; never solve it by holding a camera. A boring shot is a bug.
37. **The camera never repeats a move kind back to back** (`camKind`) and uses the operator eases (`op`, `snap`), not a motorised cubic in-out; handheld/bob are part of the kit, not an accident.
38. **Sound law:** narration 1.0, SFX/ambience ≤ 0.1 (−20 dB) and ducked under a voice. SFX follow the script (emotion change, scene change, UI, real footsteps), are sparse, and are never "cartoon-loud". `storyboard-lint` fails if a channel exceeds the law.
39. **2-D must live in 3-D:** scene tint + contact shadow + world ink pass + DOF. If a still looks like a sticker on a photo, fix integration — do not add a border.
40. After any split / re-cast logic, render a **shot/reverse-shot** pair and read who has which emotion (v9 S2).

41. **Look at the HANDS in every gesture still.** A circle + thumb stub is not a hand (v10 H1). Hands are oriented along the forearm and have a pose (`open flat fist point relaxed pinch`) chosen from the gesture; a held prop forces `fist`.
42. **The default face must be alive.** `neutral` with a lid line touching the bead reads as bored/asleep; idle = `attentive`, listeners cycle `attentive / amused / curious`, at most 1 in 12 extras is `bored`. (v10 F1-F2)
43. **A cut must land on the feeling.** The speaker's emotion starts at t = 0 (no dead 'neutral' lead-in); only a LISTENER reacts after a beat. (v10 F3)
44. **Water is not a rectangle.** Tears are tapered ribbons following the cheek (wobble, gloss, fading tail, falling drops). If a still shows a straight flat-ended bar, redraw it. (v10 T1)
45. **Say the time of day.** A beat that says 'Buongiorno' must not be graded as 9 pm: `beat.tod = day | golden | dusk | night` re-balances grade + light (`src/style/tod.ts`). (v10 L1)
46. **A body needs a cast shadow AND a contact core**, stretched away from the set's key light — one round blob makes people float. (v10 L2)

47. **A head is an egg, not a circle.** Jaw taper + chin; keep the upper half = old circle so hair/hats stay valid. (v11 F1)
48. **No part may be one flat polygon**: neck (taper + shadow + collar), hair (strands + shine), feet (sneaker), brow (taper). Compare each against a reference crop before calling it done. (v11 F2-F5)
49. **`meshBasicMaterial` is fogged.** Skies/skylines/suns need `fog={false}` or a fog far beyond the sky distance; a flat purple wall behind a balustrade is this bug. (v11 F7)
50. **Wide shots: ≤ 5 extras, staggered z over ≥ 4 m, never 12 people in a row.** Count hats — three chef hats is a clone army. (v11 F8)
51. **Run the palette gate after EVERY new set** — a new golden-hour set failed V 0.541 > 0.53 on first render. (v11 F10)
52. **Tell the user what you did NOT verify** (v11 honesty note: only 4 reference frames compared).

53. **Look at EVERY face on one sheet before you add a face.** `npm run facelab` renders all expressions in big cells; v11 shipped a right eye filled white for 4 versions because nobody looked at the whole vocabulary at once. (v12 F1, F6)
54. **Canvas state leaks between iterations.** Any `[-1,1].forEach(side …)` that sets `fillStyle/strokeStyle/lineWidth` must reset them first; the second eye inherits the first eye's state. (v12 F1)
55. **FX must not touch the face.** Anything that falls/flies (petals, notes, stars) is placed OUTSIDE the head radius; pink dots on skin read as pimples. (v12 F2)
56. **Two faces that differ only by lid height are one face.** Give each its own eyes OR brows OR mouth OR FX (sly = sideways glance, smug = glint). (v12 F3)
57. **A turned head turns EVERYTHING**: eyes, brows, mouth, moustache, nose. (v12 F4)
58. **Every new set needs an `AMBIENCE` key** — a missing key silently plays the indoor room tone on a rooftop. grep `AMBIENCE` when adding an env. (v12 F5)
59. **Before naming a new look, `grep` the key.** Duplicate object keys overwrite silently in JS; `tsc` catches them (TS1117) — run it before rendering. (v12 F9)
60. **A new set's first render decides its camera**: boats/lighthouse hidden behind a wall = camera too low. Render the wide, then move cameras, not props. (v12 F8)

61. **An OTS foreground is the BACK of a head.** A front-facing sprite turned by `lookX` reads as a pale ghost; use `back: true` (hair cap + whorl) and a dark tint. (v15 O1-O2)
62. **A new face must read at a glance on the FaceLab sheet while TALKING too**: a `pout` face looks like someone speaking. Prefer brows + eyes + a non-round mouth. (v15 H1)
63. **Glow sprites are measured in metres**: a 1.7 m glow behind a character reads as a sun. Keep bulb glows ≤ 1 m, back lights ≤ 2.5 m. (v15 G2)
64. **Stage extras come from the set's own cast pool** (opera stage = stagehands, dancers, critic) — never street people. (v15)

## 1. Collect evidence (≈ 45 min)
```bash
bash scripts/analyze-video.sh ref.mp4 analysis      # cuts.csv, sheets/, thumbs/, report.md
bash scripts/extract-frames.sh ref.mp4 burst 770 8  # 0.5 s burst = parallax / acting test
```
Then **read all sheets** (sheet_NN starts at NN×120 s, 1 tile = 4 s, row-major) and write `docs/ANALYSIS.md` with:
| Question | How to tell |
|---|---|
| Is the world 3-D? | vanishing points change during a move; foreground slides faster than background (burst frames) |
| Camera vocabulary | burst frames: *how much* does framing change in 4 s? (the reference: mostly slow push-ins, not orbits) |
| Characters 2-D? rig or sprite? | outline wobble between frames = redrawn "on twos"; limbs bend/rigid; head turns by feature shift |
| Proportions | head height ÷ figure height; outline width ÷ head width (reference ≈ 3.5 %) |
| Lens | bokeh discs? rack focus? how much of the frame is blurred at the foreground? |
| Light / grade | `report.md` mean RGB/V/S + p10/p90; per-set colour key; bloom sources |
| Shot grammar | median shot length, cuts/min, framing mix (close / OTS / wide / insert) — from `cuts.csv`, tallied from sheets |
| UI / type | font, weight, outline, anchoring (screen vs tracked vs in-world), animation (dust-dissolve, pop) |
| Inventory | list *all* sets, props, recurring cast, insert types (see ANALYSIS §4 for the format) |
| Audio | silent-gap count, loudness; **STT transcript is mandatory**: `python3 scripts/transcribe.py ref.mp4 analysis` then `python3 scripts/narration-law.py analysis/transcript.tsv analysis/cuts.csv` |

## 2. Stack (this repo's kernel)
`Stage.tsx` one shot · `Actor.tsx` + `characterCanvas.ts` 2-D ink rig billboarded in 3-D · `envs/index.tsx` sets · `Post.tsx` DOF/bloom/whip/grade/saturation/grain/letterbox · `camera.ts` · `Overlays.tsx` titles/captions/stamps.

## 3. Plan from the cut list, not from the script
1. Make `storyboard.md`: one row per **reference beat** (use ANALYSIS §5 as template): `t_ref | set | framing | cast | camera | UI | audio words`.
2. Budget shots from the **transcript**: `shots ≈ phrases` (reference: 365 phrases / 13:44 ≈ 313 cuts at score .18). One beat per phrase; merge fragments < 1.2 s; the beat starts/ends on the phrase boundary (±0.2 s).
3. Mix to the reference ratios (tally from sheets): close / over-the-shoulder / medium dominate; wide establishing shots are punctuation; full-body shots rare; inserts (phone, notebook, clipboard, results table) ~ every 20–30 s.

## 4. Build order (do not skip)
1. **Grade** (`ENVS[*].grade`: exposure, `saturation`, tint, vignette). Hit the §5 targets on one set.
2. **One character**, close-up, 10 expressions: head ≈ ½ figure height, ink `INK_K` ≥ 1.3, halo, half-lid eyes.
3. **One set**, shot at eye level (1.1–1.3 m), seated cast, shallow DOF.
4. **One camera move** — slow push (≈ 0.7 m / 4 s) + handheld 0.3–0.5. Compare burst frames with the reference's.
5. Post polish: bloom on gold, grain, 6.3 % bars.
6. Only then: more sets, props, cast, inserts, titles, then the storyboard.

## 5. QA scorecard (must pass before scaling)
| Check | Target (reference) | Tool |
|---|---|---|
| Mean value V | 0.38 overall; per shot band 0.24–0.53 (gate) | `palette.mjs` |
| Mean saturation S | 0.21 overall; per shot band 0.10–0.35 (gate) | `palette.mjs` |
| Letterbox | 6.3 % | `uBar` |
| Ink / head width | ≈ 3.5 % | eyeball on a close-up crop, measure in px |
| Median shot length / structure of your cut | 2.3–2.8 s; close+ots+two ≥ 55 %, wide ≤ 20 % | `storyboard-lint.mjs` |
| Cuts on words | ≥ 85 % of cuts within ±0.4 s of a phrase boundary | `narration-law.py` (storyboards from the transcript = 100 %) |
| Orb timers / stamps | tracked to 3-D, blurred by lens | still check |
| Side-by-side (ref frame @ same beat vs yours) | same framing class, same foreground blur | montage |
Reject a shot if you see: symmetric standing line-ups; characters floating (no contact shadow); everything sharp; eyes too big ("creepy bars"); lavender wash; camera inside geometry.

## 5b. Make a new video (the production path — v3)
```bash
# 1. script → narration audio (TTS or recorded) → transcript with phrase timings
python3 scripts/transcribe.py my_narration.mp3 analysis --lang bn   # → analysis/transcript.tsv (Bangla: multilingual model; English: --lang en)
# 2. first-draft storyboard (timing exact; art direction is yours)
node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mine.json --lang=bn --cast=bnApu,bnSchoolBoy,bnSchoolGirl
# 3. art-direct episodes/mine.json: env, framing, cast, face, orb (seconds), stamp, tag, insert.notebook.lines, title, audio:"audio/narration.mp3"
node scripts/storyboard-lint.mjs episodes/mine.json                 # median 1.6–3.4 s, close/ots/two ≥ 55 %, wide ≤ 20 %, inserts, contiguity
# 4. register in src/Root.tsx (EPISODES = {demo, mine}) → stills → gate → render
node scripts/stills.mjs 30 170 290 --comp=Episode-mine --scale=0.5   # -> out/stills/Episode-mine_f0030.png …
node scripts/palette.mjs out/stills/*.png [--channel=night-toon]    # PASS/FAIL per still (band from channels/*.json)
bash scripts/compare.sh ref.mp4 25 out/stills/Episode-mine_f0030.png # ref ‖ render at the same beat
```
Beat fields and framing recipes: `src/episode/types.ts`, `src/episode/recipes.ts` (close · ots · two · wide · orbs · insert, per env: cafeteria / hallway / bus / stage). Add a new framing or set → add a case in `recipes.ts`, nothing else changes.

## 6. Authoring a single shot by hand (low-level DSL)
```tsx
const shot: ShotSpec = {
  env: 'cafeteria', dur: 4.5, whipOut: 8,
  cam: {a:{pos:[0.35,1.12,3.2], look:[-0.1,1.15,-3], fov:31}, b:{pos:[0.2,1.12,2.5], look:[-0.1,1.15,-3], fov:31},
        handheld:.35, dof:26, focus:[{t:0,p:[0.5,1.1,-0.4]},{t:4.2,p:[-0.5,1.1,-3.6]}]},
  actors:[{look:'bunGirl', at:[0.5,-0.4], y:-0.4 /* seated */, face:K([[0,'neutral'],[1.6,'smile']]), lookX:-0.45, orb:{timer:239}}],
  overlay:<SourceTag text="University of Kansas, 2016"/>,
};
```
`y<0` = seated behind table · `res:0.3` for crowd extras · `orb:{timer}` tracked label · `K([[sec,value],…])` timelines · camera `a→b` or `orbit`.

## 7. Typography & UI specs to implement next
* **In-world dust title:** small (≈ 3 % frame height), tracked uppercase, appears via particle dissolve in the 3-D scene; final 3-line card, key word gold (see ANALYSIS §3).
* **Age stamp** with ticking `HH:MM:SS`; variants `N YEARS · N MONTHS · N DAYS`, `N DAYS · N HOURS`.
* **Inserts as props**: notebook (handwriting font Caveat-like), phone (article + stamp + video-player UI), clipboard/cue sheet, results table, poster on cork board.

## 8. Backlog (ordered by fidelity gain / effort)
1. Re-frame `Showcase` shots 2–7 to the reference grammar (OTS, seated, eye level); remove the 7 m top-down crane.
2. Sets: classroom/library+projector, auditorium (rows + crowd bokeh), stage (spotlight cone, footlights), music room, bus exterior (dusk + rain), street.
3. Prop/insert components (phone, notebook, clipboard, table, poster).
4. Profile/turned heads; seated torso poses; pencil-in-bun detail; hands holding props.
5. Dust-dissolve title; bokeh crowd of timers.
6. ~~STT → storyboard → Sequence generator~~ **done in v3** (`src/episode`, `scripts/storyboard-from-transcript.mjs`). Left: Whisper *word* timestamps for sub-phrase beats, TTS hookup, caption styling.
8. Rig (AUDIT_V3 §5.1): tube arms + mitten hands, hair strand lines, tapered ink, back-of-head/profile sprites.
7. CI: render in chunks, still-regression montage (ref ↔ render).

## 9. Rendering
* WebGL: `--gl=swangle` on CPU-only boxes; minimal Linux: `source scripts/setup-linux-libs.sh` **in the same shell** as the render (it exports `LD_LIBRARY_PATH`; `source … | tail` runs in a subshell and loses it — the render then dies with an opaque Chrome stack trace).
* Stills: `node scripts/stills.mjs 60 175 380 --scale=0.5` (~5 s each). Preview: `npx remotion render Showcase out/p.mp4 --scale=0.5 --frames=0-120`.
* Final: GitHub Actions `render.yml` (chunked) or a GPU box with `--gl=angle`.

## 10. Audio / captions
Narration: keep it local and `.gitignore`d (`public/audio/*`), mount with `storyboard.audio` (`public/audio/narration.mp3`). The reference has **no burned-in captions**; `captions:true` + `beat.caption` is an opt-in for Bangla/English subtitles (`Caption` uses Noto Sans Bengali). Narration is continuous (0 silent gaps, −14 LUFS, 189 wpm): cut the picture to the words, never leave dead air.

## 10. v4 — acting layer, channels, Bangla (read `docs/CHANNEL_STYLE.md`)
* Beat fields added: `emo emo2 gaze react react2 gesture speaker`, `orb:"cont"`; storyboard field `channel`.
* `src/perform/acting.ts` generates face/arm/gaze/tilt tracks, irregular blinks and a speech-envelope mouth per principal; crowd extras keep the rig idle.
* Rig channels (optional, backwards compatible): `faceB/faceT` blend, `mouth`, `blink`; Actor adds saccades (0.14 s) and 0.2 s face blends; textures are disposed.
* `npm run check` = tsc + storyboard lint on both demo episodes. `episodes/bn-demo.json` is the Bangla reference episode (stills: `docs/preview/v4_bn_grid.jpg`).
* Linux without root: `source scripts/setup-linux-libs.sh` (same shell; it no longer changes directory).

## 11. v5 — Italian channel (`channels/italiano.json`, read `docs/AUDIT_V5.md`)
* New sets `caffe`, `piazza`; cast `it*`; rig accessories `cap mustache apron scarf`; arm poses `purse shrug heart`.
* Beat env names: `caffe` `piazza` (+ `bus stage hallway cafeteria`). Storyboard `"channel":"italiano"`.
* `compileEpisode(beats, channel)` replaces per-beat `compileBeat` in `Episode` (gesture memory, language crowd pools, camera seed).
* Pipeline: `transcribe.py --lang it --model medium` → `storyboard-from-transcript.mjs --channel=italiano` → art-direct → `npm run check` → stills → `palette.mjs --channel=italiano` → CI render → `scripts/mux-audio.sh` to put the narration back.
* Try it: `npx remotion studio` → `Episode-it-demo`, `Episode-it-cast` (cast test sheet).

54. **A speaking mouth keeps the emotion.** One shared "open" shape for every emotion is the cheapest tell in a dialogue film; render a smile-talk, a sad-talk and an angry-talk still. (v13 M1)
55. **grep for dead fields.** `LightFx.rim` did nothing for four versions. A documented knob with no reader is a bug. (v13 R1)
56. **Walk phase comes from distance, not time**, and the swing direction follows the walking direction; the lifted foot is the one swinging forward (`cos`, not `sin`). A comment saying "feet do not slide" proves nothing — measure. (v13 W1/W2)
57. **Bodies never interpenetrate** (head Ø ≈ 0.62 m). Run `declump` on every compiled shot; principals never move. Port the user's `bodies` validator idea into lint next. (v13 S1)
58. **Every storyboard enum must be linted against the source of truth** (`emo` vs the `Emotion` union). If lint passes and the renderer crashes, lint is wrong. (v13 L1)
59. **People sit.** A set with a bench/chair gets seated extras (`sit`), and anything parented to a dropped sprite (shadows) must be lifted back. (v13 P1)
60. Read the render after every new set: a glow sprite that is "just atmosphere" can erase the set (enoteca `Gl s=7`).
