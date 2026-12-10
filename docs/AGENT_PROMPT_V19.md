# PASTE THIS INTO YOUR CODING AGENT  (v19 — close the gap to the competitor film)

You are a senior 2.5D animator + Remotion/three.js engineer. Work in the repo `gdboy8777-source/toon25d-nico-7-giorni`.

## 0. Read first (in this order, do not skip)
1. `docs/AUDIT_V19_COMPETITOR.md`  — the full audit: what is wrong, root cause file/line, fix, acceptance test.
2. Look at **every picture** in `docs/audit_v19/` : `cmp_01…cmp_07` (left = competitor, right = this repo), `competitor_sheets/*` (the whole 13-minute competitor film, 9 frames per sheet), `ref_frames/*`, `ref_every10s/*` (82 reference frames, one per 10 s).
3. `SKILL.md`, `docs/STYLE_BIBLE.md` (older notes; where they conflict with the v19 audit, **v19 wins**).
Do not claim anything is "fixed" unless you rendered the frame and looked at it.

## 1. Setup (known to work on a 2-core / 2 GB Linux box)
```bash
npm install
source scripts/setup-linux-libs.sh            # exports LD_LIBRARY_PATH for Chrome (needs libnss3/libnspr4)
export LD_LIBRARY_PATH=/tmp/libs/ex/usr/lib/x86_64-linux-gnu
pip install pillow numpy
# ~15 s per still at --scale=0.5 (swangle). Always run stills in ONE node process so the bundle is built once:
node scripts/stills.mjs 65 249 534 1389 1468 1938 2073 2262 2454 2573 2820 4270 5361 13118 14806 14873 --comp=Episode-nico-7-giorni --scale=0.5
node scripts/stills.mjs 5570 5571 5572 5573 5574 5575 5576 5577 5578 5579 5580 5581 5582 5583 5584 5585 5586 5587 5588 5589 5590 5591 5592 5593 --comp=Episode-nico-7-giorni --scale=0.4
python3 scripts/audit-measure.py --repo 'out/stills/Episode-nico-7-giorni_f[0-9]*.png' --seq 5570 5593
```
(The 16 key frames = one beat for each environment×framing pair in `episodes/nico-7-giorni.json`; the stills land in `out/stills/`.
If a beat moves after you edit the storyboard, pick the new beat that has the same env+framing.)

## 2. Goal
Make the film **look like the competitor film in craft** (mood, density, camera, inserts, acting) while keeping its own Italian story/sets. Do **not** copy characters or story; copy the *visual language*: cold violet-grey dusk, warm only from practical lights, minimal faces, thick uniform ink + soft pale halo, dense out-of-focus crowds, glossy floors with light shafts, hands that hold things, object inserts, mostly static camera with occasional bell-shaped moves.

## 3. Work packages (do them in this order; commit after each; each has an acceptance test)

### P0-1 Colour script  (`src/style/envs/*.tsx`, `src/style/tod.ts`, `channels/italiano.json`)
* Replace ochre walls `#ead4a0` / green dado `#5f9a84` (liceo.tsx lines 88, 175) with a grey-violet palette (walls `#4a4c62–#6a6b82`, dado `#3b4a5c`, floor `#5b5a6e`). Warm colour only from practical lights (orb / lamp / exit sign / window).
* Day grade: remove `exposure ×1.5` and the warm tint in `tod.ts`; use the same palette lifted ~15 %, saturation ×0.8.
* **Accept:** `python3 scripts/audit-measure.py …` prints PASS for all 4 metrics (warm ≤ 10 %, cool 18–45 %, green ≤ 4 %, V 0.28–0.40). Baseline was warm 23.5 %, cool 12.8 %, V 0.42.

### P0-2 Crowd & scale  (`src/episode/epshot.ts:119`, `src/episode/recipes.ts crowdAt`)
* Wide/two shots: ≥ 12 visible heads; classroom/cafeteria wide ≥ 30; party ≥ 40; corridor = walkers in both directions + groups at lockers. Use cheap sprites (`res:0.3`) and 3 depth bands so DOF turns them into bokeh.
* Add one stadium-scale shot (300+ billboards as instanced meshes) for the "whole school" beat.
* **Accept:** count heads in the rendered wide stills (write the count in the commit message).

