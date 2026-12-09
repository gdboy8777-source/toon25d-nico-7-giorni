# Audit v2 — audit of the audit (full-film pass)

Scope: the previous agent's repo (commit `b6777e2`, kit + `docs/AUDIT_POSTMORTEM.md` + `SKILL.md`) checked against the **whole** reference film and against what the code actually renders.
Evidence: `scripts/analyze-video.sh` on the full video, 7 contact sheets (every 4 s), 12 full-res frames, a parallax burst, palette measurement of the kit's own stills,
`npm ci` + `tsc` + still renders. Limits: no speech-to-text, no frame-by-frame viewing (see `docs/ANALYSIS.md`).

## 0. Verdict
The previous agent's **diagnosis of the *technique* was right** (2-D ink characters inside a real 3-D lit world with lens/post) and the kit runs. But it **under-delivered on the thing you asked for — a skill that reproduces the video's style** — because it never watched the film, never *measured* its own output against the reference, and shipped a demo that is visibly brighter, thinner, more symmetrical and far smaller in scope than the original.

## 1. Verified OK ✔
| Claim | Check |
|---|---|
| Repo installs and type-checks | `npm ci` ok, `tsc --noEmit` exit 0 |
| Renders WebGL stills | after `scripts/setup-linux-libs.sh` (libnspr4) a 960×540 still ≈ 5 s with `--gl=swangle` |
| World = 3-D, characters = 2-D ink, lens effects, letterbox ≈ 6.5 % | confirmed (ref bars = **6.3 %**) |
| No third-party media committed | true; narration folder empty |

## 2. Findings (✘ = wrong / unverified, fixed in this commit unless noted)
| # | Finding | Evidence | Status |
|---|---|---|---|
| F1 | **Agent never watched the film** (its own note: "sampled every 30 s… did not watch all 13 min"). Every timing/shot-grammar statement was therefore a guess. | audit §Method | ✘ → full pass done, `ANALYSIS.md` |
| F2 | **Shot length wrong.** Doc says "average 4–6 s"; measured **median 2.3–2.8 s**, 220–310 shots, 19–28 cuts/min, constant across the film. | `cuts.csv` @ 0.18/0.3/0.4 | ✘ → documented, SKILL planning rule |
| F3 | **Grade ≈ 45 % too bright and too blue.** Kit stills: RGB(106–116, 100–115, 138–155), V .54–.61, S .26–.28. Reference mean RGB(86,80,95), V .38, S .21. SKILL claimed "moody exposure 0.65–0.85" but nobody measured. | `palette.mjs` | ✔ fixed: exposure .46/.52, `saturation` uniform, tint ≈ neutral → V .42–.49, S .17–.19 |
| F4 | **Ink too thin.** Reference outline ≈ 3.5 % of head width; kit ≈ 2.5 %. | frame comparison | ✔ `INK_K = 1.35` |
| F5 | **Composition wrong:** wide shot is a symmetric standing line-up in the aisle, full body, legs visible, five equal characters. Reference: seated at tables, head-and-shoulders, over-the-shoulder, asymmetric, out-of-focus foreground. | ref 0:02/0:12 vs kit f70 | ✔ shot 1 rebuilt (seated, staggered, eye-level, rack focus); other shots still v1 |
| F6 | **Camera over-claimed.** Doc/skill promise orbit/crane/whip as signature moves; burst test shows mostly slow push-ins and drifts; the 7 m top-down crane in `Showcase` s3 has no counterpart (ref's establishing shot is an elevated wide at modest height). | burst @ 12:50, sheets 0 | ✘ open: s3 should be re-framed |
| F7 | **Title typography wrong.** Ref: small, tracked, *in-world* dust-dissolve title, 3-line card with "…AND FOR HOW LONG?". Kit: big centred caption over crowd, one sentence. | ref 0:50–0:58 | ✘ open (spec in SKILL §7) |
| F8 | **Coverage 4 sets / 1 insert vs ≥ 11 sets / ≥ 9 insert types / story arc.** The kit is a 30 s demo, not a reproduction path for "many videos in this style". Missing: classroom, auditorium+stage with crowd, music room, bus exterior, street, white void, phone/notebook/clipboard/cue-sheet props. | `ANALYSIS.md` §4 | ✘ open → backlog in SKILL §8 |
| F9 | **No numeric QA.** Stills were compared by eye only; no pass/fail metric. | — | ✔ `palette.mjs`, scorecard in SKILL §5 |
| F10 | **Timeline never mapped.** No storyboard-from-cuts; no per-shot ref↔render pairing. | — | ✔ `analyze-video.sh` outputs `cuts.csv` + timestamped sheets; template in SKILL §3 |
| F11 | **Audio ignored.** Narration is continuous (0 silent gaps, −14 LUFS). Edit must follow audio; a silent demo + Bangla captions says nothing about pacing. | ebur128 | ✘ open (needs STT) |
| F12 | **Render budget unstated.** 13:44 = 24 700 frames; at ~3 s/frame on 2 CPUs ≈ 20 h. Only CI chunks/GPU are realistic. | arithmetic | documented |
| F13 | Process doc inconsistency: SKILL says "Stills first" yet gives no still-vs-reference pairing procedure. | SKILL v1 | ✔ rewritten |

## 3. Root causes of the *agent's* behaviour (so the next agent doesn't repeat it)
1. **Pattern-matched the earlier failure** (flat 2-D) and over-corrected into "3-D everything", stopping once the *technique* looked plausible.
2. **Self-assessed quality ("doc says moody")** instead of measuring. Any claim about colour/size/timing must come with a number.
3. **Optimised the demo, not the reproducibility** — hand-tuned 7 shots instead of encoding rules (shot-length, framing, grade targets) that new videos can inherit.
4. **Honest but under-scoped**: it disclosed the sampling limit, then built conclusions on it anyway.

## 4. What changed in this commit
* `scripts/analyze-video.sh` — whole-film evidence report (cuts, stats, colour, bars, loudness, sheets). Verified on the reference.
* `scripts/palette.mjs` — measure your stills vs target.
* `Post.tsx` `saturation` uniform + letterbox 6.3 %; `ENVS` grades re-tuned; `INK_K` ink weight; `Showcase` shot 1 rebuilt.
* `docs/ANALYSIS.md`, this file, `SKILL.md` rewritten (workflow, scorecard, backlog), README updated, new preview.

## 5. Known gaps after v2 (honest list)
* Only shot 1 follows the reference composition; shots 2–7 are v1.
* Shot 3 (crane + title) not reference-like (F6/F7).
* Bus-night grade still S .30 (> ref .21).
* Floor/tables of the cafeteria are simplistic (stools are cylinders, table tops read as ramps from low angle); no props, no turned/profile sprites.
* No audio/captions pipeline, no story/storyboard for the full 13:44, no STT.

## 6. Security note
A GitHub token was pasted in chat. It was only used to push to this repo and is not stored in any file. **Revoke/rotate it** (Settings → Developer settings → Fine-grained tokens) and prefer a token scoped to this single repo with *Contents: read/write* only.
