# Reference analysis — full-film pass (v2)

Reference: *"What If You Could See How Long Someone Has a Crush on You"* — 1920×1080, 30 fps, **13:43.9**, VP9 + Opus.
Method: `scripts/analyze-video.sh` (every frame scanned for cuts; 1 fps thumbnails → 7 contact sheets at 4 s/tile covering **the whole film**),
12 full-res frames at fixed timecodes, one 0.5 s burst for parallax, EBU R128 audio scan.
**Not done:** no speech-to-text (narration wording unverified), no frame-by-frame viewing. Times below are ±4 s (tile granularity).
Reference frames are *not* committed to this repo (copyright); only measurements and notes.

## 1. Hard numbers (reproduce with the script)
| Metric | Reference | Why it matters |
|---|---|---|
| Cuts @ score>0.18 / 0.30 / 0.40 | **313 / 219 / 116** | ≈ 220–310 shots in 13:44 |
| Shot length (median) | **2.3–2.8 s** (avg 2.6–3.8 s; p10 1.4 s; p90 4–8 s) | previous audit claimed "4–6 s" — wrong by ×2 |
| Cuts per minute | 19–28 (very even across the film) | pacing is constant, not act-dependent |
| Mean colour (picture area) | **RGB(86,80,95)**, V **0.38** (p10 .24 / p90 .53), S **0.21** (p10 .10 / p90 .35) | a dim, dusty violet-grey film. Kit v1 stills were V .54–.61 |
| Letterbox | **68 px of 1080 = 6.3 %** top & bottom | |
| Audio | −14.1 LUFS, LRA 2.4 LU, **0 gaps > 0.6 s** | continuous narration + bed; cut the picture *to* the audio |

