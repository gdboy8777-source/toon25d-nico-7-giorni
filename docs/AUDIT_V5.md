# Audit v5 — Italian channel, what v4 still got wrong, what changed

Method: cloned the repo, `npm ci`, `tsc`, **rendered real stills** (swangle Chrome) of every episode before and after the change, read every source and script file, downloaded both Drive inputs and looked at them (not at descriptions of them), extracted frames of the 13:44 reference film for side-by-side checks.
Honest limits: `transcribe.py` was **not executed** (faster-whisper is not installable in this sandbox); `storyboard-from-transcript` was run on a hand-written Italian transcript. No full-length render (≈ 20 h on 2 CPUs; use CI chunks / GPU).

## 0. How the user's two links were read (v5 reading, same as v4 — but the target language changed)
* Drive 1 = a zip: the user's own **Bangla "ছায়া-কাট" engine** (stories → roles → behaviour → perform → validate → QA). It shows *what the user values*: acting, validators that can fail, deterministic seeds, Bangla-first details. **Its art style (flat shadow-cut scenes, bubbles, flat sprites) must not be reused.**
* Drive 2 = the 13:44 reference film (1920×1080, 30 fps). **Art style + animation of every new channel = this film.**
* New in v5: the new channel is **Italian**, not Bangla. v4 built a Bangla channel; v5 adds `channels/italiano.json` and everything an Italian film needs, on the same reference look.

## 1. Bugs found (reproduced / proven from code) and fixed
| # | Bug | Evidence | Fix |
|---|---|---|---|
| C1 | **"Never the same gesture twice" was documented (v4 SKILL/CHANNEL_STYLE) but not implemented**: `act()` had a `lastGesture` parameter and `compileBeat` never passed it. | grep: no caller | `compileEpisode()` threads per-actor gesture memory beat→beat (`ActingOut.gestureUsed`) |
| C2 | **Bangla `না\b` could never match**: JS `\b` is ASCII-only, Bengali letters are not `\w`, so there is never a boundary after them. Same family: Italian `è / città / perché` are cut mid-word by `\b`. | regex test | `tok()` = Unicode-aware look-arounds (`\p{L}\p{M}\p{N}`); Bangla stems stay substring patterns |
| C3 | **Every shot started with the identical handheld shake** (noise sampled at t=0 with fixed keys) → consecutive cuts felt like one take. | `camera.ts` | `CamSpec.seed`, set from the beat seed |
| C4 | `AgeStamp` printed **"1 years"** (no singular), only EN/BN units. | code | singular/plural table for en / bn / **it** (`1 anno · 2 anni`) |
| C5 | `Caption` hard-coded the Bengali font for every language. | code | font by channel language |
| C6 | Unknown `channel` id fell back to `night-toon` **silently** (a typo gave an Italian film Bangla numerals). | `channelOf` | console warning listing valid ids |
| C7 | The crowd pool was *all* `LOOKS` incl. Bangla specials (a Bangla nani in an English cafeteria). | `recipes.ts` | pools by language (`it`, `bn`, generic) |
| C8 | `storyboard-from-transcript` fell back to env `cafeteria` for any language; no Italian pack; numerals only digits/English/Bangla words. | code | `it` pack (Unicode regex, env: caffe/piazza/stage/bus, Italian number words, `minuti/secondi`) + `defEnv` per pack |
| C9 | CI gated **every** episode against the *default* channel's palette band. | `render.yml` | per-episode `--channel` |
| C10 | CI stitch produced a **silent** video with no hint how to get the narration back (`public/audio/*` is git-ignored, render uses `--muted`). | `render.yml` | `scripts/mux-audio.sh` (loudnorm −14 LUFS like the reference) + note in the workflow |
| C11 | Latin fonts were loaded with `latin` only (no `latin-ext`) → ń, ő, € … fall back; fine for Italian accents but not for names. Chalkboard texture used a web font that may not be loaded when the cached canvas is first drawn. | code | `latin-ext`; system font for baked textures |
| C12 | `letterbox` was 0.065 in night-toon while the measured reference value is 0.063 (docs said both). | channels / ANALYSIS | italiano = 0.063 (measured) |
| C13 | (process) `source scripts/setup-linux-libs.sh \| tail` runs in a subshell and loses `LD_LIBRARY_PATH` — I hit it myself in this audit; the script header documents it, the symptom is an opaque Chrome "libnspr4.so" error. Still true: **never pipe the sourced script**. | repro | documented in SKILL §9 (kept) |

