# AUDIT V11 — animator pass 11 (character construction · set richness · crowd staging)

Method: baseline stills of `it-v10` (frames 130, 260) side by side with 4 frames of the reference film (t = 60/200/400/600 s), then a code read of
`characterCanvas.ts` (head / neck / hair / feet / brows). **Honesty note:** only 4 reference frames and 2 baseline stills were compared in this pass —
the whole-film watch (iron rule 1) was NOT repeated; the findings below are construction defects visible in a direct frame comparison.
Drive 1 is the user's own Bangla engine (zip of source, same as v4) → source of discipline only; Drive 2 = the reference film (13:43, 1080p) → source of pixels.

## Found (F) and fixed

| # | Defect (what a viewer feels) | Cause | Fix |
|---|---|---|---|
| F1 | Heads read as compass circles / "pin heads"; reference heads are egg-shaped with a jaw | `circlePts(HX,HY,HR,HR-2)` | `eggPts`: upper half unchanged (hair/hat geometry stays valid), lower half narrows 15 % and drops 13 px into a chin |
| F2 | Neck = flat rectangle box laid ON TOP of the collar (cheap, 'robot') | single `polyPts` rectangle | tapered neck flaring into the trapezius, gradient, chin cast-shadow, collar ring (hoodie/sweater/shirt), rib lines on sweaters |
| F3 | Hair = one flat cap (only 'long' had strand lines) | `finishHair` filled + stroked only | `hairDetail`: clipped strand lines that follow the skull + anime shine band; every hair type except hijab/curl |
| F4 | Feet = white ellipse blobs for everyone | `circlePts(...,'#f3f1fb')` | sneaker: upper, toe cap, white sole, laces; colour from a stable per-look hash (same character = same shoes) |
| F5 | Brows = uniform 7 px wire, no taper | `lineWidth=7` stroke | lens-shaped tapered brow (thicker for male, finer for female) |
| F6 | Beard = thin strap that reads as a surgical mask on a white beard | 8-point band | full sideburn→chin mass on the new jaw; light beards wrap the mouth, dark stubble keeps a mouth window (ink mouth stays readable) |
| F7 | (new set) skyline invisible: sky + skyline fully swallowed by scene fog (distance 24–47 m > fog far 46 m → flat purple wall) | `meshBasicMaterial` is fogged by default | layers use `fog={false}`, set fog far 120 |
| F8 | Wide = line-up of 12 people at ~one depth, 3 clones of chef/beret hats | `bg(9)` → 4 groups at z −1…−3 | terrazza wide uses `bg(5)`, group centres staggered z +0.9 … −3.9 |
| F9 | Table cloth blown red, giant sun disc, black pergola beam hiding the top of the frame | light/colour/scale choices | cloth desaturated, point light halved, sun 2.6 m + 22 m glow, beam lighter and thinner |
| F10 | Two golden-hour stills FAILED the palette gate (V 0.541 > 0.53) | exposure 0.8 | exposure 0.7 → V 0.514, 13 / 13 PASS |

## Added
* **Set `terrazza`** (`src/style/envs/italy4.tsx`): rooftop at golden dusk — 3-layer skyline with campanile/dome/tiles/lit windows (parallax), sunset sky + sun, balustrade, pergola with 2 swaying bulb strings (22 bulbs), swinging laundry line, 3 lemon trees (leaf sway), table with candle flicker / wine / glasses, 2 chairs, 2 pigeons + cat, 5 swallows crossing, pollen. Recipes: `ov` staging numbers in `recipes.ts` (camera inside the set, rule 21); keyword pack `terrazza|tramonto|tetto|aperitivo|bucato|limoni…` in `storyboard-from-transcript.mjs`.
* **7 cast looks**: `itSommelier itChitarrista itLavandaia itRagazzaOcchiali itSposo itCapitano itNipotinaLimoni` (child size 0.74).
* **Demo `episodes/it-v11.json`**: 13 beats / 39.4 s, 24 distinct feelings, close/ots/two 84 %, wide 15 %. Stills: `npm run stills:v11` → `npm run qa:v11` (13 / 13 PASS, mean V 0.47, S 0.25).

## Still open (honest list)
1. Video not rendered in this pass (CI chunk render still the plan, SKILL §9).
2. Hijab and `curl` hair have no strand detail; `curl` has no hair mass at all (tuft only).
3. Profile / back-of-head sprites, seated torso poses (SKILL §8 backlog).
4. Crowd extras still draw from one shared pool → occasional hat repeats in the background; add a per-beat unique-hat constraint.
5. No whole-film re-watch; run `analyze-video.sh` again before v12.
