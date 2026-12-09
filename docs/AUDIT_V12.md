# AUDIT V12 — animator pass 12 (expression bugs · FaceLab · 8 faces · 9 cast · set `lungomare`)

Method: (1) rendered the v11 demo at frame 170 and read it as an animator; (2) built **FaceLab** (`Composition id="FaceLab"`) = every face on one
contact sheet, big cells, so aliases / clipped FX / mismatched eyes show up in one look (`npm run facelab`); (3) code read of the face/eye/FX
section of `characterCanvas.ts`; (4) downloaded Drive 2 (the reference film, 13:43, 1080p VP9) and compared 9 frames
(t = 35/60/110/150/200/300/380/480/560 s). **Honesty note:** 9 reference frames were compared, not the whole film (iron rule 1 was not repeated in
this pass); no full mp4 was rendered (stills only); audio was not re-listened. Drive 1 = the user's own Bangla engine (zip of source, same as v4) —
source of discipline only.

## Found (F) and fixed

| # | What a viewer feels | Cause | Fix |
|---|---|---|---|
| F1 | One eye is a black bead with a sparkle, the other a hollow WHITE ring (hungry, excited, dreamy, starstruck — "one eye is broken") | `star` eye branch left `ctx.fillStyle='#fff'`; the second eye of the same face started with a WHITE fill | branch resets `fillStyle = INK` first; bigger bead (19×23), violet iris ring, crisp sparkle + 2 catch-lights |
| F2 | Pink dots on forehead / hair / nose of a dreamy face look like pimples or dirt | `petals` FX drew 6 petals across the head area (x ∈ head) | petals now fall BESIDE the head (|dx| ≥ HR+18), bigger (15×8) with a 4 px ink line |
| F3 | smirk / sly / smug are the same face; sly+smug could never be told apart | identical eyes + mouth, only lid differed | `sly` = sideways glance (`eyes:'side'`), `smug` = glint in the eyes |
| F4 | On a 3/4 turned head the eyes move but the mouth stays glued to the centre line (sticker on a head) | mouth + moustache drawn without the turn offset | mouth/moustache translate by `lk*7` |
| F5 | Terrazza (open air rooftop) played the indoor "room" tone | `AMBIENCE` had no key for `terrazza` → default `'room'` | `terrazza: 'piazza'`, `lungomare: 'water'` |
| F6 | There was no way to see the whole vocabulary at once, so F1/F3 hid for 4 versions | — | `FaceLab` composition + `npm run facelab` (stills of every face) |
| F7 | Vocabulary gaps: no eye-roll, panic, awe-struck-with-stars, cringe, mischief, freezing, heroic, bliss | — | 8 faces: `eyeroll` (pupil circles once in 0.9 s) · `panic` · `starstruck` · `cringe` · `mischief` · `freezing` · `heroic` · `blissful`; each with body motion (`motion.ts`), IT/EN cue (`acting.ts`), drift partner, SFX sting |
| F8 | Camera in the new set hid the boats and lighthouse behind the sea wall (found on first render) | wide cam y 1.9 | wide cam y 2.7, look-at lowered, boats moved to z −5…−11, lighthouse to z −22 |
| F9 | A naming clash: `itVigile` and `itPescatore` already existed — the new looks silently overwrote them | object-literal duplicate keys | caught by `tsc` (TS1117); new looks are `itVigileUrbano`, `itPescatoreVecchio`. Rule 53 |

## Added
* **Set `lungomare`** (blue-hour sea promenade): gradient sky + moon, sea with flickering moon-path, headland with lit village, **lighthouse with a sweeping beam**,
  3 boats bobbing/rolling on the swell, umbrella pines (swaying), 3 lamp posts, swaying festoon of bulbs, bench, bollards, seagulls, spray. Palette gate: 15/15 PASS (mean V 0.41 S 0.31).
* **Cast (9):** itPescatoreVecchio, itFarista (lighthouse keeper), itPittrice, itViolinista, itNuotatrice, itVigileUrbano, itAdolescente, itFotografa, itSindaco.
* **Demo:** `episodes/it-v12.json` (15 beats, 42 s) — every new face, 9 cast, one set; `npm run stills:v12`, `npm run qa:v12`.

## Still open (not fixed — be honest)
1. Wide shots still read as "a group standing in a row" at 8 extras; v11 rule 50 says ≤ 5 extras — `lungomare` wide is at the 20 % wide limit.
2. Beret is wider than the head (itPittrice / itPittore). Hat scale should derive from head width.
3. Whole-film watch + audio re-listen not repeated; no full render (CI only).
4. Bangla channel `night-toon` got the new faces/motion but no Bangla set from Drive 1 was ported (only discipline).