## 2. Look (what makes it "this style")
1. **2-D hand-inked sprites in a real 3-D lit world**, filmed with a real lens (shallow DOF with round bokeh, rack-focus, dust motes).
2. **Characters:** very large round head (≈ half the figure's height when seen full body), *thick* near-black outline (≈ 3.5 % of head width; wobbles "on twos"),
   pale lavender-white fill, soft white **halo** around the silhouette, tiny dot/half-lid eyes (girls: lashes + blush), flat hair shapes with outline, small body, white mitten hands.
   Protagonist = bald boy with a single curl "antenna", mustard hoodie + crossbody strap. Lead girl = brown bun with a **pencil stuck in it**, green jacket.
3. **Framing:** mostly head-and-shoulders / over-the-shoulder / seated at tables. Full-body shots are rare and small (hallway walks, stage). **No symmetric standing line-ups.**
4. **Camera:** slow push-ins and drifts with handheld breathing; elevated-wide establishing shots at a modest height; whip-pans only as transitions. A 4 s burst of the bus shot shows
   almost-static framing then a gentle dolly — *not* the large orbits/cranes v1 assumed.
5. **Light:** dim cool slate key, warm amber pendant lamps and one gold **orb** floating above the head of the person who has a crush; stage = near-black with violet seats and a white-hot spotlight disc with volumetric dust; bus-night = navy with white window mullions and snow/stars outside.
6. **Finish:** vignette, grain, 6.3 % bars, global desaturation.

## 3. UI / typography
* **Orb timer** `0:00:34` — bold geometric sans (Montserrat-like 800), white, dark soft outline, tracked to the 3-D orb, blurs with the lens. In crowd shots dozens at once.
* **Age stamp** `3 YEARS · 2 MONTHS · 11 DAYS` + running clock `15:26:28` under it (numbers large, units small caps). Variants seen: `0 YEARS 0 MONTHS 0 DAYS 18:34:17`, `3 YEARS 4 MONTHS 8 DAYS 19:12:01`, `2 YEARS 8 MONTHS 7 DAYS`, `2 DAYS 18 HOURS`.
* **Opening title** is *in-world*, small, letter-spaced uppercase that **dissolves in from dust particles** (≈ 0:50), final card in 3 lines:
  `WHAT IF YOU COULD SEE / WHO FINDS YOU ATTRACTIVE… / …AND FOR HOW LONG?` (key word in gold).
* **Citation tag** bottom-left small, e.g. a university + year (exact text partly illegible in thumbnails — treat as unverified).
* **Insert props rendered as full-screen objects:** phone (article headline "TWICE AS MANY", red **RETRACTED, 2020** stamp, later a video player with scrubber/pause), lined notebook (handwriting "TESS", "DAY 10"), results tables ("WHAT WE CHANGED / SECONDS", 4 s / 9 s / 31 s), clipboard + cue sheets ("WINTER SHOWCASE – ACT 9", "CUE 19 / CUE 32"), cork board with SPRING SHOWCASE poster, 4-face rating slide `0 5 10`, "1 FT" measuring tag.
* Black end caption: `DO YOU TELL THEM? / OR DO YOU SAY, "NOT YOU, OBVIOUSLY"?` with two small timers `0:00:12 → 0:00:16`.

## 4. Inventory (what a "complete" kit needs)
**Sets (≥ 11):** cafeteria (day, seated), school hallway (lockers, ceiling panels, double doors), school bus interior (dusk / night with snow, stars), bus exterior (dusk lot, rainy night road), classroom/library with projector screen, computer lab / office, music room (guitar rack/cases), auditorium (rows of seats, empty/crowd), stage with footlights + spotlight, backstage/booth, white-void "diagram" space, suburban street at dusk.
**Cast (recurring):** protagonist (mustard hoodie), lead girl (green jacket, bun+pencil), red-haired girl (coral), glasses girl (purple), blue-jacket boy, blonde girl, plus ~20 recoloured extras.
**Other layers:** blurred second-pass extras with orbs (bokeh crowds), snow particles, galaxy/"ANDROMEDA" label, moon-disc backlight, projected-screen inserts.

## 5. Structure (timeline ±4 s; "sheet N" = `sheets/sheet_0N.jpg`, starts at N×120 s)
| t (s) | Beat |
|---|---|
| 0–20 | Cold open in the cafeteria. Close-ups of seated students, gold orbs, timers `0:00:05`, `0:00:09` |
| 24–44 | Protagonist + lead girl; first age stamp `3Y 2M 11D 15:26:28` |
| 52–60 | Elevated-wide cafeteria, in-world dust title "WHAT IF YOU COULD SEE … WHO FINDS YOU ATTRACTIVE … AND FOR HOW LONG?" |
| 60–92 | Thought-bubble gag, hallway/cafeteria dialogue; cut to dusk bus |
| 92–120 | Bus ride dusk → night; stamp `0Y 0M 0D`; cut to auditorium screen |
| 120–240 | Bus-window snow sequence, moon, notebook "WHAT WE CHANGED", research montage (computer lab, classroom projector, 4-face 0/5/10 slide, citations) |
| 240–360 | Phone article "TWICE AS MANY" → RETRACTED 2020; notebook results; white-void diagram; stage with timer orbs; Spring Showcase poster; music room; stamp `3Y 4M 8D` |
| 360–480 | Stage: cue sheets (CUE 19/32), pen insert; spotlight solo with guitar; audience of orbs (bokeh), tight faces in spotlight |
| 480–600 | Prom countdown (`2 DAYS 18 HOURS`), hallway timers `0:07:09 → 0:00:00`, classroom dialogue, projected faces, school-bus exterior dusk |
| 600–720 | Bus; notebook "TESS / DAY 10" pen writing; whip-pan along bookshelf; phone video-player on spotlight scene, "1 FT" tag; walk home at dusk |
| 720–824 | Backstage/guitar cases/hallway; bus at night with stamp `2Y 8M 7D`; rainy night road; end caption "DO YOU TELL THEM?…" |

## 6. Palette check (copy-paste)
```bash
node scripts/palette.mjs out/stills/*.png     # target: V ≈ 0.38–0.50 (cafeteria ≈ .44), S ≈ 0.15–0.22
```
Kit v2 stills: V 0.42–0.49, S 0.17–0.19 (cafeteria/hallway/title) ✔; bus-night V 0.35, S 0.30 (a bit too saturated — see *Known gaps*).

## 7. Script / story grammar (added in v3 from the speech-to-text; paraphrased, transcript itself is not committed)
Narration: 2nd person, present tense, **189 wpm**, 365 phrases of ≈ 7 words, no pauses. Cast (names from the narration): **you** (the viewer/hero, bald boy with a curl — the camera is "your" POV), **Tess** (best friend, brown bun + pencil, runs the light booth), **Camille** (the crush, red hair), a goalkeeper, Trevor, a brother with a guitar case, extras.
Device: a small **gold light with a stopwatch** over every head = how long that person has found *you* attractive. The age stamp is a *story fact*: Tess's timer.

| t (s) | Beat type | Visual solution |
|---|---|---|
| 0–50 | **Cold open: rule by demonstration** — "four people in this cafeteria find you attractive… each has a light… a timer" | seated close-ups + orbs, one 3-line in-world title at ≈ 51 s |
| 50–110 | **Premise tested in the world** (tell her → she asks who → "not you, obviously"), bus ride home | cafeteria OTS, bus two-shots, reflection shows who has a light |
| 110–160 | Flashback that explains the friendship (9th-grade showcase) | stage + audience, warm |
| 160–330 | **Experiments** (notebook, two columns, one change at a time): library chair 15 days, guitar-case study → retracted 2020 | notebook insert, phone insert, hallway turns gold |
| 330–470 | **Escalation to the big room** (spring showcase, light booth, cue sheet, one stolen line) | stage, clipboard / cue sheet inserts |
| 470–560 | Payoff (300 lights) and *its cost* (Camille's timer resets daily) | hallway/cafeteria, timers 0:07:09 → 0:00:00 |
| 560–690 | Realisation: science studied strangers, not friends; the spotlight was a foot too high | notebook, phone video-player with scrubber, "1 FT" tag |
| 690–815 | **Twist + payoff:** Tess's light is 2y 8m 7d; flashback bus ride; new light starts at zero | bus night, galaxy window, stamp `2Y 8M 7D` |
| 813–824 | End question to the viewer + CTA | black card, two small timers |

Reusable rules: every ~60–90 s a *research claim* (one sentence, a number, a bottom-left citation tag, an insert prop); every scene change a time/place anchor in the first phrase; each act ends on a number; the last line addresses the viewer.
Whisper caveats: names/cues mis-heard ("Test", "Q19"), numbers written as digits — verify by listening before using quotes.
