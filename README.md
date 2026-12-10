# toon25d — a Remotion style kit for **2D inked characters in a real 3D world**

Reverse-engineered from the animated explainer *"What If You Could See How Long Someone Has a Crush on You"* after auditing two earlier
agent attempts (see **[docs/AUDIT_POSTMORTEM.md](docs/AUDIT_POSTMORTEM.md)**). The earlier repos treated the video as flat 2-D with a CSS-zoom "camera".
The original is **2-D hand-inked sprites standing inside real 3-D sets, filmed with a real lens** — this kit does exactly that.

![preview](docs/preview/contact.jpg)

> **v19 (competitor audit).** Frame-by-frame comparison with the reference film: colour script is inverted (warm 23.5 % vs 3.9 % warm pixels), empty sets, one camera move for 75 % of shots, statue acting, over-designed faces. **[docs/AUDIT_V19_COMPETITOR.md](docs/AUDIT_V19_COMPETITOR.md)** · agent prompt **[docs/AGENT_PROMPT_V19.md](docs/AGENT_PROMPT_V19.md)** · gate `python3 scripts/audit-measure.py`
>
> ![v19 gap](docs/audit_v19/cmp_01_classroom_wide.jpg)

> **v18 (animator audit #2).** Eye contact was impossible (base gaze pointed away from the partner), the phone overlay used a different `side` than the camera and sat on the hero's face, talking mouths had a fat ring, the line boil + 10 fps extras + camera micro-jitter read as jitter, Nico's before/after was only a haircut, and every set was a bare box. **[docs/AUDIT_V18.md](docs/AUDIT_V18.md)**
>
> ![v18 before](docs/preview/v18_before_sheet.jpg) ![v18 after](docs/preview/v18_after_sheet.jpg)

> **v17 (animator audit of the Nico film).** Blown-out ceilings (party + bathroom), ghost rim outline, tilt-shift wides, statue-row extras, phone UI covering the hero / cut by the letterbox, bare bedroom wall. **[docs/AUDIT_V17.md](docs/AUDIT_V17.md)**
>
> ![v17 before](docs/preview/v17_before_0065.jpg) ![v17 after](docs/preview/v17_after_0065.jpg)

> **v16 (render-quality audit).** The "ugly blur / grain / noise" had **11** causes: per-frame white noise, random-rotation DOF noise, a wall texture of pure-RGB rectangles stretched over 10 m (rainbow streaks), a lattice texture (dashed wall lines), JPEG intermediates, an orange rim painted over the ink line, an additive glow fog, a dead vignette uniform … Film size **3.8 GB → expected a few hundred MB**. **[docs/AUDIT_V16.md](docs/AUDIT_V16.md)**
>
> ![v16 before](docs/preview/v16_before_300.jpg) ![v16 after](docs/preview/v16_after_300.jpg)

> **v14 (animator audit 14).** Wide shots now have **blocking** (principals walk in and meet instead of standing like statues), **extras can no longer occlude the hero** (`clearFront`), beard no longer reads as a face-mask, moustache no longer hides the mouth, eye-roll really ends *up*, a **home set `cucina`** (steam, swaying pots, daylight window key), **8 faces** (chefkiss, scandalized, triumphant, skeptical, sheepish, wistful, grumpy, ecstatic), **9 cast**, demo `Episode-it-v14` (`npm run stills:v14`), palette gate fixed (5/5 PASS). **[docs/AUDIT_V14.md](docs/AUDIT_V14.md)**
>
> ![v14 cucina](docs/preview/v14_cucina.jpg)
> ![v14 cast + faces](docs/preview/v14_cast_faces.jpg)

> **v13 (animator audit 13).** Talking mouths keep the emotion (smile-talk ≠ "o"), warm inner rim light (dead `rim` field revived), foot-plant walk (distance-driven, direction-aware), **sit pose + bench seating**, `declump` (no heads inside bodies), emotion lint (a bad `emo` used to crash the renderer), **set `enoteca`**, **6 new faces** (passionate, offended, tipsy, pensive, flirty, nostalgic), demo `Episode-it-v13` (`npm run stills:v13`). **[docs/AUDIT_V13.md](docs/AUDIT_V13.md)**
>
> ![v13 before](docs/preview/v13_before_wide.jpg) ![v13 after](docs/preview/v13_after_wide.jpg)
> ![v13](docs/preview/v13_sheetA.jpg)

> **v12 (expression bugs + FaceLab + Lungomare).** Found by reading the render as an animator: the right eye of every *star-eyed* face was filled **white** (state leak), petals drifted over faces like pimples, sly/smug were twins of smirk, the mouth stayed glued to the centre on turned heads, the rooftop played an indoor tone. Fixed + **8 new faces** (eyeroll, panic, starstruck, cringe, mischief, freezing, heroic, blissful), **9 cast**, **set `lungomare`** (lighthouse beam, boats, moon path), **FaceLab** contact sheet. **[docs/AUDIT_V12.md](docs/AUDIT_V12.md)** · demo `Episode-it-v12` (`npm run stills:v12`, `npm run facelab`)
>
> ![v12 lungomare](docs/preview/v12_lungomare_wide.jpg)
> ![v12 facelab](docs/preview/v12_facelab_b.jpg)

> **v8 (crisp ink + acting 10×).** The "ugly blur" had **five** causes (focus target off the hero, Euclidean-vs-depth focus, no DOF dead zone, fixed-res sprite texture, blurred halo + aliased alpha) → hero ink is now razor-crisp with a clean paper-sticker border. **38 faces** with manga/anime FX (hearts, spiral eyes, `?`/`!`, shock/gloom lines, sparkles), whole-body emotion motion (hop + squash/stretch, shiver, sob, jiggle), walking arm swing, **14 hand props**, 3 new sets (**canale, gelateria, pizzeria**), 18 new characters. **[docs/AUDIT_V8.md](docs/AUDIT_V8.md)** · demo `Episode-it-v8` (`npm run stills:v8`)
>
> ![v8 cry](docs/preview/v8_cry_crisp.jpg)
> ![v8 canale](docs/preview/v8_canale.jpg)
> ![v8 hearts](docs/preview/v8_love_hearts.jpg)

> **v7 (animator pass 2).** 20 expressions (angry/worried/awe/wink/cry/shy/disgust/shout/pout/smug added; v6 *aliased* shy→smile, worried→sad) · **body yaw** (`facing`: 3/4 turns, nose bridge on turn) · talking, glancing, gesturing background groups · ambient walkers, pigeons, cat · 10 new Italian characters (hats, beard, freckles, sunglasses, child size) · 3 new sets: **trattoria, mercato, stazione** · real Vespa. 6 self-introduced bugs caught on stills (child framing, beard mask, …). **[docs/AUDIT_V7.md](docs/AUDIT_V7.md)** · demo: `Episode-it-v7` (`npm run stills:v7`)
>
> ![v7 mercato](docs/preview/v7_f0130.jpg)
> ![v7 stazione](docs/preview/v7_f0665.jpg)
> ![v7 piazza](docs/preview/v7_f0740.jpg)

> **v6 (animator pass).** Acting curves with anticipation/overshoot, body turn, weight shift, head pop/nod · OTS foreground head finally inside the frame (a v3 geometry bug) · conversation groups instead of line-ups · camera vocabulary beyond the push-in · new Italian alley set `vicolo` + living caffè (steam, neon, ticking clock) · orb-label decluttering, pen-writing notebook insert. **[docs/AUDIT_V6.md](docs/AUDIT_V6.md)**
>
> Before → after (same frames of `it-demo`):
> ![before](docs/preview/v6_before_grid.jpg)
> ![after](docs/preview/v6_after_grid.jpg)
> ![vicolo showcase](docs/preview/v6_vicolo_grid.jpg)

> **v2 (full-film audit).** The first audit sampled the film every 30 s; v2 scanned all 13:44 (313 cuts, colour/letterbox/audio stats), proved the v1 kit was ~45 % too bright, too thin-lined and too symmetric, and fixed the grade, ink weight and shot 1 accordingly. See **[docs/AUDIT_V2.md](docs/AUDIT_V2.md)** · **[docs/ANALYSIS.md](docs/ANALYSIS.md)** · updated **[SKILL.md](SKILL.md)**.
>
> ![v2](docs/preview/v2_grid.jpg)

> **v3 (audit + pipeline).** v2 still could not make a *second* video and had never listened to the film. v3 transcribes the narration, proves the edit is **cut on the words** (70 % of cuts within ±0.2 s of a phrase boundary vs 18 % random), and adds an authoring layer: **`storyboard.json → Episode`** with framing recipes, lint, transcript→storyboard generator and a failing-capable palette gate. See **[docs/AUDIT_V3.md](docs/AUDIT_V3.md)**.
>
> ![v3 demo episode](docs/preview/episode_demo.jpg)

> **v4 (audit + acting + Bangla channel).** 16 reproduced bugs fixed (negative-seed wide eyes, texture leak, Bangla fonts, English-only STT, broken CI/ffmpeg/libs scripts …), a human **acting layer**, a **channel system** (`channels/*.json`) and a Bangla demo episode. See **[docs/AUDIT_V4.md](docs/AUDIT_V4.md)** · **[docs/CHANNEL_STYLE.md](docs/CHANNEL_STYLE.md)**.
>
> ![v4 Bangla episode](docs/preview/v4_bn_grid.jpg)

> **v5 (Italian channel + audit).** 12 more bugs fixed (a documented-but-unimplemented gesture memory, a Bangla regex that could never match, identical handheld shake on every cut, "1 years", silent CI output …), plus a full **Italian** channel: `caffe` + `piazza` 3-D sets, Italian cast with coppola/baffi/grembiule/sciarpa, Italian hand gestures (mano a borsa, shrug, hand on heart), Italian STT + storyboard pack. See **[docs/AUDIT_V5.md](docs/AUDIT_V5.md)**.
>
> ![v5 Italian episode](docs/preview/v5_it_grid.jpg)

## Make another video in 4 commands
```bash
python3 scripts/transcribe.py narration.mp3 analysis --lang it --model medium # phrase timings (Italian; use --lang bn for Bangla)
node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mine.json --channel=italiano
node scripts/storyboard-lint.mjs episodes/mine.json                        # art-direct, then lint
npx remotion studio                                                        # Episode-mine (register it in src/Root.tsx)
```

## What you get
| | |
|---|---|
| **3-D sets** | cafeteria, hallway, night bus (snow outside), spotlight stage, caffè, piazza, vicolo, **trattoria, mercato, stazione (v7)** — real geometry, fog, light pools, god-rays |
| **2-D character rig** | Canvas2D procedural: egg head, heavy-lid eyes, 20 expressions, 15 arm poses, body yaw, 6 hats, walk cycle, 12 cast presets, ink *line-boil*, white halo, scene-driven shading, contact shadow |
| **Real camera** | dolly · orbit · crane · handheld · dutch · rack-focus (focus targets in world space) |
| **Lens/post (one shader)** | depth-buffer bokeh DOF, HDR bloom (gold orbs/lamps), whip-pan blur + chroma split, tone-map, grade, vignette, grain, 6.5 % letterbox |
| **Tracked 2-D UI** | stopwatch labels that follow 3-D orbs in perspective and blur with the lens; kinetic titles; age stamp; citation tag; Bangla captions; CSS-3D notebook insert |
| **Process** | [`SKILL.md`](SKILL.md) (agent skill: how to reverse-engineer a video into this style), [style bible](docs/STYLE_BIBLE.md), frame-extraction + still-QA scripts, CI |

## Quick start
```bash
npm install
npm run dev                                   # Remotion Studio
bash scripts/analyze-video.sh ref.mp4 analysis # whole-film evidence report (cuts, colour, audio, sheets)
node scripts/palette.mjs out/stills/*.png      # measure stills vs reference targets
node scripts/stills.mjs 70 175 380 --scale=0.5 # QA stills -> out/stills
npx remotion render Showcase out/showcase.mp4 --gl=angle     # full 30 s demo (GPU) – use --gl=swangle on CPU-only boxes
# minimal Linux without root:  source scripts/setup-linux-libs.sh
```
The 30 s `Showcase` composition has 7 shots (wide dolly, rack-focus close-up, crane reveal + kinetic title, hallway walk, bus orbit, spotlight, notebook insert).

## Write your own shot
```tsx
import {Stage, ShotSpec} from './style/Stage';
const shot: ShotSpec = {
  env: 'cafeteria', dur: 4.5,
  cam: {a:{pos:[0,1.3,6.4], look:[0,1.4,-3], fov:32}, b:{pos:[0,1.28,3.4], look:[0,1.4,-3]}, handheld:.4, dof:16, focus:[{t:0,p:[0,1.4,-3]}]},
  actors: [{look:'curlKid', at:[0,-3], legs:true, face:K([[0,'neutral'],[2,'smirk']]), orb:{timer:239}}],
};
// <Sequence from={…} durationInFrames={…}><Stage shot={shot}/></Sequence>
```
Add a character: new entry in `LOOKS` (`characterCanvas.ts`). Add a set: new component + entry in `ENVS` (`envs/index.tsx`) with bg/fog/grade/light/tint.

## Layout
```
src/style/  Stage · Actor · characterCanvas · camera · Post · fx · envs/ · Overlays · textures
src/episode Episode · recipes · types   (storyboard → shots)
episodes/   demo.json (original 27.6 s script) · your storyboards
src/        Showcase (v1/v2 demo) · Root
docs/       AUDIT_POSTMORTEM · STYLE_BIBLE · preview/
scripts/    analyze-video.sh · transcribe.py · narration-law.py · storyboard-from-transcript.mjs · storyboard-lint.mjs
            stills.mjs · palette.mjs · compare.sh · extract-frames.sh · setup-linux-libs.sh
```

## Notes
* No third-party audio/video is included. Put your narration in `public/audio/` (git-ignored).
* Rendering is WebGL: ~3 s/frame at 960×540 on 2 CPU cores with software GL for crowd shots; far faster on a GPU.
* The kit is a style foundation, not a finished clone: see "Known gaps" in the audit doc.
