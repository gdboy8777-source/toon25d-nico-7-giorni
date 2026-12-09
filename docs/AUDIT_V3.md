# Audit v3 — post-mortem of the agent, with the film actually *heard*

Scope: this repo at `717fda6` (v2) checked against the reference film **"What If You Could See How Long Someone Has a Crush on You"** (1920×1080, 30 fps, 13:43.9).
Evidence used this time: `analyze-video.sh` on the whole film (313 cuts), all 7 contact sheets viewed, 6 full-res frames, **speech-to-text of the whole narration (365 phrases, 2 594 words)**,
cut↔phrase alignment statistics, `npm ci` + `tsc` + real still renders of the kit (before/after), palette gate.
Not done (honest limits): no frame-by-frame viewing (sheets are 1 tile / 4 s), the music bed was not analysed, Whisper `base.en` mis-hears names (Tess→"Test", Cue→"Q") so any quoted wording needs a human pass.

## 0. Verdict in three lines
1. v1→v2 got the **technique** right (2-D ink sprites in a real 3-D lit world, real lens) and v2 fixed grade/ink/shot 1 — but the repo still could not make **a second video**: the only "composition" was a hard-coded 30 s demo.
2. The single most important property of the reference's edit — **the picture is cut on the narration** — was never measured (v2 F11 left it "open"). It is now: see §2.
3. The kit had no *authoring layer*. v3 adds it (`storyboard.json → Episode`), plus lint/QA tools, so "reverse-engineer once, make many" is finally true.

## 1. What the previous agent did wrong (root causes, ordered by damage)
| # | Mistake | Evidence | Fix in v3 |
|---|---|---|---|
| R1 | **Built a demo, not a pipeline.** `Showcase.tsx` = 6 hand-tuned `ShotSpec`s + a note card. No way to turn *a script* into shots. | `Root.tsx` registered one composition | `src/episode/` (types, recipes, `Episode`), `episodes/*.json`, `scripts/storyboard-from-transcript.mjs` |
| R2 | **Treated shot length as a style constant** ("4–6 s", then "2.3–2.8 s"). It is not a constant: it *is* the length of the spoken phrase. | §2 below | beats carry `start/end` from the transcript; `timeline()` rounds absolute times so cuts never drift |
| R3 | **Never listened.** "Audio ignored" was logged as an open issue and shipped anyway; The Bangla caption in the demo has no counterpart in the reference. The reference has **no burned-in captions at all** (checked on all 7 sheets). | sheets; `Showcase` s6 has a caption + big centred title | `captions:false` default, in-world small title only |
| R4 | **Self-grading by eye.** v2 introduced `palette.mjs` but (a) it crashed with `TypeError … reading 'slice'` when ffmpeg was missing, (b) it compared against the *film mean* only. Per-shot band is V .24–.53 / S .10–.35. | reproduced the crash | `palette.mjs` now: clear error, PASS/FAIL per still against the band, exit code |
| R5 | **Reported a gap as fixed/“known” without a number that could fail.** v2 wrote "bus-night S 0.30". Re-measured on a bus two-shot: **S 0.44 → FAIL**. | `palette.mjs` | bus grade desaturated (`saturation .6`, tint ≈ neutral) → **S .26 PASS** |
| R6 | **Cast and meaning ignored.** Docs call the heroine "lead girl, bun + pencil". The narration names her **Tess** (best friend, the pencil is her prop; she runs the light booth), the red-haired girl is **Camille** (the crush), the hero is the viewer in 2nd person. The age stamp is **Tess's timer** (3y 2m 11d → 3y 4m 9d → 2y 8m 7d…), not decoration; the end card is a literal question to the viewer. | transcript | `docs/ANALYSIS.md` §7 (story grammar) so new scripts reuse the *device*, not random numbers |
| R7 | **Reproduction friction.** `setup-linux-libs.sh` must be `source`d in the *same* shell — piping it (`source … | tail`) silently drops `LD_LIBRARY_PATH` and Chrome fails with an opaque stack trace. | hit it myself | SKILL §9 now says so in bold; `stills.mjs` unchanged |
| R8 | **Character rig drifted from the frame.** Side-by-side of ref `0:25` / `0:02` vs kit stills: ref heads are slightly irregular hand-drawn circles with tapering ink; **glossy bead eyes with a white highlight**; hair has strand lines; arms are tubes with a highlight stripe and a mitten hand; audience seen **from behind** (`5:00` frame). Kit: perfect circles, flat eyes, no back-of-head sprite. | frames | eye highlight + larger female eyes added; others in backlog |
| R9 | Under-scoped *stills QA*: only 1 of 7 shots rebuilt in v2, no ref↔render pairing tool. | — | `scripts/compare.sh` (ref@T ‖ render) |

