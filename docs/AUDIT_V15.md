# AUDIT V15 — animator pass 15 (back-of-head OTS · opera stage `palco` · 5 faces · 8 cast · haughty/glow fixes)

Method: cloned the repo with the owner's token (remote reset to a clean URL straight away, rule 11), `npm ci`, `tsc` = 0 errors, rendered **Episode-it-v14** (8 stills),
pulled **Drive 2** (13:43 reference film, 1080p) and compared 6 reference frames (t = 40…700 s) with ours, re-checked **Drive 1** (user's Bangla engine zip, 63 files — discipline, not pixels).
Every item has a before/after still, a FaceLab cell or a gate that went PASS.

![before: v14 stills](preview/v15_before_v14.jpg)

## Found and fixed
| # | What a viewer feels | Cause | Fix |
|---|---|---|---|
| O1 | **Over-the-shoulder foreground is a pale ghost disc** looking *away* from the lens with a face on it — in the film the foreground head is the **back of a head**, dark, backlit | every OTS recipe (bus / generic Italian / cafeteria) placed the partner as a normal front-facing sprite, only turned by `lookX` | new `back` flag (`ActorSpec.back` → `CharState.back`): `drawBackOfHead()` = hair cap over the egg skull, crown **whorl** + radiating strands, shine arc, nape shadow (bald looks get a scalp), face/beard skipped, hats kept. All 3 OTS recipes set it. |
| O2 | the new back head was still bright and competed with the speaker | no tint on the foreground | `mateActor`: `back` ⇒ `tint '#8f88aa'` (a back-lit silhouette, as in the film) |
| H1 | `haughty` (first cut: `pout`) read as a tiny **"o"** = someone talking | pout = round lips | `smirk` + `slit` eyes + brow up 24 px + head tilt — FaceLab shows it as a distinct face |
| G2 | a **sun-like disc** floated behind the characters in the wide | ghost-light bulb glow 1.7 m + back-door glow 3.4 m | 0.8 m / 2.2 m |
| G3 | the poster shot of the reference film (one person in a **spotlight cone, dust in the air**) could not be staged in any of the 13 sets | no stage set | new set `palco` (below) |

![OTS before / after](preview/after_ots_cucina.jpg)
![OTS lungomare after](preview/after_ots_lungomare.jpg)

## Added
* **Set `palco`** (opera-house stage, `src/style/envs/italy8.tsx`): plank floor with spike-tape, velvet curtains (folded, gold fringe), lit back-door slit, 2 light battens with 12 bulbs,
  **3 followspot shafts + floor pools + point-lights**, grand piano (raised lid), prop crates + plaster bust, ghost light, swinging sandbag, 130 dust motes. AMBIENCE `hall`. Recipe staging verified inside the stage bounds; extras come from a backstage pool (never street people on a stage).
* **5 faces** (each own eyes/brows/mouth/FX + body motion + IT/EN cue + drift partner): `operatic`, `stagefright`, `moved`, `swoon`, `haughty` → 90+ faces.
* **8 cast**: `itSoprano`, `itTenore`, `itMaestro`, `itBallerina`, `itMacchinista`, `itCritico`, `itImpresario`, `itSuggeritrice`.
* **Demo `Episode-it-v15`** (12 beats, 33.6 s, lint PASS median 2.8 s, close/ots/two 83 %): `npm run stills:v15`, `npm run qa:v15`. **Palette gate: 12/12 PASS** (mean V 0.475, S 0.225).

![v15 stills A](preview/v15_after_a.jpg)
![v15 stills B](preview/v15_after_b.jpg)
![facelab sheet 3](preview/v15_facelab.png)

## What I compared with the reference (6 frames) and did NOT yet do
1. Reference palette is **cooler / more navy** with a **white rim light** on silhouettes; our Italian sets are warmer (gate passes, look differs). Not changed — needs a per-set measured grade pass.
2. The hero of the film has a **curl antenna** on the head + big sparkles; Italian cast don't carry that signature (only the new back-of-head whorl echoes it).
3. Reference has **notebook inserts with handwriting** every ~20–30 s: v15 demo has none (the insert engine exists, not used here).
4. Still only stills (no mp4, no audio listen). 12 of ~313 reference cuts compared in total across all passes.
5. `sit` is still front-view only; a back-of-head body (hoodie/zip) is still the front torso with a dark tint.
6. "50×" is not measurable; what is proven is above.
7. Process: the GitHub token was pasted in chat — **rotate it**; the push used a one-off URL.
