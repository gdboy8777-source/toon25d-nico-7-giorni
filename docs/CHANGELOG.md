# Changelog (moved out of README.md in v19)

Newest first. Image paths are relative to the repo root: prefix `../` when viewing this file.

> **v20 (animator pass — visual + animation bug sweep).** Acting as the animator on the render: **5 characters were bald** (`hair:'curl'` drew only the floating ahoge wire — no hair cap at all), purple hair-strand ticks on foreheads, an orange iris ring on every default eye, 3-lash fans where the reference has one tick, one-shape talking mouths, a head welded to the torso, seated heroes whose chin hid behind the desk ("head on desk" = camera eye-line 19 cm above the sprite's eyes + ySit too low), OTS/foreground/partner heads cut by the frame edge for whole shots, grey bar sleeves on insert hands, a green exit-sign glow blob in every classroom wide. Fixes: proper curl cap + crown-attached looped ahoge, minimal face language (solid bead eyes, no ticks, one lash tick), **4 seeded speech visemes per speaker** (two speakers never share a sequence), head-lags-body overlap (~3 frames), seated eye-line + ySit corrected, OTS heads pulled inside the frame (profile/xcu two-shots widen their lens), rounded sleeves, **pale outer halo** on every character (the competitor's ink language), window light pools + stronger shafts, dimmed exit sign, crowd hands carry phone/newspaper/espresso. Plus the **1-minute preview reel** (`scripts/build-preview.mjs` → `Episode-nico-preview`, 22 beats / 60.5 s covering every set, framing and insert; rendered by `.github/workflows/preview-1min.yml` with sliced narration + SFX).
>
> **v19 (competitor audit).** Frame-by-frame comparison with the reference film: colour script is inverted (warm 23.5 % vs 3.9 % warm pixels), empty sets, one camera move for 75 % of shots, statue acting, over-designed faces. **[docs/AUDIT_V19_COMPETITOR.md](AUDIT_V19_COMPETITOR.md)** · agent prompt **[docs/AGENT_PROMPT_V19.md](AGENT_PROMPT_V19.md)** · gate `python3 scripts/audit-measure.py`
>
> ![v19 gap](audit_v19/cmp_01_classroom_wide.jpg)

