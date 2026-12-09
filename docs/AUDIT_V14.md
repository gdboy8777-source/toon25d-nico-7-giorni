# AUDIT V14 — animator pass 14 (blocking · occlusion · beard/mustache · eye-roll · home set `cucina` · 8 faces · 9 cast · palette gate)

Method: cloned the repo with the owner's token, installed deps, **rendered `Episode-it-v13`** (frames 40/230/420/610) and read the frames as an animator,
pulled **Drive 2** (the 13:43 reference film) and compared 10 reference frames (t = 25…760 s, `preview/v14_ref_frames_a/b.jpg`) and re-read **Drive 1**
(user's Bangla engine, `validate.ts` = `bodies/feet/hands/props/facing/bubbles`) as *discipline, not pixels*. Every fix below has a before/after still or a gate that went FAIL → PASS.

![before (v13)](preview/v14_before_v13.jpg)

## Found and fixed
| # | What a viewer feels | Cause | Fix |
|---|---|---|---|
| B1 | A fisherman's beard looks like a **face-mask** and the mouth floats above it | v11 light-beard branch put the beard's top edge at y 306-312, *through* the mouth (y≈322) | light beards now keep the mouth window (`ty=[330,342,346,342,330]`) |
| B2 | Moustache covers every open vowel (`itSindaco`, `itFarista` …) | moustache bottom y 66 vs mouth y 72 | lifted 9 px onto the lip line |
| A1 | `eyeroll` ends with the pupil parked at the **right edge** (doc said "stays high") | end angle `0.62π+1.38π = 2π` | `0.75π → 1.75π`, smoothstep: down-left → left → **up**, rests up-right (was open item #4 in v13: now *confirmed and fixed*) |
| B3 | Every **wide** shot = two statues placed on a spot | principals were static in `wide` | principals **walk in from opposite sides and meet** (foot-plant walk), only when the beat ≥ 2.4 s |
| B4 | Extras at z≈2.4 become giant blurry blobs **in front of the hero** (OTS frame half covered by a blue-beanie stranger, top-hat extra over the lead in the wide) | extras were placed anywhere, `declump` only separates in x | `clearFront()` — non-wide: extras ≥ 0.8 m behind the nearest principal; wide: never in front of a principal's x-band |
| S2 | A **home kitchen with 9 strangers** and walkers | generic `bg(9)` + `ambient` | home set: one family group (≤ 2), no passers-by |
| C1 | Child with a red **earmuff** (it was the balloon prop at head height) | `prop:'balloon'` is drawn beside the head | removed from `itBambina` |
| G1 | `cucina` first cut **failed the palette gate** (V 0.60-0.67 vs film ≤ 0.53) and one enoteca close-up S 0.40 (max 0.38) | grade/light too bright & saturated | cucina exposure 0.60 / sat 0.62 / darker wall; enoteca sat 0.86 → 0.70. Gate: **5/5 PASS** |

![beard + moustache after](preview/v14_after_beard_mustache.jpg)

## Added
* **Set `cucina`** (nonna's home kitchen): checker-tile floor, red-checked table (bread, ragù bowl, wine jug), stove with two *steaming* pots, hanging copper pots + garlic/chilli strings that **sway**, jar shelves, mint fridge, morning window with real directional **daylight key** (first set lit from the side by a window, not by a bulb), dust motes. First *home* set — all earlier ones were public places.
* **8 faces** (each: eyes/brows/mouth/FX + whole-body motion + IT/EN cue + SFX): `chefkiss`, `scandalized`, `triumphant`, `skeptical`, `sheepish`, `wistful` (smiling *and* wet-eyed), `grumpy`, `ecstatic` → 85+ faces total.
* **9 cast**: `itNonnaCuoca`, `itChefStellato`, `itBambina`, `itVedova`, `itSuoraMadre`, `itDonPeppe`, `itBikerBarbuto`, `itTuristaHawaii`, `itSarta` (4 names collided with v13 cast — caught by tsc, renamed).
* **Demo `Episode-it-v14`** (12 beats, 33.8 s, 4 sets, lint PASS, median 2.8 s): `npm run stills:v14`, `npm run qa:v14`.

![cucina](preview/v14_cucina.jpg)
![cast + faces](preview/v14_cast_faces.jpg)
![facelab](preview/v14_facelab.png)

## Honest limits / still open
1. "50×" is not measurable; what is proven: 9 reproduced defects with before/after stills or a failing→passing gate.
2. Stills only (no mp4 rendered, no audio re-listen). Palette gate run on 5 v14 stills, not the whole film.
3. After B1 a light beard reads as a **thin chin band** (mouth readable but the beard has less mass) — needs a proper moustache+chin-tuft geometry.
4. Only 10 of the reference's 313 cuts compared. `hands`/`props` validators from Drive 1 still not ported as failing lint (only authoring-time rules: `declump`, `clearFront`).
5. `sit` is still front-view only; walking toward the lens still has no foreshortened stride; entrance walk is only for the generic Italian `wide` recipe (not the cafeteria/hallway).
6. Process: the GitHub token was pasted in chat (twice now) — **rotate it**; the push used a one-off URL, the clone's remote stores no secret.
