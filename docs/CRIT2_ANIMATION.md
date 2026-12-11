# 🎬 ANIMATION CRITIC PASS #2 — what is still visually wrong (v22 aftermath)

Method: 23 fresh frames at 0.75 — four MOTION TRIPLES (same beat, 7-13 frames apart) to judge actual animation,
plus singles on under-covered beats (decision, reject, comments storm, Leo scene, countdown, cliffhanger), plus a
full-res regression check of every v22 fix. Evidence: `out/crit2/*.jpg`, `out/v22/v22_regression.jpg`.

---

## A · REGRESSIONS from the v22 fix round (fix first — we broke things)

| # | What | Evidence | Fix |
|---|------|----------|-----|
| R1 | **Stadium silhouettes = a dark SMUDGE BAND.** 26 heads+shoulders at the same dark value, too close together → they merge into one sausage of shadow in front of the bokeh. Worse than the bubbles alone. | f8330 `v22_regression.jpg` | 26→12, spread the arc wider than the crowd, vary y ±0.35, lift value to `#2c3162`, shrink 20% |
| R2 | **Frog-eye combos.** The eyeW/eyeH hash can stack 0.86×0.82 = tiny wide-set beads on a big pale face (middle boy) | f18480 | clamp the product ≥ 0.88 (short-wide OR tall-narrow, never both small) |
| R3 | Ear bumps read big-Mickey on tight close-ups | f17515 | scale 15×23 → 12×19 (nitpick) |

## B · SYSTEMIC ANIMATION FLAWS — the puppet-show problem

**B1 · POSES ARE FROZEN WITHIN EVERY BEAT.** The motion triples prove it: `motion1` f0256/f0263 (7 frames apart),
`motion2` all three frames 13 apart, `motion3` all three — pose, head tilt, hand, sweatdrop IDENTICAL. Only blinks
and micro-saccades move. All the acting lives in the CUTS; inside a shot the film is a still with breathing. This is
the one thing that most makes it read "cheap animation" rather than "stylized film".
**Fix (procedural, no new art):** 2-3 keyframe loops per actor — idle weight shift (hips/torso 4-6 px, 3-4 s cycle),
talking head-lead (±2° nod at viseme rate), gesture re-strike every 2.5-4 s on `arms` poses. Deterministic per seed.

**B2 · LID-HEAVY FACES RENDER AS CLOSED EYES — the acting dies.** worried/tired/exertion faces (`lid ≥ 0.5`) draw
the bead mostly behind the lid → at render size the eyes read SHUT on pivotal beats: the decision (f3860),
countdown (f16912/16938), the reject (f12330), the timer (f15640). A film about seeing faces keeps losing its eyes.
**Fix:** lid floor — bead always ≥ 40% visible (`eh ≥ 6.5`), move the emotion into brow/mouth instead.

**B3 · TALKING MOUTHS DON'T FLAP.** `motion2` (b55 "due ragazze smettono di parlare"): the girls' mouths are
byte-identical 13 frames apart — no viseme cycle. The `talk` windows are not set on story speakers in these beats;
only crowd `groupsAt` carries them.
**Fix:** principals get `talk` spans derived from the beat's speech (the narration is continuous — flap most of the beat).

**B4 · BACKGROUND ACTING IGNORES STORY TONE.** Gasping teeth-grin kids behind an anxious hero (f0249), laughing
crowd at the intimate reject (f12330), and — worst — **two smiling girls at the ominous cliffhanger** "Nuova
trasformazione attivata" (f20150). The bg face pools are random, not beat-aware.
**Fix:** beat-scoped pools: `emo` negative (sad/angry/tense/awe) → bg pool [attentive, worried, bored, curious];
positive → [smile, amused, laugh]. One line in `bgSeated`/`groupsAt` callers.

## C · STAGING & COMPOSITION

**C1 · SCREEN OVERLAYS CLIP AT THE FRAME EDGE.** f2260, f14060, f16912: the phone-UI side panel is half out of
frame (its text unreadable, its shape a black slab at the edge). Recurs across act 2.
**Fix:** inset the overlay x-position ~8% of width; never let the panel cross the frame border.

**C2 · THE PARTY LAMP HANGS ACROSS THE PHONE-VIDEO** (f0830): the lamp shade overlaps the video frame's top edge —
reads as the phone hanging from the lamp. **Fix:** shift the video overlay down/side, or drop the lamp z/y.

**C3 · DIALOGUE EYELINES GO TO THE LENS.** f2100 ("le ragazze ti parlano per gli appunti"): all three face camera
like a group photo — nobody looks at Nico. The staging grammar turns everyone into a presenter.
**Fix:** on two/dialogue beats set speaker `lookBias` AT the partner (already exists) and bg `lookX` away from lens.

**C4 · A SECOND FG-BLUR-HEAD PATH STILL INTRUDES.** f19680: a giant blurred back-of-head (whorl visible) covers
~30% of frame dead-left. The v21 clamp fixed the epshot OTS fgHead; this one comes from another path (near-band
fillCrowd extra or the recipes OTS fg). **Fix:** same ≥2.6 m lens clamp applied to fillCrowd's near band + recipes ots fg.

## D · ACTING SPECIFICS

| Beat | Verdict |
|---|---|
| f3860 "Vuoi attivare la trasformazione?" | ❌ the film's PIVOT gets a bored sleepy face — needs 'stunned'/'think' intensity |
| f12330 "Lascia perdere." | 🟡 reads angry-frustrated (close; brows too V for cold hurt) |
| f20150 cliffhanger | ❌ smiling bg girls kill the ominous tone (see B4); verify "Nuova trasformazione attivata" text fade-in (phone was pure black at frame 0 of the beat) |
| f0249 bg kid | 🟡 teeth-grid smile = white box at distance (D2: soften teeth alpha at res < 0.6) |
| f17515 shock face | ✅ **best acting in the film** — huge white eyes, gasp, sweat, speed lines |
| f14850 Leo scene | ✅ warm greeting vs Leo's averted distance = tells the story without words |
| f15640 / f16912 countdown UI | ✅ timer screens are showcraft |

## E · STILL OPEN from earlier rounds (context, not new)
- Night skin stays cool (colour script — accepted), OTS ball stays big (convention — accepted), crown hair only
  partially de-crowned at small scales, stadium bokeh fine once R1 is fixed.

---

## 🎯 FIX ORDER (this pass)
1. **R1 stadium smudge** (regression)
2. **B2 lid floor** (eyes dying on 10+ key beats)
3. **B4 bg tone pools** (the ending's tonal clash)
4. **C1 overlay inset + C2 lamp/video** (recurring framing bugs)
5. **B1 procedural motion layers** (the systemic "puppet show" — biggest effort, biggest win)
6. **B3 talk flaps + C3 eyelines + D1 decision face**
7. **R2 eye clamp + D2 teeth + C4 fg clamp + R3 ears**

Evidence pack: `out/crit2/motion1_b1_acting.jpg`, `motion2_walk.jpg`, `motion3_countdown.jpg`,
`motion4_transform.jpg`, `singles_a.jpg`, `singles_b.jpg`, `singles_c.jpg`.
