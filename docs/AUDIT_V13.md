# AUDIT V13 — animator pass 13 (talking visemes · rim light · foot-plant walk · sit pose · no body intersections · enoteca · 6 faces)

Method: cloned the repo, rendered `Episode-it-v12` frames 54/225/465 and read them as an animator, read the character/acting/recipe code,
downloaded **Drive 1** (`FIXED STYLE.zip` = the user's own Bangla engine: IK rig, `validate.ts` with `bodies / feet / hands / props / facing / bubbles` checks)
and **Drive 2** (the 13:43 reference film, 1080p) and compared 10 reference frames (t = 20…760 s) with the render.
Same frames re-rendered after the fixes (before/after below). Reading of Drive 1: *source of discipline, not of pixels* (rule 19) — three of its
validators were ported as authoring-time rules (S1, W1/W2, L1).

![before](preview/v13_before_wide.jpg) ![after](preview/v13_after_wide.jpg)

## Found (M/R/W/P/S/L) and fixed
| # | What a viewer feels | Cause | Fix |
|---|---|---|---|
| M1 | Every talking mouth is the same black oval: a smiling person says "o", an angry one too; `wail/shout/grimace` are overwritten while talking | `talkOpen` branch drew one `ellipse(0,my+2,15,open)` for any emotion | `talkMouth()` — shape families (smile D-shape + teeth + tongue, smirk lopsided, sad down-turned, angry boxy teeth, shout, pout, round "o", flat) scaled by the jaw envelope |
| R1 | Characters look pasted on the set; the reference has a warm edge light from the lamps | `LightFx.rim` was a **dead field** since v9 (white halo removed, nothing replaced it) | warm *inner* rim: silhouette − silhouette shifted away from the light, `source-atop` ⇒ never outside the outline (rule 35 holds) |
| W1 | Feet skate | stride ±34 px (7 cm), fixed 9 rad/s whatever the speed; `recipes.ts` comment claimed "so feet do not slide" (false) | stride 54 px, phase = distance walked × 6.9 rad/m |
| W2 | Walking screen-left slides the feet the wrong way; lifted foot is 90° out of phase | direction ignored, lift used `sin` (swing is `cos`) | `walkDir` in `CharState`, lift = `max(0,cos)` |
| P1 | An empty bench with 8 people standing in a row in front of it; nobody ever sits (the reference bus is full of seated people) | no sit pose existed (only `y<0` hiding) | `ActorSpec.sit`: foreshortened thighs + knees + shins, sprite drops 64 px to seat height, shadows lifted back to the floor (self-found bug while building it); `seatOnBenches()` for `lungomare` |
| S1 | Heads inside other bodies (beanie in a yellow jacket, top hat in a bow-tie) | head Ø ≈ 0.62 m but extras were jittered ≥ 0.62 m apart with random depth | `declump()` — elliptical separation (0.72·scale × 0.5 m), principals never move, walkers skipped |
| L1 | `emo: "curious"` passes lint then crashes the renderer (`reading 'lid'` of undefined) — found in my own storyboard | lint knew env/cast/framing but not emotions | `storyboard-lint` checks `emo/emo2` against the `Emotion` union; verified it FAILS on the bad file and passes all 12 episodes |
| E1 | Enoteca back wall washed to a beige wall | glow sprite `s=7` | `s=3.6` (found on the first render) |

## Added
* **6 faces** (each: eyes/brows/mouth/FX + body motion + IT/EN cue + SFX): `passionate`, `offended`, `tipsy`, `pensive`, `flirty`, `nostalgic`.
* **Set `enoteca`** (candle-lit wine cellar): brick vault + arch beams, 3 bottle racks (~110 bottles), barrels, tasting counter, candle table, pendant bulbs with flicker, dust. Staging numbers + ambience registered.
* **Demo `Episode-it-v13`** (11 beats, 33.9 s, lint PASS: median 3.0 s, wide 18 %): `npm run stills:v13`.

![v13 a](preview/v13_sheetA.jpg) ![v13 b](preview/v13_sheetB.jpg) ![v13 c](preview/v13_sheetC.jpg)

## Honest limits / still open
1. "50×" is not a measurable quantity — what is proven here is 8 reproduced defects, each with a before/after still or a failing-then-passing gate.
2. Reference compared on **10 frames**, not the whole film; audio not re-listened; **no full mp4 rendered** (stills only); `qa:v13` palette gate **not run** for enoteca.
3. Light beards/moustaches still sit over the mouth on talking close-ups (the mouth reads small on `itFarista`) — v11 beard geometry, not touched.
4. `eyeroll` pupils looked divergent in one still, but code gives both eyes the same angle — **not confirmed, not changed**.
5. Walk phase is per distance but the legs still swing sideways (screen x); walking *toward* the lens has no foreshortened stride.
6. `sit` is front-view only (no 3/4 seated profile like the reference bus); only `lungomare` has bench seating.
7. No Bangla set ported from Drive 1; `bodies`-style validator exists only as an authoring pass (`declump`), not yet as a failing lint.
8. Process: the GitHub token was pasted in chat — rotate it. The clone's remote was reset to a clean URL (rule 11).