> **v18 (animator audit #2).** Eye contact was impossible (base gaze pointed away from the partner), the phone overlay used a different `side` than the camera and sat on the hero's face, talking mouths had a fat ring, the line boil + 10 fps extras + camera micro-jitter read as jitter, Nico's before/after was only a haircut, and every set was a bare box. **[docs/AUDIT_V18.md](AUDIT_V18.md)**
>
> ![v18 before](preview/v18_before_sheet.jpg) ![v18 after](preview/v18_after_sheet.jpg)

> **v17 (animator audit of the Nico film).** Blown-out ceilings (party + bathroom), ghost rim outline, tilt-shift wides, statue-row extras, phone UI covering the hero / cut by the letterbox, bare bedroom wall. **[docs/AUDIT_V17.md](AUDIT_V17.md)**
>
> ![v17 before](preview/v17_before_0065.jpg) ![v17 after](preview/v17_after_0065.jpg)

> **v16 (render-quality audit).** The "ugly blur / grain / noise" had **11** causes: per-frame white noise, random-rotation DOF noise, a wall texture of pure-RGB rectangles stretched over 10 m (rainbow streaks), a lattice texture (dashed wall lines), JPEG intermediates, an orange rim painted over the ink line, an additive glow fog, a dead vignette uniform … Film size **3.8 GB → expected a few hundred MB**. **[docs/AUDIT_V16.md](AUDIT_V16.md)**
>
> ![v16 before](preview/v16_before_300.jpg) ![v16 after](preview/v16_after_300.jpg)

> **v14 (animator audit 14).** Wide shots now have **blocking** (principals walk in and meet instead of standing like statues), **extras can no longer occlude the hero** (`clearFront`), beard no longer reads as a face-mask, moustache no longer hides the mouth, eye-roll really ends *up*, a **home set `cucina`** (steam, swaying pots, daylight window key), **8 faces** (chefkiss, scandalized, triumphant, skeptical, sheepish, wistful, grumpy, ecstatic), **9 cast**, demo `Episode-it-v14` (`npm run stills:v14`), palette gate fixed (5/5 PASS). **[docs/AUDIT_V14.md](AUDIT_V14.md)**
>
> ![v14 cucina](preview/v14_cucina.jpg)
> ![v14 cast + faces](preview/v14_cast_faces.jpg)

> **v13 (animator audit 13).** Talking mouths keep the emotion (smile-talk ≠ "o"), warm inner rim light (dead `rim` field revived), foot-plant walk (distance-driven, direction-aware), **sit pose + bench seating**, `declump` (no heads inside bodies), emotion lint (a bad `emo` used to crash the renderer), **set `enoteca`**, **6 new faces** (passionate, offended, tipsy, pensive, flirty, nostalgic), demo `Episode-it-v13` (`npm run stills:v13`). **[docs/AUDIT_V13.md](AUDIT_V13.md)**
>
> ![v13 before](preview/v13_before_wide.jpg) ![v13 after](preview/v13_after_wide.jpg)
> ![v13](preview/v13_sheetA.jpg)

> **v12 (expression bugs + FaceLab + Lungomare).** Found by reading the render as an animator: the right eye of every *star-eyed* face was filled **white** (state leak), petals drifted over faces like pimples, sly/smug were twins of smirk, the mouth stayed glued to the centre on turned heads, the rooftop played an indoor tone. Fixed + **8 new faces** (eyeroll, panic, starstruck, cringe, mischief, freezing, heroic, blissful), **9 cast**, **set `lungomare`** (lighthouse beam, boats, moon path), **FaceLab** contact sheet. **[docs/AUDIT_V12.md](AUDIT_V12.md)** · demo `Episode-it-v12` (`npm run stills:v12`, `npm run facelab`)
>
> ![v12 lungomare](preview/v12_lungomare_wide.jpg)
> ![v12 facelab](preview/v12_facelab_b.jpg)

> **v8 (crisp ink + acting 10×).** The "ugly blur" had **five** causes (focus target off the hero, Euclidean-vs-depth focus, no DOF dead zone, fixed-res sprite texture, blurred halo + aliased alpha) → hero ink is now razor-crisp with a clean paper-sticker border. **38 faces** with manga/anime FX (hearts, spiral eyes, `?`/`!`, shock/gloom lines, sparkles), whole-body emotion motion (hop + squash/stretch, shiver, sob, jiggle), walking arm swing, **14 hand props**, 3 new sets (**canale, gelateria, pizzeria**), 18 new characters. **[docs/AUDIT_V8.md](AUDIT_V8.md)** · demo `Episode-it-v8` (`npm run stills:v8`)
>
> ![v8 cry](preview/v8_cry_crisp.jpg)
> ![v8 canale](preview/v8_canale.jpg)
> ![v8 hearts](preview/v8_love_hearts.jpg)

> **v7 (animator pass 2).** 20 expressions (angry/worried/awe/wink/cry/shy/disgust/shout/pout/smug added; v6 *aliased* shy→smile, worried→sad) · **body yaw** (`facing`: 3/4 turns, nose bridge on turn) · talking, glancing, gesturing background groups · ambient walkers, pigeons, cat · 10 new Italian characters (hats, beard, freckles, sunglasses, child size) · 3 new sets: **trattoria, mercato, stazione** · real Vespa. 6 self-introduced bugs caught on stills (child framing, beard mask, …). **[docs/AUDIT_V7.md](AUDIT_V7.md)** · demo: `Episode-it-v7` (`npm run stills:v7`)
>
> ![v7 mercato](preview/v7_f0130.jpg)
> ![v7 stazione](preview/v7_f0665.jpg)
> ![v7 piazza](preview/v7_f0740.jpg)

> **v6 (animator pass).** Acting curves with anticipation/overshoot, body turn, weight shift, head pop/nod · OTS foreground head finally inside the frame (a v3 geometry bug) · conversation groups instead of line-ups · camera vocabulary beyond the push-in · new Italian alley set `vicolo` + living caffè (steam, neon, ticking clock) · orb-label decluttering, pen-writing notebook insert. **[docs/AUDIT_V6.md](AUDIT_V6.md)**
>
> Before → after (same frames of `it-demo`):
> ![before](preview/v6_before_grid.jpg)
> ![after](preview/v6_after_grid.jpg)
> ![vicolo showcase](preview/v6_vicolo_grid.jpg)

> **v2 (full-film audit).** The first audit sampled the film every 30 s; v2 scanned all 13:44 (313 cuts, colour/letterbox/audio stats), proved the v1 kit was ~45 % too bright, too thin-lined and too symmetric, and fixed the grade, ink weight and shot 1 accordingly. See **[docs/AUDIT_V2.md](AUDIT_V2.md)** · **[docs/ANALYSIS.md](ANALYSIS.md)** · updated **[SKILL.md](SKILL.md)**.
>
> ![v2](preview/v2_grid.jpg)

> **v3 (audit + pipeline).** v2 still could not make a *second* video and had never listened to the film. v3 transcribes the narration, proves the edit is **cut on the words** (70 % of cuts within ±0.2 s of a phrase boundary vs 18 % random), and adds an authoring layer: **`storyboard.json → Episode`** with framing recipes, lint, transcript→storyboard generator and a failing-capable palette gate. See **[docs/AUDIT_V3.md](AUDIT_V3.md)**.
>
> ![v3 demo episode](preview/episode_demo.jpg)

> **v4 (audit + acting + Bangla channel).** 16 reproduced bugs fixed (negative-seed wide eyes, texture leak, Bangla fonts, English-only STT, broken CI/ffmpeg/libs scripts …), a human **acting layer**, a **channel system** (`channels/*.json`) and a Bangla demo episode. See **[docs/AUDIT_V4.md](AUDIT_V4.md)** · **[docs/CHANNEL_STYLE.md](CHANNEL_STYLE.md)**.
>
> ![v4 Bangla episode](preview/v4_bn_grid.jpg)

> **v5 (Italian channel + audit).** 12 more bugs fixed (a documented-but-unimplemented gesture memory, a Bangla regex that could never match, identical handheld shake on every cut, "1 years", silent CI output …), plus a full **Italian** channel: `caffe` + `piazza` 3-D sets, Italian cast with coppola/baffi/grembiule/sciarpa, Italian hand gestures (mano a borsa, shrug, hand on heart), Italian STT + storyboard pack. See **[docs/AUDIT_V5.md](AUDIT_V5.md)**.
>
> ![v5 Italian episode](preview/v5_it_grid.jpg)