Not bugs but verified OK: `Timeline` order (acting sorts keys before `K()`), `pmod` seed fix (v4 B1), texture dispose (v4 B2), narration-law numbers.

## 2. What v5 adds
* **Channel `italiano`** (`lang: it`, Latin numerals, letterbox 6.3 %, palette band V .24–.53 / S .10–.38, `acting.gestureBoost 1.6`).
* **Two Italian 3-D sets** in the reference look (dim violet dusk key + warm amber accents, real geometry, bokeh lamps, DOF):
  * `caffe` — bancone with marble top, espresso machine, bottle shelves, chalk menu, stools, marble tables, window onto the dusk piazza, pendant lamps.
  * `piazza` — *ora blu*: cobblestones, three shuttered ochre/rose/cream palazzi (procedural facade texture), bell tower, fountain, lampposts with gold bokeh, festoni of bulbs, café tables with parasols.
* **Italian cast** (same pale-ink faces, culture carried by hair/clothes/accessories): `itNonna itNonno itBarista itRagazza itRagazzo itMamma itTifoso itNerd` + rig accessories `cap` (coppola), `mustache`, `apron`, `scarf`.
* **Italian gesture vocabulary** (new arm poses + text cues): `purse` (mano a borsa — "ma che vuoi?!", questions), `shrug` ("boh", "forse", "chissà"), `heart` ("cuore", "mamma", "giuro"). Italian personalities (`itBarista` 0.8 gesture rate, `itNonna` slow blinks …).
* Italian text understanding in the acting layer (emotion inference, numbers → pointing, greetings → wave).
* `episodes/it-demo.json` (original 30 s script, 12 beats) and `episodes/it-cast.json` (cast test sheet). Previews: `docs/preview/v5_it_grid.jpg`, `v5_it_cast.png`.
* Tooling: `mux-audio.sh`, `npm run check` lints all three demos, `qa:it`, per-channel CI gates.

## 3. Palette result (scripts/palette.mjs, `--channel=italiano`, 8 stills of it-demo)
All PASS; mean V 0.325 / S 0.215 (reference 0.38 / 0.21). Italian sets are intentionally a bit darker (night bar, *ora blu*). Before the exposure retune two stills failed at V 0.239.

## 4. Still open (ordered by fidelity gain)
1. Rig: tube arms + mitten hands, hair strand lines, tapered ink, back-of-head / profile sprites (the film shows audiences from behind). Outlines are still thinner than the film's close-ups.
2. More Italian sets: vicolo (alley with laundry lines), trattoria, tram/Vespa street, stazione, scuola, campo da calcio. Only caffe/piazza (+ the generic bus/stage/hallway/cafeteria) exist.
3. Props/inserts: phone, clipboard, results table, newspaper, "scontrino". Only the notebook exists. `AgeStamp` and orb timer overlap in a close shot with both (see `v5_it_grid`, 3rd tile) — stamp should move below the orb when `orb` is on the same beat.
4. Whisper word timestamps (`--words`) exist but beats are phrase-level; Italian STT quality needs `--model medium`.
5. A restrained-palette check for the **warm** accents: gold orbs in caffe hit bloom hard on 0.5-scale stills; verify at full scale on a GPU render.
6. **Secret hygiene:** the PAT used for this audit was pasted in chat. It was only used through a transient URL (the clone's `origin` was reset to the clean URL immediately; nothing written to files). **Rotate it.**
