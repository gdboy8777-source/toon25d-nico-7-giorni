# AUDIT v10 — "animator's pass: real hands · alive faces · feelings on the cut · tear ribbons · time of day · contact shadows · 12 more cast"

Method (rule 20): rendered 14 stills of `Episode-it-v9` (before), read every frame like an animator, wrote the findings, fixed them, re-rendered `Episode-it-v10` (after).
Before/after sheets: `docs/preview/v10_before_A.jpg`, `v10_before_B.jpg`, `v10_after_*.jpg`.

| # | Finding (by looking at stills) | Root cause (code) | Fix (v10) |
|---|---|---|---|
| H1 | **Hands are blobs.** The raised arm (wave, point, fist, purse) ends in a rounded stub — no fingers, no wrist, no pose | `characterCanvas.ts` drew every hand as `circlePts(26×27)` + a thumb circle | `drawHand()`: palm + 4 fingers + thumb, rotated along the forearm, 6 poses (`open flat fist point relaxed pinch`) picked from the gesture (`HAND_OF`), prop in hand = fist, finger sway, knuckle crease, inked as one silhouette |
| F1 | **Everyone looks bored / asleep.** Listeners and extras have heavy half-lids and a flat mouth | `neutral` = lid 0.8; the lid line was drawn at `cy - eh + 3`, i.e. pinned to the top of the bead; 3 of 11 background faces were neutral/bored | lid line now floats above an open bead (`lidOpen`); `neutral` = lid .96/brow −2; 3 new faces `attentive` `curious` `amused`; idle default = `attentive`; BG pool re-weighted (1 in 12 bored) |
| F2 | The "happy" speaker looked condescending (heavy lashes + lid + brows) | same lid bug + female lash strokes sat on the pinned lid | fixed by F1 (lid gap), brows relaxed in `neutral` |
| F3 | **"Cheeky" / "kiss" are blank when the cut lands.** Every beat began with 0.35–0.65 s of neutral | `acting.ts`: `faceKeys = [[0,'neutral'],[onset,target]]` for the speaker too | speaker: `onset = 0` (feeling from frame 0); listener keeps a reaction delay but from `attentive`, not `neutral` |
| T1 | **Tears are blue glass bars** (sob / cry): flat-bottomed rectangles | `streams` drew a polygon with `lineTo` straight edges | `tearStream()`: sampled centre line that bulges along the cheek, strong taper, wobble, gradient with fading tail, gloss streak, travelling glints, splash droplets; `cry` gets thin ribbons + a running bead |
| L1 | **"Buongiorno" at night.** All sets are baked at dusk (lamps lit) | no time-of-day concept | `beat.tod` (`day golden dusk night`) → `src/style/tod.ts` multiplies the set's own grade + light (palette gate still valid) |
| L2 | Characters float: one round blob shadow | `Actor.tsx` | directional cast shadow stretched away from `light.lightDir` + dark contact core under the feet |
| S1 | Wide: both principals stand side by side on the same z-row (open since v9) | `recipes.ts` wide | principals on a diagonal: z −0.2/−2.0 (vicolo) and −1.1/−2.8, x ±0.95 |
| C1 | Cast looked like clones: same skin, same silhouette | 35 looks, one skin colour | +12 looks (pescatore, barbiere, DJ, cuoca, architetto, fiorista, skater, vecchina, tassista, scooter-girl, nerd-bimbo, nonno-piccione) with subtle warm skin tints (`look.skin`); faces stay pale-ink |
| P1 | Housekeeping: `package.json` said 8.0.0 at v9; `check` did not cover the newest episode | — | 10.0.0; `check`, `stills:v10`, `qa:v10` |

## Still open (honest)
* Head is always a circle (hair / hats are built on the arc) — a head-shape field needs every hat and hairstyle re-fit.
* `tod: day` re-grades the dusk geometry; a real daytime sky texture + no lit lamps per set is the next step.
* Hands have no per-finger animation beyond sway (no individual curl for beckon).
* Split cuts are still on word boundaries, not true pauses.
* I could not watch the two Drive videos (no video access in this environment); the art-style rules (thick dark ink, pale faces, inked world, DOF) were taken from `docs/ANALYSIS.md` and the earlier audits.

## Try it
```bash
npm ci && npx remotion studio          # Episode-it-v10
npm run check                          # tsc + all storyboard lints
npm run stills:v10 && npm run qa:v10   # stills + palette gate
```
