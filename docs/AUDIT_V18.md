# AUDIT v18 — animator pass #2 on `Episode-nico-7-giorni` (no full render was started)

Method: rendered real frames (`scripts/stills.mjs`, 960x540) of every set and framing, read them as an animator, found the cause in code, fixed,
re-rendered the same frame numbers. Sheets: `docs/preview/v18_before_sheet.jpg` -> `v18_after_sheet.jpg` (same frames 534 / 1469 / 2455 / 3360 / 4116 / 4879),
`v18_sets_after.jpg` (all 5 sets), `v18_faces_after.jpg`, `v18_bedroom_bath_after.jpg`.

| # | What you saw | Real cause (file) | Fix |
|---|---|---|---|
| 1 | **Nobody looks at anybody** in conversations | `perform/acting.ts` base gaze = `-0.4*side*who` -> pointed AWAY from the partner; `side` is a camera-drift flag, not the partner's screen side | new `eyeContact()` in `episode/recipes.ts`: screen direction to the partner is measured from the real camera + floor positions; body yaw 50 % + eyes 50 % toward them; listener holds the speaker's eyes, speaker thinks away at the start of a line then returns; glances down/away every 2-4 s. Skips explicit `gaze`, `hold`, `phone` beats |
| 2 | **Phone screen covers the hero's face** | `Episode.tsx` passed `side = b.side ?? 1` to the phone, `recipes.ts` placed the hero with `b.side ?? (i%2 ? 1 : -1)` -> on every even beat both were on the same side | same formula in both places |
| 3 | **Hero glued to the far left/right edge** | close shot offset 0.7 m (0.95 m with a phone) | 0.46 m / 0.66 m (hero at ~35 % / 30 % of the frame, the phone keeps its half) |
| 4 | **Round black outline round the lips when talking** | `talkMouth.finish()` stroked the open mouth with the 7 px face-ink; the default talk shape was an ellipse = a ring | lip line 4 px; default shape is a D (flat upper lip, round lower lip) that cycles wide <-> narrow (visemes) |
| 5 | **Jittering characters** | line boil re-rolled noise every 2nd frame (15 fps) at 1.4-2.4 px/vertex; extras redrawn every 3rd frame (10 fps); handheld camera had 3 Hz micro-jitter layers | boil = slow continuous drift <= 0.8 px; extras redrawn every frame; fast handheld layers cut to 25 % and 1.5-1.9 Hz |
| 6 | **Robotic: frozen skull + flapping mouth** | head had no motion while talking | speech sway (rotation + drift, two incommensurate frequencies) on top of the nod already driven by the speech envelope |
| 7 | **Transformation too weak** | before/after only differed by a hair swoop | new `Look.jaw / brow / puffy`, new hair `shaggy` (big heavy mop over ears + forehead) and `crop` (tapered sides, high hairline, textured quiff). Before = soft round face, under-eye bags, thin brows, lots of hair. After = narrower cheeks, longer squarer chin, jaw + cheekbone contour with highlight, brows x1.4, much less hair |
| 8 | Bare rooms (blank walls, blank bathroom wall, empty hall) | sets were boxes | `style/envs/italianDecor.tsx`: aula (lavagna with Dante + maths, crocifisso, tricolore, Presidente portrait, tavola periodica, Colosseo print, cattedra, plants), corridoio (fluorescent strips, trophy case, Liceo Galilei plaque, Vitruvian Man, benches, flag), camera (Vespa poster, Italy map, football scarf, guitar, shelf with moka + vinyl, rug), bagno (bidet + toilet, scaldasalviette, washing machine, products shelf, frosted window, mat), festa (neon SALUTE!, tricolore bunting + balloons, disco ball, speakers + DJ table, buffet with pizza boxes + Aperol, magenta/violet accent lights) |
| 9 | Milky white-out over the right third of every bedroom wide | door spill plane x0.9 + 1.9 m glow + 4-intensity point light | plane x0.32, glow 0.45, light 2.4 |

## Still open (honest list — art direction / bigger work)
* Characters are billboards (2-D sprites in a 3-D set). They can still be cut by a desk/sofa in front of them (that is correct for seated shots) but a sprite has no volume, so
  a standing hero right next to a wall can look "pasted". A real fix = per-set walkable-area clamp + contact-shadow decals; not done in this pass.
* Wide shots: two people still stand in a row (blocking), only their eyes/bodies now turn toward each other.
* Bedroom: the sleeping hero is a small upright sprite on the bed (no lying pose). A bright round glow lower right of the wide is the bedside-lamp bloom.
* I could not open your Drive screenshots from here (Google blocks anonymous file download) — the 17 flaws were found from the render itself + your list.
* Not rendered as a film (as you asked). Re-check with `npm run stills:nico` and compare to the v18 sheets.

## Double-check checklist for your agent
1. `npx tsc --noEmit` and `npm run check`.
2. `npm run stills:nico` -> compare frames 534, 1469, 2455, 3360, 4116, 4879, 4363, 8579 with `docs/preview/v18_after_*.jpg`.
3. Dialogue beat (e.g. f5945, f7891): both pairs of eyes aim at each other; mouth has no thick ring.
4. Phone beat (e.g. f12099): phone on the side opposite the hero, face free.
5. Nico before (f1469) = big hair + soft round face; Nico after (f4879) = short hair, sharp jaw.
