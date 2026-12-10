# AUDIT v17 — animator pass on `Episode-nico-7-giorni` (no full render was started)

Method: rendered 45 real frames of the film (`scripts/stills.mjs`, 960x540) across all 6 sets and every framing, read them as an animator,
fixed what was wrong, re-rendered the same frame numbers and compared. Before/after: `docs/preview/v17_before_*.jpg` / `v17_after_*.jpg`.

| # | Defect seen on the frame | Cause | Fix |
|---|---|---|---|
| A1 | Pink/white blown-out streaks across the ceiling of every party wide (f65, f534) | `casa_matteo_party` ceiling `#cbc2d6` with 4 point lights 0.6 m below it + bloom 0.7 | ceiling `#7b6e88`, bloom 0.5, exposure 0.74 |
| A2 | Same white-out at the top of every bathroom mirror shot (f4363) | white ceiling, lamps 0.25 m under it, bulb glow 0.9 | ceiling `#8a91a4`, lamps y 2.35 -> 1.95 and weaker, glow 0.45 |
| B1 | Orange/tan sliver outside or inside the black ink line (hair, ear, jaw) | v16 rim strip (4.5 px) still straddled the ~14 px ink stroke | rim moved inside + **blurred** (soft inner glow, alpha <= .42). A first attempt (hard 7 px strip) produced stripes on legs/sleeves - caught on the re-render and replaced |
| C1 | Wide shots look like a tilt-shift toy; extras are colour mush (classroom f1390, corridor f5269) | wide `dof: 12` | wide `dof: 5` |
| C2 | Close/two/OTS backgrounds unreadable (f2263) | `dof` 44 / 28 / 42 | 34 / 20 / 34 |
| D1 | Background groups = ruler-straight row of identical statues | `groupsAt` placed members on one z with +-0.35 jitter | 2-person groups staggered +-0.2 m in depth, 3-person groups form a triangle, scale 0.92-1.10 |
| E1 | Phone overlay clips the hero's head (f1004) | camera offset 0.7 m, phone 820 px at 150 px from the edge | offset 0.95 m with a screen, phone 760 px at 90 px |
| E2 | `@sofia.r` and bottom UI of the phone-video window cut by the letterbox (f646) | window 1040 px > 1080 - 2 x 6.5 % | 920 px; dim around it 0.84 -> 0.62 |
| F1 | Bedroom wall behind the hero = blank purple rectangle; hero sits in a black slab (f2573, f2820) | no props on the back wall, duvet `#4b4f86`, exposure 1.6 | 3 posters, shelf + books, 11 fairy lights, duvet `#6b70b4`, exposure 1.7, saturation 0.6 |

## Still open (art direction, not bugs)
* Mirror shot (f4363): a soft lamp reflection remains at the top of the mirror — intentional light source, much weaker than before.
* Party wide: one extra can be cropped by the right frame edge (group at x 4.2). Move that group to 3.6 if it annoys you.
* `validate` prints "beat is 0.46 s ... will be stretched" for the 3-2-1 countdown beats. Only a warning (nothing is stretched), the cuts follow the narration.
* 20 "identical framing+env+subject (jump cut)" lint warnings in beats 254-265 (library of pickup shots) — check in the cut.

## Double-check checklist (for your agent)
1. `npm run stills:nico` and compare with `docs/preview/v17_after_*.jpg`.
2. Frames 65 / 534 (party), 1390 (classroom wide), 2573 / 2820 (bedroom), 4363 (bathroom), 5269 (corridor wide), 646 / 1004 (phone UI).
3. Zoom a head 3x: black contour unbroken, no tan sliver, no stripes on limbs.
