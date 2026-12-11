# 🔥 SENIOR ANIMATOR'S ROAST — every visually cheap / wrong / mid thing

Method: 21 fresh frames at 0.75 scale covering all 6 sets + every UI type + the transformation beats + a motion pair
(`out/crit/crit_sheet1..6.jpg`), cross-read with the renderer code (`characterCanvas.ts`, `epshot.ts`, `screens.tsx`,
`envs/*`) so every claim names its root cause. No mercy, but every grade comes with evidence and a fix.

---

## 📊 VERDICT DASHBOARD

| Craft area | Grade | One-liner |
|---|---|---|
| Phone / UI design | **8.5 / 10** | the film's craft peak — story, scan, timer, meme, ad cards are genuinely designed |
| Insert props (post-v21) | **7.5 / 10** | camera fixed; watch/board/notebook read well now |
| Set dressing (piazza) | **7 / 10** | vespa, bike, lamps, cobbles = charming; spoiled by staging (P8) |
| Colour script / mood | **6 / 10** | dusk purple + warm lamps work — but it kills the faces (P3) |
| Composition & staging | **5 / 10** | mirror scenes dead, lineup habit, fg blobs (P4/P7/P8) |
| Room backgrounds | **4.5 / 10** | grey-box slabs + placeholder posters (P6) |
| Character faces | **4 / 10** | one face for 30+ characters (P2) + lavender death skin (P3) |
| Story fidelity (the transform) | **2 / 10** | the CENTRAL story device is visually invisible (P1) |

**Cheapness index: MID** — a competent digital puppet show with pockets of real craft (the UI layer) undermined by
the two things the audience looks at most: faces and the transformation.

---

## 🐛 THE PLAGUES (worst → polish)

### P1 · CRITICAL — THE TRANSFORMATION DOES NOT EXIST ON SCREEN
`f17600` ("il tuo viso è completamente diverso" reveal) vs `f2580` (old Nico): **the same white oval with the same
dot eyes.** nicoBefore/nicoAfter differ by hair scallop + `jaw: 0→1` + `brow: 0.85→1.25` — subliminal. The seven-day
premise hangs on a face change the viewer cannot see. Even the blush/glow stays identical.
**Fix (design, not code):** give nicoAfter a real delta — sharper jaw silhouette (visible at 10% width), lighter
eye highlights/sparkle, defined cheekbone line, warmer skin value, arched brows; give nicoBefore puffier under-eye
bags + flatter brow + duller skin. The mirror reveal beat (b224) should frame the FACE filling the mirror.

### P2 · HIGH — SAME-FACE SYNDROME
All 30+ looks share ONE face: white oval, two dot eyes, one brow arc, no nose, no ear, blush ovals on girls.
TEEN_POOL (17 looks) differ only by wig + hoodie colour. At `f0948`, `f18480`, `f2430` the crowd reads as clones
in costume. The emotion system is rich (70+ faces in code!) but the BASE head never varies.
**Fix:** 3 base head shapes (round / oval / square jaw), 3 eye sets (round / almond / hooded), nose hint on profile
+ 3/4, ear silhouette where hair allows. Deterministic per look — no per-frame cost.

### P3 · HIGH — LAVENDER CORPSE SKIN
Default skin `#efeaf8` (paper white) + cool night tint → heroes' faces render SLATE-BLUE at the party (`f0249`,
`f0948`), grey-blue at the mirror (`f17600`), dead grey in classrooms (`f20010`). Meanwhile late "adult" looks
carry warm skins (`#e9dccf`…`#d6c6b8`) → tone mismatch inside the same crowd. Nobody looks ALIVE except in the
warm lamp pockets.
**Fix:** warm base skin for principals (≈`#f2d8c4`), let the light tint multiply on top (warm at lamps, cool at
windows), unify ALL looks onto one 5-step skin ladder.

