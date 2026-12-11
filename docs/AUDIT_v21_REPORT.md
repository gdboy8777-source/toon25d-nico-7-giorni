# AUDIT v21 — full-episode inspection (687.6 s / 266 beats)

Sweep: 33 verification frames across the whole timeline (all inserts, all envs, both acts + finale),
storyboard data (266 beats, Italian text, timing), QA measures, and the 6 before/after comparison sets.
Reviewers: **senior animator/critic · film critic · native Italian teenager · director**.

---

## A. SENIOR ANIMATOR / VISUAL CRITIC — remaining bugs

| # | Sev | Where | Bug | Fix proposal |
|---|-----|-------|-----|--------------|
| A1 | **HIGH** | f0534 · f6580 · f8208 · f12671 · f18742 (phone + watch inserts) | Object sits **tiny in a sea of empty desk** (top-down cam at 0.72 m, fov 34). With the 3-D hands removed the frames read empty | Tighten insert camera: fov 34 → 22 or cam height 0.72 → 0.48; keep the object ≥ 55 % of frame height |
| A2 | **MED** | f13020 (two close, Lorenzo) | `grimace/clench` mouth renders as a **solid black square** — reads as a rendering error, not an emotion | Round the corners (roundRect radius 6+), soften depth, add lower-lip line instead of a filled slab |
| A3 | **MED** | f14369 (board insert) | Board content **dark + unreadable** ("A?INZE" glyph noise + bars) — the story needs the meme/comments here | Redraw boardTex: bigger type, high contrast, only validated strings (bilingual-safe), more light |
| A4 | **MED** | f0065 (opening party wide) | Crowd stands in **photo-lineup rows** facing the camera — staged, not a party | Scatter groups (already have `groups` grammar): mingling poses, facing each other, some backs to lens |
| A5 | **MED** | f10740 (party close) | A huge blurred fg head crosses the frame = confusing blob | Same clamp as the two-shot mate fix: keep fg heads ≥ 2.6 m from the lens or out of frame |
| A6 | **LOW** | f9980 (party two close) | Heads touch/cut at the frame top | camH +0.06 or fov +2 on crowded close beats |
| A7 | **LOW** | env textures (classroom chalkboards) | Background Italian is **glyph noise** ("del valore del ai propri cieli…") | Hand-authored chalk lines (3-4 real school phrases) or blank boards |
| A8 | **LOW** | f8208/f12671/f18742 (watch) | Strap reads as a grey book; the watch face is too small to read the time motif | Bigger face, tilt toward camera, strap curves |

Verified FIXED in this pass (compare files in `docs/compare_v20/`): white matte fringe (halo mesh),
NPC "140p" sprites (band res 0.85/0.6/0.4), curly hero, lips ring/double-lip, floating (shadows),
crowd clipping (aisles + spacing), giant lens-breaking heads, mirror chin-cut, 3-D insert hands,
blush hatch, ots black-ball, DOF mush.

## B. FILM CRITIC — story, rhythm, craft

**Story: 8.5/10.** The seven-day bargain is clean, the11:53 bookend (beats 0 → 197 → 214) is properly
planted and paid off, the reversion (219-225 "Tre. Due. Uno.") lands, and the final app question
("Vuoi assegnare la prossima trasformazione a qualcun altro?" / "Non tocchi niente.") is a
genuinely good cliffhanger.

**Pacing.** ASL 2.59 s, median 2.35 s, 91 beats under 2 s (min 0.5 s). The breathless rhythm fits the
ticking-clock premise and the vertical-video subject matter. Risks:
- the popularity montage (beats 73-97) repeats the same "close + text overlay" information shape
  ~8 times — the strongest stretch is 196-225 (the countdown act), the weakest is 133-146
  (overheard conversation = three similar two-shots).
- 28 beats run narration faster than ≈3.1 words/s (e.g. b110 "Ed è anche l'ex di Sofia." = 4.26 w/s
  in 1.4 s) — fine if the narration is hard-cut to the beats, risky if read live. Worth one audio pass.

**Craft.** Phone-UI storytelling (stories, DMs, follower counter charts — the emptying ATTENZIONE
chart at f19628 is a *lovely* visual metaphor) is the show's signature and works. The stadio wide
(f8350) is the money shot. Sound: procedural SFX + ambience under narration, loudness −16 LUFS ✓.
**Missing: a music bed.** 687 s of narration + ambience with zero melodic support will feel clinical
at the montages; even a simple 4-chord piano/synth loop (original, generated) under acts 2-3 would
add a lot.

## C. NATIVE ITALIAN TEENAGER — language & culture

**Verdict: 9/10 — surprisingly authentic.** Specifics:
- ✅ Teen register is right: "Fra" (Leo), "Ma no, dai", "Che figura", "Non montarti la testa",
  "Lascia perdere", "Dai, che problema c'è?", "Ma quello è Nico?".
- ✅ School life vocabulary is exact: *quarta superiore, l'intervallo, gli appunti, il banco,
  le macchinette, il fine settimana, la verifica* implied. The Dante line on the blackboard
  ("Nel mezzo del cammin…") is a very real liceo touch.