## 2. The finding that changes the skill: **cut on the words**
Method: Whisper transcript (`scripts/transcribe.py`) vs cut list (`analyze-video.sh`); `scripts/narration-law.py` measures how close each cut is to the nearest phrase start/end, versus the same number of uniformly random "cuts".

| | cuts within ±0.2 s of a phrase boundary | within ±0.4 s |
|---|---|---|
| Reference (219 cuts, score ≥ 0.3) | **70 %** | **89 %** |
| Random baseline | 18 % | 37 % |

Other numbers: median phrase **2.2 s / 7 words** (≈ the median shot 2.3–2.8 s); narration **189 wpm**, and 175–204 wpm in *every* minute of the film (the 14th minute is only 44 s long: 131 words = 179 wpm). 52 % of phrases contain exactly one hard cut, 4 % two, 44 % none (the shot is held over the next phrase while the camera keeps pushing in).
**Consequence:** shot count = phrase count (≈ 360 for 13:44), and a beat's length is dictated by the sentence. Authoring in "shots with durations" is the wrong abstraction — author *phrases* and give each a framing. That is exactly `Beat{start,end,framing,…}`.

## 3. Shot grammar the recipes encode (from sheets + frames)
* **Dominant:** head-and-shoulders close-ups and over-the-shoulder with blurred foreground head; two-shots seated at tables. The lint requires close+OTS+two ≥ 55 % (my reading of the 7 sheets: they are the clear majority; not tallied tile-by-tile — do that if you need a tighter number).
* **Punctuation:** elevated wide (modest height, ≈ 2.4 m, **not** a 7 m crane), spotlight-void solo, orb-crowd bokeh. Wide ≤ 20 %.
* **Camera:** hard cuts; slow push-in ≈ 0.5 m / 4 s + handheld 0.3–0.5; whip only as scene transition (`transition:'whip'`).
* **Inserts** (notebook, phone, clipboard, table, poster) roughly every 20–30 s; **research claims ≈ 9 in the whole film (counted by reading the transcript)**, each with a bottom-left citation tag, e.g. *University of Kansas, 2016*.
* **Text on screen:** orb timers, age stamp, citation tag, small in-world title, end-card question. Nothing else.

## 4. What v3 changes (all verified)
* `src/episode/{types,recipes,Episode,index}.ts(x)` — storyboard → shots. `episodes/demo.json` is an **original** 27.6 s script in the same grammar (12 beats, median 2.30 s, lint ✔). Stills: `docs/preview/episode_demo.jpg`.
* `scripts/transcribe.py`, `narration-law.py`, `storyboard-from-transcript.mjs` (first-draft storyboard from a transcript — on the reference transcript: 357 beats, median 2.24 s, lint ✔), `storyboard-lint.mjs`, `compare.sh`, `palette.mjs` (rewritten gate).
* Kit: bus grade fixed (S .44 → .26), eye specular, `Root.tsx` registers `Episode-<name>` compositions from JSON (props editable live in Studio).
* Verification log: `npm ci` ✔ · `tsc --noEmit` ✔ · 9 stills rendered (swangle) · palette gate 8/8 PASS after the bus fix (demo stills: mean V ≈ .42, S ≈ .24; film mean V .38 / S .21).

## 5. Remaining gaps (ordered by fidelity gain)
1. Character rig: tube arms + mitten hands + prop holding, hair strand lines, tapered/irregular ink, **back-of-head and profile sprites** (audience/OTS), seated torso poses.
2. Sets: classroom/library + projector, auditorium rows, music room, bus exterior (dusk/rain), suburban street, white-void diagram, cork board. Only cafeteria / hallway / bus / stage exist.
3. Props: phone (article + RETRACTED stamp + video-player scrubber), clipboard/cue sheet, results table. Only the notebook exists.
4. Dust-dissolve in-world title; 3-line end card.
5. Audio: mount narration via `storyboard.audio`; Whisper word timestamps for sub-phrase beats.
6. Final render needs a GPU / CI chunks (24 700 frames ≈ 20 h at 3 s/frame on 2 CPUs).

## 6. Security note
A GitHub PAT was pasted in chat. It was used only for a transient clone/push; the remote URL was reset afterwards so it is not stored in the repo. **Revoke it** and create a fine-grained token limited to this repo with *Contents: read/write*.
