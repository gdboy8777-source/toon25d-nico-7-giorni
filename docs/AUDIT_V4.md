# Audit v4 — what was wrong in v3, what was fixed, what is still open

Method: cloned the repo, `npm ci`, `tsc`, **rendered real stills** (swangle Chrome), ran every script against real inputs (and against deliberately broken input),
read every source file, compared stills with frames of the 13:44 reference film, and read the user's own Bangla engine ("ছায়া-কাট Studio v3", the zip from Drive) to see what it does that this kit could not.
Honest limits: `transcribe.py` was **not executed** here (faster-whisper not installable offline); lint / palette / storyboard-from-transcript / stills / libs script were executed. No full-length render was attempted (≈ 20 h on 2 CPUs).

## 0. Inputs the user gave (so nobody repeats my first misreading)
* Drive file 1 is **not a video**: it is a zip of the user's own Vite/React project — a flat 2-D "shadow-cut" Bangla engine (stories → roles → behaviour → perform → validate → QA). Its *art* is **not** the new channel's art.
* Drive file 2 is the 13:44 reference film (1920×1080, 30 fps) — the same film this kit was reverse-engineered from. **The new channel's art style and animation = this film.**
* So v4 = *reference art style* + *the Bangla engine's strengths* (performance/behaviour layer, validators, Bangla-first typography) — not the other way round. See `CHANNEL_STYLE.md`.

## 1. Bugs found (all reproduced) and fixed
| # | Bug | Evidence | Fix |
|---|---|---|---|
| B1 | **Negative seed ⇒ eyes permanently wide open.** `(frame + seed*47) % 118` is negative in JS; the blink curve then returns values ≫ 1. Seeds are derived from `at[0]*7+at[1]*13`, i.e. negative for most seated actors. This is very likely the "creepy bars" eyes earlier audits blamed on eye size. | arithmetic + code | `pmod()`, seed sanitised in `drawCharacter` |
| B2 | **GPU texture leak**: every `<Actor>` made a canvas + `CanvasTexture`, never disposed → a 300-shot episode leaks ~3000 textures. | `Actor.tsx` | dispose on unmount |
| B3 | Unknown `cast` / `env` / `face` crashed deep inside three.js (`LOOKS[x]` undefined) with no beat number. | broken json test | `validateStoryboard` (runtime) + lint (same rules, names read from source) |
| B4 | `framing:"insert"` without `insert` data silently rendered a cafeteria close-up. | `Episode.tsx` | validation error |
| B5 | `Episode` used `sb.fps`, `Root` used the constant 30 → desync if a storyboard sets fps. | `Root.tsx` | `epFps(sb)` everywhere |
| B6 | **Bangla typography broken**: `FONT_DISPLAY` (Montserrat) and `FONT_HAND` (Caveat) are Latin-only → Bangla titles/orbs/notebook fell back to a system font; uppercase+letter-spacing breaks conjuncts; no Bangla numerals. | still render | font stacks with Noto Sans Bengali / Atma, `numerals:'bn'`, Bangla age-stamp units |
| B7 | `setup-linux-libs.sh`: `set -e` + `cd` in a *sourced* script (moves you to /tmp/libs, kills your shell on failure); hard-coded .deb URLs (404 after a point release); "newest in pool" needs a newer glibc than the host. | I hit the cwd bug; then hit the glibc bug with my first fix | looks the packages up in the index of the host's own Debian/Ubuntu release |
| B8 | `stills.mjs`: output name `f0030.png` for every composition (second comp overwrites first); `@remotion/bundler|renderer` imported but undeclared; no range check. | code | `<comp>_f0030.png`, declared deps, range check, non-zero exit |
| B9 | ffmpeg: scripts expected `node_modules/ffmpeg-static` which is not a dependency; **Remotion's bundled ffmpeg is a stripped build** (no `select`/`tile`/`rawvideo`) so it cannot replace it; `palette.mjs` hard-failed. | ran it | `ffmpeg-path.sh` resolver; `palette.mjs` decodes PNG in pure Node |
| B10 | `transcribe.py` hard-coded `base.en` (English-only!) → Bangla narration = garbage; raw ImportError; `storyboard-from-transcript.mjs` only knew English keywords → a Bangla script became 100 % "cafeteria close/ots/two". | code + test | `--lang bn`, multilingual models, `--words`; keyword packs `en`/`bn` |
| B11 | The same thresholds lived in SKILL.md, lint, palette and docs → they drift. | grep | `channels/*.json` is the single source (runtime, lint, palette) |
| B12 | CI: frame range hard-coded (896), only `Showcase`, no check gate, `scale` input empty off-dispatch. | workflow | `frames-of.mjs`, `check` job on every push (tsc + lint + palette gate), any composition |
| B13 | A running timer restarted at every cut (each beat re-sets `orb`). | demo | `orb:"cont"` + lint warning |
| B14 | Bus two-shot "close": camera 1 m from two heads → two giant overlapping faces. Notebook insert fell **outside** the palette band (S 0.05 → FAIL). Bus grade V 0.235 → FAIL. | stills + gate | re-framed, warm-lit paper, exposure |
| B15 | **Not human**: eyes slid instead of jumping, faces changed in one frame, blink every exactly 118 frames, mouth flap = `sin(frame)` unrelated to words, no head language. | code | `src/perform/acting.ts` + rig blend/saccade/blink channels |
| B16 | Process: the PAT was stored in `.git/config` of my clone by `git clone https://user:TOKEN@…`. | `git remote -v` | reset to a clean URL; pushes use a transient URL; **rotate the token** |

## 2. What v4 adds
* **Acting layer** (`src/perform/acting.ts`): author the *feeling* (`emo`, `emo2`, `react`, `gaze`, `gesture`, `speaker`), the engine adds irregular blinks, glances, saccades, expression arc (anticipation → target → drift), nods/tilts/headshakes, meaning-based gestures, speech-envelope mouth (Bangla-aware). Deterministic (seeded) → CI-safe.
* **Channel system** (`channels/night-toon.json`, `reference.json`): language, numerals, letterbox, shot grammar, palette band.
* **Bangla-first**: fonts, numerals, `--lang bn` transcription, keyword pack, six Bangladeshi cast presets (same pale-ink faces, different hair/clothes), `episodes/bn-demo.json`.
* **Validation + gates** that can fail: runtime storyboard validation, lint (names from source), palette gate (per channel), CI.

## 3. Still open (ordered by fidelity gain)
1. Rig: tube arms + mitten hands, hair strand lines, tapered ink, back-of-head / profile sprites (the film shows audiences from behind).
2. Sets: classroom/library + bookshelf insert ("STRANGERS" spines in the film), auditorium rows, bus exterior, street, white-void diagram. Only cafeteria / hallway / bus / stage exist; Bangladeshi sets (tea stall, lane, ghat) are not built.
3. Props/inserts: phone, clipboard, results table, poster. Only the notebook exists.
4. Whisper word timestamps are produced (`--words`) but beats are still phrase-level.
5. Full-length render needs GPU / CI chunks.
6. `docs/ANALYSIS.md` numbers were not re-measured in v4 (reference film is the same; v3 numbers stand).