- ✅ Social language is current: *storie, like, follower, visualizzato il messaggio, meme,
  la didascalia, "Nico due punto zero"* (that caption is genuinely funny).
- ✅ Grammar is clean even where it's hard (congiuntivi: "chi sostenga…", "speri che il tempo passi",
  "pensava che lei fosse interessata"). No cringe dubbing-Italian anywhere.
- Minor notes:
  1. "ti scrive" is repeated for every DM — sprinkle "ti scrive *in direct*" / "in chat" once or twice.
  2. One school-stakes word is missing for texture: a *verifica* / *interrogazione* / *pagella*
     mention would ground the liceo harder (e.g. during the "appunti" beat).
  3. Tortellini (beats 8/11) = Emilia; fine for a *gita*, but if the school is Roman a *pizza al
     taglio* / *supplì* would be even more teenage. Cosmetic.
  4. "È Sofia. La ragazza più popolare del liceo." — perfect. "Fra, che hai combinato?" — perfect.

## D. DIRECTOR — coverage & staging

- The grammar (wide / close / ots / two + 5 insert kinds + 9 close variants) gives enough coverage;
  the problem is **distribution**, not vocabulary: the watch insert is used 4× with the *identical*
  top-down composition (beats 18/97/156/241), the notebook 4×, the phone 5×. Replace ~30 % of the
  repeats with beats already in the staging vocabulary (shoe rack, mirror selfie, laptop screen,
  glue-shot, rain window) — the storyboard already carries `staging` keys for several of these.
- The party crowd staging (A4) and the insert framing (A1) are the two director-level fixes that
  most change perceived quality.
- The 1-minute preview cut (22 beats) covers all acts and all sets — as a trailer it works;
  consider ending on the piazza pair rather than the CTA phone for a warmer last image.

---

## Priority order for the next fix round

1. **A1** insert camera framing (5 shots)
2. **A4** party crowd mingling (opening + f14806-family wides)
3. **A2** grimace mouth + **A3** board text
4. **B-music**: generated piano bed for the montage acts
5. **A5/A6/A7/A8** polish
6. Director: swap 3-4 repeated inserts for variety beats
7. Italian: 2-3 wording sprinkles (in direct / una verifica)

QA state: measure gates PASS (warm 3.0 % / cool 26 % / green 0.2 % / V 0.372), tsc + lint green,
1080p pipeline validated (16 shards, ~35 min wall clock).

---

# ✅ FIX STATUS (v21 round 1 — commits d9f7cc2 + 4517924)

| # | Fix | Commit detail | Verified |
|---|-----|--------------|----------|
| 1 | **A1 insert camera** | per-kind lens in `insertShot`: phone y0.46/fov26 · watch y0.5/fov26 · case y0.66/fov30 · notebook kept · board y-z1.02/fov30 | f0477 phone fills ~65% (was ~25%) ✓ |
| 2 | **A4 party crowd** | root cause: a trailing comment in `groupsAt` swallowed `res`+`seed` (identical clone crowd = photo lineup) — restored; fillCrowd band pick randomized (no more depth rows) | f0065 varied depth/poses ✓ |
| 3 | **A2 grimace mouth** | hard-cornered trapezoid → `roundRect` r6 (talkMouth grimace/clench) | f13020 no more black square ✓ |
| 4 | **A3 board insert** | chartTex lighter slate #252c5e + 72px title + 42px sub + stronger grid; tighter frontal cam | f14369 "ATTENZIONE" readable ✓ |
| 5 | **A5 fg head** | OTS head moved to frame edge (rel −1.35·side) + depth clamp ≥2.6 m from lens (was 0.27 m off-axis = blur ball dead centre) | f10740 edge-cut OTS ✓ |
| 6 | **A7 lavagna** | Dante 46px (was 34), one clean formula line, 12 dust smears (was 40) | visible in f18720 classroom ✓ |
| 7 | **A8 watch** | book-slab → slim strap bands + buckle + raised 3.4 cm dial | with A1 lens ✓ |
| 8 | **insert variety** | story-motivated swaps: b156 watch→notebook (Sofia's line documented on the page), b241 watch→window ("non vi parlate più" = rain-window silence), b86 writing→window. Watch pair b18/b97 kept as the time motif | f12600 notebook swap ✓ |
| 9 | **music bed** | `sfx/music_pad.wav` — 32 s 4-chord pad loop (Am–F–C–G), mix 0.035, hard-capped by the 0.1-of-narration law, 2 s fade-in / 3 s fade-out | audio-only (typechecked) |

**Not done (needs narration regen):** Italian sprinkles ("in direct", "verifica") — text changes would desync the existing
narration.wav; fold into the next narration pass. **A6** (top-edge head cuts in wide shots) judged borderline-stylistic, left as-is.

Before/after sheets: `docs/compare_v21/fixcmp1.jpg`, `fixcmp2.jpg`.
