# Channel style — "night-toon" (new Bangla channel)

## The rule
**Art style + animation = the reference film** (2-D hand-inked pale characters standing in real 3-D lit sets, real lens: DOF, bloom, grain, 6.5 % letterbox, dim violet-grey grade V .38 / S .21, hard cuts on narration phrases, slow push-ins).
**Do not re-use the look of the old Bangla "ছায়া-কাট" engine** (flat shadow-cut scenes, flat scene cards, speech bubbles, lungi/panjabi flat sprites). Its *ideas* are kept; its *pixels* are not.

## Keep list (ported from the Bangla Studio, in `src/perform/`)
| Idea in the Studio | Where it lives now |
|---|---|
| gesture chosen by meaning + emotion + personality, never twice in a row, stillness is acting | `act()` gestures, `PERSONALITIES` |
| listener micro-reactions at phrase end | `react` / `react2`, nod/tilt/shake/gasp |
| deterministic seeds → same story, same frames | all generators seeded by `hash(look:seed:role)` |
| validators that can fail with severity | `validateStoryboard`, `storyboard-lint.mjs`, `palette.mjs`, CI `check` |
| Bangla-first type, Bangla numerals/digits regex | `FONT_BN`, `FONT_HAND_BN`, `num()`, `inferEmotion()` |
| stories as data (roles + beats) | `episodes/*.json` (beats carry cast, emo, framing) |

## Don't-copy list
flat 2-D scene backgrounds · speech-bubble dialogue as the main device · uniform flat-colour outfits without ink outline · camera as 2-D pan/zoom only.

## Acting vocabulary (author these, not frames)
| Field | Values | Effect |
|---|---|---|
| `emo` / `emo2` | neutral happy smug shy worried surprised sad bored laugh sleepy sing sly | face arc: neutral → target after a 0.25–0.7 s reaction, second micro-expression on long beats |
| `gaze` | partner camera away down | glance shot (eyes saccade in ≈ 4 frames, blink on the move) |
| `react` / `react2` | nod shake gasp tilt | head language near the end of the phrase |
| `gesture` | rest wave cross hold point hip up | overrides the automatic, meaning-based pick |
| `speaker` | 0 or 1 | that cast member talks (jaw follows a Bangla/English syllable envelope). Narrated films: leave empty — the reference has silent actors |
| `orb:"cont"` | — | timer keeps ticking across the cut |

## New channel in 3 steps
1. `cp channels/night-toon.json channels/<id>.json`, edit numbers (language, numerals, grammar, grade band).
2. In the storyboard: `"channel":"<id>"`.
3. `node scripts/storyboard-lint.mjs episodes/x.json && node scripts/stills.mjs … && node scripts/palette.mjs out/stills/*.png` — lint and palette read the same json as the renderer.

## Bangla production path
```bash
python3 scripts/transcribe.py narration.mp3 analysis --lang bn --model medium     # phrase timings (multilingual model)
node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mine.json --lang bn --cast=bnApu,bnSchoolBoy,bnSchoolGirl
# art-direct: emo / gaze / react / orb:"cont" / insert lines, add to EPISODES in src/Root.tsx
npm run check && node scripts/stills.mjs 30 170 290 --comp=Episode-mine && node scripts/palette.mjs out/stills/*.png
```
Cast presets with Bangladeshi styling: `bnSchoolGirl bnSchoolBoy bnShopkeeper bnNani bnRickshaw bnApu` (+ the 12 generic ones).


## Italian channel — `italiano` (v5)
Same rule: **art style + animation = the reference film**; only language, sets, cast and gesture culture change.
| Layer | Italian choice |
|---|---|
| Language | `lang: it`, Latin numerals, units `anno/anni · mese/mesi · giorno/giorni` (AgeStamp pluralises), STT `--lang it --model medium` |
| Sets | `vicolo` (v6: alley, laundry lines, Vespa, lanterns), `caffe` (bancone, macchina espresso, bottiglie, finestra sulla piazza), `piazza` (ora blu, palazzi con persiane, campanile, festoni, fontana) + generic bus/stage/hallway |
| Cast | `itNonna itNonno itBarista itRagazza itRagazzo itMamma itTifoso itNerd` (coppola, baffi, grembiule, sciarpa as rig accessories) |
| Acting | gesture rate ×1.6; `purse` (mano a borsa), `shrug`, `heart`; cues from the Italian text ("boh", "cuore", "ma che…?") |
| Light | dim violet dusk key + warm amber lamps/orbs — inside the reference palette band |
```bash
python3 scripts/transcribe.py narrazione.mp3 analysis --lang it --model medium
node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mio.json --channel=italiano
# art-direct emo / gesture / orb:"cont" / insert, register in src/Root.tsx
npm run check && node scripts/stills.mjs 30 120 220 --comp=Episode-mio && node scripts/palette.mjs out/stills/Episode-mio*.png --channel=italiano
```
Do **not** copy from the user's Bangla engine: flat scene cards, speech bubbles, flat uniform sprites. Do copy its *discipline*: acting by meaning, validators that fail, seeds, language-first details.


### v6 additions (Italian channel)
Camera: deterministic mix of push / pull / truck / rise / dutch drift (`cam:"push"` on a beat forces the classic move). Blocking: conversation groups, principals face each other, OTS foreground head inside the frame. Acting: anticipation + overshoot on gestures, body turn, weight shift, head pop/nod. See `docs/AUDIT_V6.md`; showcase `episodes/it-v6.json`.


## v8 acting vocabulary additions
`emo` / `emo2` now also accept: love dizzy terrified deadpan excited embarrassed proud confused relieved jealous tired hungry scheming determined joycry nervous gasp gloom.
Hand props live on the Look (`prop:'espresso'|'phone'|'gelato'|'pizza'|'valigia'|'umbrella'|'map'|'flower'|'camera'|'baguette'|'cane'|'balloon'|'newspaper'|'wine'`) or per actor (`ActorSpec.prop`).
New Italian sets: `canale`, `gelateria`, `pizzeria`. A principal gets `focus:true` automatically (lens locks onto the head).


## v9 (art director notes)
No white outline on characters · max 5 s per shot (auto-split) · dynamic cinematographer kit (handheld → crash zoom → arc) · SFX at ≤ 10 % of narration · 51 anime-style faces · inked 3-D world. See `docs/AUDIT_V9.md`.