### P4 · HIGH — FG BLUR BLOBS EAT THE FRAME
`f2800`/`f3170` (Nico's room): two giant featureless white/tan orbs + brown slab = ~30% of frame as out-of-focus
GHOST BALLS (decor props at close depth, DOF 5–15). `f13130` (OTS): the fg head is still a **black featureless
sphere** ~40% of frame — v21 clamped its position to the edge, but the object itself is a hair blob with zero rim
light/ear/neck. Every OTS beat pays this tax.
**Fix:** (a) fg decor: no prop within 1.2 m of the lens — the keep-out exists for actors, extend it to decor;
(b) fg OTS head: add rim light on the silhouette edge, halve the DOF blur, let ear+shoulder break the circle.

### P5 · MED — THE CROWN HAIR
`spiky` hair draws 3–4 giant triangular spikes = reads as a **paper crown / jester hat** on every spiky character
(`f13130` centre, `f18480` middle boy, `f10560` bg, `f20601` left boy, even the meme "PRIMA" avatar `f13730`).
Silhouette language error: spikes too tall, too few, too triangular.
**Fix:** more, shorter, curved spikes (5–7 scallops, half the amplitude) — or rename the look "principe" and own it.

### P6 · MED — GREY-BOX ROOMS + PLACEHOLDER POSTERS
`f2800` (camera_nico wide): bed = blue slab + pillow slab, desk = grey boxes, chair = grey, shelf = rainbow barcode
of spines, floor = bare tiles. The wall posters are the SAME circle/triangle/stripe abstractions ×6 (`f2580`,
`f3170`, `f3640`) — art-class placeholders, not a 17-year-old's room. Bathroom (`f4332`, `f5080`) = plain tile +
slab mirror.
**Fix:** 3 designed posters (band, Azzurri calcio, cinema print), headboard + rumpled duvet shape, one rug, shelf
props (trophy, headphones); mirror with bevel + shelf clutter (toothbrushes, gel).

### P7 · MED — MIRROR SCENES ARE DEAD FRAMES
`f4332` (the "ti blocchi" reveal!): 60% empty blue tiles, reflection small and CENTRED in a grey slab, eyes
CLOSED at the shock moment (blink timing), plus a floating anime anger-cross sticker above the head. `f17120`
same emptiness. These are 6 of the most important beats of act 1 and act 3.
**Fix:** mirror fills the frame (reflection ≈ close-up size), shocked eyes OPEN + mouth frozen at the reveal,
kill/integrate the floating symbol, add steam/fog corner for depth.

### P8 · MED — THE LINEUP HABIT STILL LIVES
`f14800` (piazza wide): 8 kids in a dead straight row facing the lens — the exact A4 school-photo problem, in the
recipes crowd (piazza is not epshot; the v21 mingling fix never touched it). `f0620`: one girl frozen at the frame
edge like a prop. Party/corridor now mingle well (v21) — piazza/aperitivo groups didn't get the fix.
**Fix:** run piazza/ambient crowds through the same `groupsAt` facing/seed grammar (or manual staggered pairs).

### P9 · LOW — PIGEON POTATOES
`zoom_piazza_feet.png`: 5 pigeons at wide = grey potato blobs with beaks — they read as rocks/bread. Cute idea,
wrong scale contrast. Fix: fewer (3), larger, darker against the lit cobbles, or accept and shrink them out.

### P10 · LOW — PARTY BUNTING DIAMONDS
`f0249`/`f0948`: floating RGB diamonds + pastel squares on the wall = shape noise (and they fight the faces).
Pennant triangles or paper chains would read as festive; diamonds read as a graphics bug.

### P11 · LOW — LAVAGNA TEXT OVERSIZE CUT
`f20601`/zoom: the Dante text renders HUGE across the top of the wide, cut mid-word ("Nel mezzo de…", "vi…") —
reads accidental. Scale the texture text to the board, and keep wides from cutting it.

### P12 · LOW — STADIUM BUBBLE CROWD
`f8330`: 420 billboard heads = bokeh BUBBLES in rows — abstract is defensible for the metaphor, but floodlights
are grey balls and the stands are slabs. One silhouette layer of actual head/shoulder shapes behind the bokeh
would sell "whole school" instantly.

---

## 👏 WHAT IS ACTUALLY GOOD (keep, don't touch)
- **UI language** (`f10560` story card, `f3640` scan 57%, `f5080` 6g 23h countdown, `f13730` PRIMA/DOPO meme,
  `f3170` ad + CTA, `f20601` "E TU?" end card — verified correct text): clean typography, believable phone chrome,
  consistent indigo/violet brand. Ship-grade.
- **Inserts post-v21** (`f0477`, `f8184`, `f14369`): object fills, readable dial/chart — fixed.
- **Piazza set** (`f14800`): cobble texture, vespa, bike, string lights, café tables — the best environment art.
- **Colour script**: dusk-violet + warm practicals is a real mood (P3 is the fix, not the palette).
- **Dante lavagna** now readable + context-perfect (liceo classico).
- Party crowd mingling (v21) now has depth + faces (f0065) — the fix works where it was applied.

---

## 🎯 FIX ORDER (impact per hour)
1. **P1 transformation delta** — the story's whole premise (design pass on 2 looks)
2. **P3 skin ladder** — touches literally every frame (one palette edit + light tint)
3. **P2 face variety** — 3 heads × 3 eyes assigned per look (kills the clone read)
4. **P4 fg blobs** — decor keep-out + OTS head rim/shape
5. **P5 crown hair** — one geometry tweak
6. **P7 mirror staging** — reframe 6 beats
7. **P6 room dressing** + **P8 piazza crowds** — medium effort, big "cheapness" dividend
8. **P9–P12** polish

Evidence: `out/crit/crit_sheet1..6.jpg`, `zoom_piazza_feet.png`, `zoom_f20601_text2.png`.

---

# ✅ FIX STATUS (v22 — commit aade377)

| # | Fix | Evidence (roastcmp sheets) |
|---|-----|---------------------------|
| P1 | transformation delta: nicoBefore (dull skin, flat brow, puffy, wide head, small eyes) vs nicoAfter (warm luminous skin, arched brows 1.45, sharp jaw+cheekbone, sparkle, narrow head) + amplified eggPts jaw geometry | f17600 vs f0249 — `p1_facecheck.jpg`: hair+brows+head-width+sparkle now read at a glance ✓ |
| P2 | per-look eye W/H + head W (hash-derived, stable per look) + nose hint on every non-minimal face | f18480 crowd faces differ ✓ |
| P3 | warm skin ladder (6 tones, hash-derived) replaces paper-white; hardcoded lavender edge `#c9c3e2` → warm shade | f0249/f20601 warmer faces ✓ (night tint still cool by design) |
| P4 | fg decor props (football z2.4→0.9, sneakers 2.6→1.3, shelf 1.9→1.15) out of the lens-hugging zone; OTS back-head gets ears + cool rim light | f2800 blobs GONE ✓ / f13130 ball has rim+ear ✓ |
| P5 | spiky hair: 9 giant spikes (HR+62) → 13 short (HR+26) — no more paper crowns | f18480 middle boy ✓ |
| P6 | designed posters (gig flyer "I RAGAZZI DELLA NOTTE", Azzurri scudetto, cinema manifesto) replace circle/triangle placeholders | f2580/f2800 walls ✓ |
| P7 | mirror fov 21/24→17/19 + camera moved in — reflection fills the frame; `blinks: []` keeps eyes open through reveals | f17600 face-filling reveal ✓ |
| P8 | groupsAt facing: 1 in 4 turns near-profile/back (was all facing lens) | f14800 piazza mixed ✓ |
| P9 | pigeon: slimmer body + raised neck + darker plumage (was potato at wide) | f14800 ✓ |
| P10 | bunting: pennant flags (was rot-π/4 floating diamonds) | f0249 ✓ |
| P11 | lavagna Dante 46→36px — wides no longer cut it mid-word | f20601 ✓ |
| P12 | stadium: 26 dark head+shoulder silhouettes on the near arc behind the bokeh | f8330 ✓ |

Notes: b42's closed groggy eyes are the `sleepy` emotion (he just woke) — kept. The OTS ball is improved
(rim+ear) but still large by design (over-the-shoulder); its inner detail stays soft under DOF.
Before/after: `docs/compare_v22/roastcmp1..3.jpg`, `p1_facecheck.jpg`.