### P0-3 Camera variants  (`src/episode/epshot.ts`, `src/style/camera.ts`)
* The close-up recipe is a single move (3.1 m, fov 27, push 0.5 m/4 s, handheld 0.5) used for 199 beats. Add 8 variants (low angle, high angle, over-shoulder, profile, extreme close, locked static, pull-out, dutch). Pick by seed; lint forbids two identical neighbours and any variant > 25 %.
* Add a `motion: 'hold'|'push'|'pull'|'drift'` field. ≥ 35 % of shots are `hold` (handheld ≤ 0.08). Pushes use cubic in-out with a 0.3 s lead-in. Whip transition ≤ 10 % of cuts.
* **Accept:** `npm run check` prints the variant histogram; sequence diff (see `--seq`) shows hold shots with mean |Δ| < 0.5.

### P0-4 Insert shots  (`src/episode/screens.tsx`, new `src/style/envs/inserts.tsx`)
* New beat type `insert` that renders an *object in 3D*: top-down hands holding a phone (readable UI), notebook page with handwriting, pen writing, wrist-watch, instrument case, TV/board with a mini scene or bar chart, window-reflection. Hands = mitten + thumb with 5 poses.
* ≥ 20 inserts in the film, roughly one every 30 s. Use `channels/italiano.json insertEverySec` (currently 40 and unused) and make the lint enforce it.
* **Accept:** compare your insert still with `docs/audit_v19/cmp_05_insert_prop_shot.jpg`.

### P1-5 Minimal faces  (`src/style/characterCanvas.ts`)
* Add `styleMode:'minimal'` as default: eyes solid ellipse, ONE brow line, ONE mouth stroke/D shape. No blush, no lashes (except a 2 px outer tick for `female`), no nose, no under-eye bags, no cheek contour unless an extreme close-up.
* Fix visible bugs: grey cheek "scar" on Nico-before (f1468), purple tick marks across Nico's forehead (f249), nose hook on 3/4 turns, ahoge drawn as a thin wire behind the head → attach at the crown, thicker, looped.
* ≥ 4 mouth visemes; two speakers must not share the same viseme sequence.
* **Accept:** your close-up next to `cmp_06_close_character.jpg` looks like the same language.

### P1-6 Donut neck  (`characterCanvas.ts:951-960`)
* Replace the outlined full ellipse `circlePts(HX, nb-6, 66, 21, 26)` with a back-collar half-ellipse + front V; no closed ring outline under the chin.
* **Accept:** f2262, f5361, f5570–5593 show no hollow ring.

### P1-7 Body acting  (`src/perform/acting.ts`, `src/episode/recipes.ts`, `src/style/motion.ts`)
* Every speaking beat gets a gesture or held prop (hand on hip, crossed arms, phone/coffee/book, check watch, tuck hair). Today gestures are on 6/266 beats.
* Weight shift every 1.5–3 s (dx ±0.02 m, torso rz ±0.02), head tilt 3–8° toward the partner on questions, head lags body by ~3 frames (overlap).
* **Accept:** gesture/prop on ≥ 70 % of dialogue beats; `cmp_07_two_shot.jpg` pair no longer looks like two statues.

### P1-8 Lighting  (`src/style/Stage.tsx`, `Post.tsx`, `envs/*`)
* Per set: cool window key + floor light shafts, ONE named warm practical with bloom, glossy floor reflection (planar or mirrored blurred sprite), characters get a thick dark ink line + soft pale outer halo (not an orange rim).

### P2 Polish
* Framing fixes: foreground OTS head must not be cut by the frame edge; seated hero must show neck/shoulders above the desk; remove the green glow blob in the classroom wide (f1389); keep fov ≥ 24 on wides.

### P3 Process
* Add `audit-measure.py` to `.github/workflows/stills.yml` and fail the job on FAIL.
* Add a CI job that renders a **540p preview film in shards** (8 × ~2.5 k frames) so the motion can be reviewed with sound.
* Move changelog text out of `README.md` into `docs/CHANGELOG.md`.

## 4. Rules
* After every package: re-render the 16 key frames + the 24-frame sequence, run `audit-measure.py`, and save before/after pairs as `docs/audit_v19/after_<package>_<frame>.jpg`.
* Never mark a package done if its acceptance test is not satisfied; list what is still open at the end of `docs/AUDIT_V19_COMPETITOR.md` under "Status".
* Don't weaken the lint or the gate to make them pass. Don't commit tokens/secrets. Keep `npm run tsc` and `npm run check` green.
* Final answer must contain: the metrics table (before → after), the list of changed files, and what remains.
