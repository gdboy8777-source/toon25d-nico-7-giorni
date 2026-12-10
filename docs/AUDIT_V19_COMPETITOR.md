# AUDIT v19 — Competitor gap report (animator audit, frame-by-frame)

**Reference (competitor):** `What If You Could See How Long Someone Has Crush on You_.mp4` — 13:43.93, 1920×1080, 30 fps, VP9 (Drive folder you shared).
**Subject:** this repo, `Episode-nico-7-giorni` at commit `c7705cb` (v18) — 266 beats, 687.6 s, 6 sets, never rendered as a film.
**Companion files:** [AGENT_PROMPT_V19.md](AGENT_PROMPT_V19.md) (paste into your agent) · [`scripts/audit-measure.py`](../scripts/audit-measure.py) (pass/fail gate) · [`docs/audit_v19/`](audit_v19/) (all pictures + raw numbers)

---

## 0. Short summary (Banglish)

Tomar repo **technically onek advanced** (DOF, bloom, ink line, 38+ face, 6 set), kintu competitor-er video-er sathe dekhle **"film" na, "tech demo"** lage. Karon:

1. **Mood/colour ulta** — competitor = thanda violet-grey dusk, shudhu practical light (holud orb/lamp) warm. Tomar = ochre-holud wall + sobuj dado + 1.5× exposure = "school cartoon", "cinematic" na. (warm pixel **23.5 % vs 3.9 %**, cool **12.8 % vs 23.7 %**)
2. **Shunya jagat** — competitor-er ghor-e 30-40 jon, stadium-e 500+ jon. Tomar classroom-e 5 jon, corridor-e 0 extra. Duniya khali.
3. **Camera ekই shot** — 75 % shot close-up, shob ekই 3.1 m lens, shob ekই push-in. Competitor: low angle, over-shoulder, back-of-head, top-down prop insert, window/TV/galaxy/stadium inserts.
4. **Acting shudhu mukh** — duijon-i ekই choto "o" mouth, body statue-r moto shoja, hat jhule thake. Competitor: hat-e phone/watch/pen/violin case — *hands do story*.
5. **Face over-designed** — blush + lash + nose + under-eye + cheek lines + brow ticks. Competitor face = dot eye + 1 brow line + 1 mouth line. Tomar face-e artifacts: cheek "scar", nose hook, "donut" neck ring, floating ahoge wire.
6. **Visual metaphor nei** — competitor-er pura idea (orb, timer, galaxy, notebook) visual; tomar film = talking heads in rooms.
7. **Process problem** — 18 ta audit, protiti "fixed" bole, kintu ekdin-o full film render hoyni → motion kokhono dekha hoyni. v19 e **age full-film preview render + numeric gate** lagbe.

Rhythm/edit timing (median shot 2.35 s vs 2.3 s) **already competitor-er moto** — oita thik ache, chhuo na.

---

## 1. Method (what I actually did)

| Step | Detail |
|---|---|
| Competitor | downloaded full 246 MB file; 82 frames (every 10 s) → 10 contact sheets ([`competitor_sheets/`](audit_v19/competitor_sheets/)); full-res frames at t=95 s, 240 s; per-frame motion diff on 3 segments; scene-cut scan |
| Repo | `npm install`, ran the repo's own `scripts/setup-linux-libs.sh`, **rendered 16 real stills** with `scripts/stills.mjs --comp=Episode-nico-7-giorni` (one per env×framing pair that exists in the storyboard) + **24 consecutive frames** (f5570–5593) for motion. Source read: `camera.ts`, `epshot.ts`, `recipes.ts`, `characterCanvas.ts`, `liceo.tsx`, `tod.ts`, `Post.tsx`, `motion.ts` |
| Numbers | `scripts/audit-measure.py` (hue/brightness on bar-cropped 320×180, motion = mean abs luma diff between consecutive frames) |
| Limits (honest) | no narration audio in the repo → **audio/lip-sync not audited**; I rendered stills at 0.5 / 0.4 scale on a 2-core box (≈15 s/frame), so *fine linework at 1080p* is judged from 960×540; the competitor is a *different story*, so I compare **craft**, not content; scores in §3 are my professional judgement, not measurements |

---

## 2. Side-by-side evidence (left = competitor, right = your repo)

### 2.1 Wide room — mood, crowd, grade
![classroom](audit_v19/cmp_01_classroom_wide.jpg)
* Competitor: cold navy-violet, soft top-lit pendant lamps, **40+ extras** filling the lower third as a layered, out-of-focus crowd, giving scale and pressure. Title type sits *in* the set.
* Repo: sunny ochre/green classroom, **5 extras**, floor is a beige carpet texture, strong wide-lens stretch on the desks (bottom right), green window glow blob top right. Reads "kids' game", not "film".

### 2.2 Corridor
![hall](audit_v19/cmp_02_hall_wide.jpg)
* Competitor: lockers as a strong leading line, glossy floor with **reflections + window light shafts**, a few characters at depth with **props** (violin cases). One warm accent = the gold orb.
* Repo: flat warm beige floor, no reflection, no light shafts on the floor, two characters in a row, uniform lighting.

### 2.3 Bedroom
![bedroom](audit_v19/cmp_03_bedroom_wide.jpg)
* Competitor: one warm desk lamp + cool window = **motivated 2-colour lighting**; characters sit in poses with instruments.
* Repo: see the `v18_sets_after.jpg` family — a hero tiny in bed, string lights + bloom ball, lighting is "violet everywhere".

### 2.4 World scale
![crowd](audit_v19/cmp_04_crowd_exterior.jpg)
* Competitor uses a **crowd of hundreds** as a visual metaphor (the whole idea of the film). Repo's piazza has ~10 people on a flat cobble plane.

### 2.5 Insert / prop shot
![insert](audit_v19/cmp_05_insert_prop_shot.jpg)
* Competitor: top-down **hands holding a phone** (mitten hands, readable UI, cast shadow, wood texture, citation chip). A real object in a real world.
* Repo: a black phone-shaped overlay parked at the frame edge next to a face.

### 2.6 Close-up face language
![close](audit_v19/cmp_06_close_character.jpg)
* Competitor: head = **plain pale disc**, **dot eyes + 1 brow + 1 mouth stroke**, one thick uniform ink line with a soft pale outer glow; the head *tilts, leans, overlaps* the other head (depth cue).
* Repo: blush ovals, eyelashes, double lid lines, separate nose on turns, small o-mouth, collar **ring** below the chin; both heads are upright and parallel to the screen.

### 2.7 Two-shot / body acting
![two](audit_v19/cmp_07_two_shot.jpg)
* Competitor: body is *doing something* (checking a watch, holding a phone, carrying a case), head tilted, eyes closed in a smile, strong leading lines.
* Repo: two characters stand square to camera, arms hanging, **identical "o" mouths**, no prop, no weight shift; edge of frame is empty.

### 2.8 Motion strip (repo, f5570→f5590, one dialogue shot)
![motion](audit_v19/repo_motion_sequence_f5570-5590.jpg)
Only the mouth changes. The foreground girl is cut by the left edge for the whole shot. The sweater collar is a hollow ring.

---

## 3. Scorecard (subjective, 0–10)

| Area | Competitor | Repo v18 | Gap |
|---|---|---|---|
| Colour script / mood | 8 | **3** | −5 |
| Lighting (motivated, practical accents) | 8 | **4** | −4 |
| Set density / crowd / scale | 9 | **3** | −6 |
| Camera variety & composition | 8 | **3** | −5 |
| Visual metaphor / inserts / graphics | 9 | **3** | −6 |
| Character design (ink, silhouette) | 8 | 6 | −2 |
| Facial acting | 8 (minimal, precise) | 5 (busy, repetitive) | −3 |
| Body acting / props / hands | 7 | **3** | −4 |
| Motion feel (ease, holds, overlap) | 8 | 6 | −2 |
| Edit rhythm (median shot) | 8 | **8** | 0 |
| Render tech (DOF, bloom, grain) | 7 | 7 | 0 |

---

## 4. Measured numbers

| Metric (bar-cropped, 320×180) | Competitor (82 frames) | Repo v18 (16 frames) | Verdict |
|---|---|---|---|
| warm hue px (yellow/orange/red/pink, S>.25) | **3.9 %** | **23.5 %** | FAIL (6×) |
| cool hue px (blue/violet) | **23.7 %** | **12.8 %** | FAIL |
| green px | 0.5 % | 2.8 % | ok (but the 'dado' is green) |
| mean brightness V | 0.359 | 0.421 (+17 %) | FAIL |
| median shot length | 2.3 s | 2.35 s | **match** |
| close-up share | — (varied) | **75 %** (wide 14 %, two 9 %, ots 2 %) | too uniform |
| extras per shot | 25–40 / 500+ | 5 (aula), 3 (party), 0 (corridor, bedroom, bath) | FAIL |
| single-cast beats | — | 154 / 266 (58 %) | many solo talking heads |
| Motion in a dialogue shot (mean |Δluma|/frame) | holds 0.04–0.5, moves 1.5–3.5 (bell-shaped ease) | 3.2→3.7→1.1 over 23 frames; **never below 1.0** | camera never rests |

Raw: [`metrics_v18_baseline.json`](audit_v19/metrics_v18_baseline.json). Re-run any time:
```bash
python3 scripts/audit-measure.py --repo 'out/stills/Episode-nico-7-giorni_f*.png' --seq 5570 5593
```
(Caveat on motion: the repo frames have film grain and the competitor is VP9-compressed, so the *floor* of the two numbers is not strictly comparable; the *shape* — competitor holds still then moves, repo is always moving — is.)

---

## 5. Findings, with root cause and fix  (P0 = do first)

### P0-1 · Colour script is the opposite of the reference
* **Cause:** `src/style/envs/liceo.tsx:88,175` `wallTex('aula-wall','#5f9a84','#ead4a0')` (green dado + ochre wall), `src/style/tod.ts:16` day grade `exposure ×1.5`, tint warm `[1.03,1.01,0.96]`. `channels/italiano.json` states target V .38 / S .21 but nothing enforces it.
* **Fix:** build one palette: walls `#4a4c62 … #6a6b82` (grey-violet), dado `#3b4a5c`, floor `#5b5a6e`; *only* practical sources are warm (`#ffcf5a` orb/lamp, window `#f2e0c0` at 20 % intensity). Daytime = same palette lifted 15 %, not ochre. Reduce exposure; add `saturation 0.8`.
* **Accept:** `audit-measure.py` → warm ≤ 10 %, cool 18–45 %, V 0.28–0.40.

### P0-2 · Empty world
* **Cause:** `epshot.ts:119` `crowd = party 3 / aula 5 / else 0`; `recipes.ts` `crowdAt()` places ≤ 4 extras per band.
* **Fix:** instanced low-res extras (`res:0.3`) — 30–40 in the classroom/cafeteria, 12–20 in corridors (walkers both ways, standing groups at lockers), 100+ in the party; put them 3 depth bands deep so the DOF blur makes a bokeh crowd. For a "hero moment" (the whole school) add one stadium-scale shot of 300+ sprites as `InstancedMesh` billboards.
* **Accept:** every `wide`/`two` shot ≥ 12 visible heads; the classroom wide ≥ 30.

### P0-3 · Camera vocabulary is one move
* **Cause:** `epshot.ts` close recipe: `camAt(S0, 0.46, 3.1, eye)`, `fov 27`, `pushed(a, c.push)` (≈0.5 m/4 s, `recipes.ts:17`), `handheld 0.5`, `dof 34` for 199 beats.
* **Fix:** add 8 close-shot variants chosen by `seed` + lint to forbid the same one twice in a row: (a) low angle up, (b) high angle down, (c) over-shoulder w/ back of head, (d) profile 90°, (e) extreme close (eyes only), (f) static locked (no push), (g) slow pull-out, (h) dutch. 30–40 % of shots must be **static or nearly static** (competitor holds).
* **Accept:** `storyboard-lint` prints per-variant histogram; no variant > 25 %; no two identical neighbours.

### P0-4 · No real inserts / visual metaphors
* **Cause:** only face close-ups + a phone overlay plane (`episode/screens.tsx`).
* **Fix:** add an `insert` beat type rendered as an *object in the 3D world*: top-down hands on phone / notebook page with handwriting / pen on paper / watch / violin case / TV with a mini scene / big bar-chart on a board / window-reflection shot. One insert every ≈ 25–30 s (`channels/italiano.json: insertEverySec` is 40 and unused).
* **Accept:** ≥ 20 insert beats in the film; each uses a hand mesh with a *grip pose*.

### P1-5 · Faces: simplify to the reference language
* **Cause:** `characterCanvas.ts` (1553 lines) draws blush (L1239, 40+ presets `blush:true`), lashes, under-eye bags, `puffy`, jaw contours, nose on turn (L1414), brow ticks. Visible bugs in my frames: grey **cheek "scar"** line on Nico-before (f1468); **purple tick marks** across Nico's forehead (f249) = hair strand marks drawn over the skin; nose hook on 3/4 turn.
* **Fix:** a `styleMode: 'minimal'` default: eyes = solid ellipse; brow = single line (thickness varies with emotion); mouth = single stroke/D shape; **no blush, no lashes, no nose** except an explicit `character.female` *lash tick* of 2 px at the outer corner. Kill the cheek-contour stroke and under-eye bags unless `Look.jaw>0.4` *and* shot is an extreme close-up.
* **Accept:** 20 random face stills at 0.5× look like `ref_frames/comp_t95s.jpg`: no stray line crossing the cheek.

### P1-6 · "Donut" neck ring
* **Cause:** `characterCanvas.ts:951–960`: for non-jacket tops it draws `circlePts(HX, nb-6, 66, 21, 26)` as a full ellipse **outlined** in `bt` ink → a hollow ring under the chin (see f2262, f5361, all 5570–5593).
* **Fix:** draw a *half*-ellipse behind the chin (collar back) + a front V; no closed ring outline; neck column 12 px shorter.

### P1-7 · Body acting: statues
* **Cause:** default `pose: 'stand'`, `arms: rest`; `gesture` appears on only **6 of 266 beats**, `phone` on 5; `emoMotion` only runs on emotion change; speech sway ≈ 3 px.
* **Fix:** (1) every speaking beat gets a *hold-prop or gesture* from a pool (hand on hip, arms crossed, hold phone/coffee/book, check watch, tuck hair); (2) weight shift every 1.5–3 s (`dx ±0.02 m`, torso `rz ±0.02`); (3) head tilt 3–8° toward partner on questions; (4) overlap/lag: head lags body by 3 frames; (5) **ban identical mouth shapes** — viseme set of ≥ 4 shapes, speakers differ.
* **Accept:** gesture/prop on ≥ 70 % of dialogue beats; `mouth` histogram of both speakers differs.

### P1-8 · Lighting model
* **Fix:** every set gets (a) one cool key through windows with floor light-shafts (additive planes, low alpha), (b) one **named practical** (orb/lamp/exit sign) in warm gold with 12 px bloom, (c) **glossy floor** (planar reflection at 0.15 or a cheap mirrored sprite copy + roughness blur), (d) a soft pale **outer glow ring around characters** (competitor ink = thick dark line + 6 px pale halo; the repo's `rim` is a warm orange). 

### P2-9 · Camera motion polish
* **Observed:** every shot starts at its fastest (3.7) and decelerates; handheld never stops (never < 1.0). Competitor: still holds, then a *bell-shaped* move. Hypothesis (verify): `c.whip` transition + `ease.out`.
* **Fix:** per-shot `motion: 'hold' | 'push' | 'pull' | 'drift'`; 35 % hold (handheld 0.08 only); use `inOut` cubic for pushes with 0.3 s lead-in; keep whip only on ≤ 10 % of cuts.

### P2-10 · Framing mistakes seen in stills
* Foreground OTS head cut by left edge for the whole shot (f5570–5593).
* Close shot of seated Nico: head floats over a desk edge, neck hidden (f1468, f2073, f2573 = "head on desk").
* Window glow blob top right of classroom wide (f1389); strong lens stretch (fov too wide) — use fov ≥ 24 and move the camera back.
* Floating **ahoge wire** on Nico (f1468): the curl is drawn behind the head, reads as an antenna. Attach at the crown, thicker, with a loop (see competitor t=95 s).
* Hands = bare mitten circles (see 2.7); give each character a "hand style" (mitten + 1 thumb) and 5 poses (point, hold, fist, open palm, relax).

### P3-11 · Process
* 19 audit docs; none could catch the issues above because they were about *bugs*, not *look*. Add the numeric gate (`audit-measure.py`) to CI (`.github/workflows/stills.yml`) and fail on FAIL.
* **Render a full 540p preview film at least once per version** (CI job; ~20 k frames; shard across 8 jobs × 2.5 k frames) and look at it with sound; v18 says "no full render was started".
* Keep `README.md` short (it is 11 KB of changelog); move history to `docs/CHANGELOG.md`.
* `private-source.tar.enc` (22 MB) is committed: agents cannot read it; consider removing or documenting.
* **Security:** the GitHub token pasted in chat should be revoked now and replaced with one scoped to this repo only.

---

## 6. Order of work (what to expect)

| Phase | Items | Why first |
|---|---|---|
| A (1 day) | P0-1 palette + P0-2 crowd | largest visible change per hour; the 2 numbers to move first |
| B | P0-3 camera variants + P0-4 inserts | removes the "talking heads" feeling |
| C | P1-5 faces, P1-6 neck, P1-7 acting | polishes what the viewer stares at |
| D | P1-8 lighting, P2 polish, P3 process | finish |

After each phase: re-render the 16 key frames (`npm run stills:nico` list in the agent prompt) + the 24-frame sequence, run `audit-measure.py`, and **paste the before/after pair next to `audit_v19/cmp_*.jpg`**.

---

## Status (end of the first v19 implementation pass)

Measured with `scripts/audit-measure.py` on the 16 key frames (`--scale=0.5`, same frame numbers as the baseline), before → after:

| metric | v18 baseline | after v19 | pass band | |
|---|---|---|---|---|
| warm px | 0.226 | **0.034** | ≤ 0.10 | PASS |
| cool px | 0.132 | **0.279** | 0.18–0.45 | PASS |
| green px | 0.026 | **0.003** | ≤ 0.04 | PASS |
| mean V | 0.421 | **0.375** | 0.28–0.40 | PASS |

Before/after pairs: `docs/audit_v19/after_P0_*.jpg`, insert/stadium stills `after_P0-4_insert_*.jpg`, numbers `metrics_v19_after_P0.json`.

**Done (rendered and looked at)**
* **P0-1 colour script** – grey-violet walls/dado/floor/desks (`liceo.tsx`, `italianDecor.tsx`, via `scripts/recolor-v19.py`), cold set grades (sat 1.5→1.1, warm tint removed), `tod.ts` day = same palette ×1.15, sat ×0.8 (no ×1.5 / warm tint). Warm only from practicals.
* **P0-2 crowd** – `fillCrowd()` in `epshot.ts`: extras sampled inside the camera cone, 3 depth bands behind the principal, `res 0.3`, corridor walkers both ways. `node scripts/crowd-count.mjs` (heads inside the frustum, occlusion not tested): aula wide median 42 (min 38), aula two 16, aula ots 11; corridor wide 27, two 21; party wide 55, party two 24; stadium shot 420 instanced billboards (`stadio` env, beat "tutti quelli del liceo"). **Exceptions:** `camera_nico` / `bagno_nico` (private rooms) intentionally have no crowd; party wides with `empty:true` (min 1); `piazza` wides keep the old 13.
* **P0-3 camera** – 9 close variants (`cv`: std/low/high/ots/profile/xcu/locked/pullout/dutch) + `motion` (hold/push/pull/drift) authored by `scripts/assign-camera.mjs`, consumed in `epshot.ts` / `recipes.motionCam` (cubic in-out + 0.3 s lead, `CamSpec.lead`). Lint now prints the histogram and **fails** on a variant > 25 %, equal neighbours, hold < 35 % (now 41 %), whips > 10 % (6.8 %). Largest share: std 16 %.
* **P0-4 inserts** – `src/style/envs/inserts.tsx`: 3-D table + mitten hands (5 poses), phone with readable chat UI, notebook, writing with pen (progressive handwriting), wrist-watch, instrument case, bar-chart board, rainy window reflection. 22 inserts (one per ≈ 29 s; `insertEverySec` 40→36 is now a lint **error**).
* **P1-5 (partly)** – `STYLE.mode = 'minimal'` (default): no cheek blush (except strong-flush emotions), no cheek contour, no under-eye bags, no nose hook on turns. **P1-6** – collar is now back half-ellipse + front V, no closed ring (f5361, f5570 checked).
* **P1-7 (partly)** – every speaking beat gets a gesture (`acting.ts`), weight shift every 1.5–3 s with dx ±0.02 m / rz ±0.02, question → head tilt ≈ 6°.
* **P3** – `audit-measure.py` in `stills.yml` (job fails on FAIL), new `preview.yml` (540p, 8 shards, with sound, joined), changelog moved to `docs/CHANGELOG.md`.

**Still open (not claimed as done)**
* **Hold-shot motion acceptance (mean |Δ| < 0.5)** is *not* demonstrated: the 24-frame sequence f5570-5593 still shows 3.1–5.9 mean |Δ|/frame. Film grain (floor ≈ 3 at 0.4 scale), redrawn crowd sprites and the faster weight shift all contribute; I did not separate them. Needs a grain-off still run on a `hold` beat.
* P1-5: single brow line / one mouth stroke / "outer lash tick only for female" were **not** implemented (only the removals above); the forehead ticks on f249, the ahoge wire ("attach at the crown, thicker, looped") and the ≥ 4 visemes with different sequences per speaker are untouched.
* P1-7: gesture is guaranteed by code on every speaking beat, but the "≥ 70 % of dialogue beats show a gesture or prop" test was not measured on the render; head-lags-body-by-3-frames overlap is not implemented; held props (coffee/book) not added.
* P1-8 lighting: no named-practical bloom pass, no floor light shafts / glossy floor reflection, no pale outer halo on characters (rim is still the old one).
* P2: OTS foreground head cut-off, seated-neck framing, green glow blob in f1389 not re-checked; wides still use `fov+2` of the old table (≥ 24 holds).
* Inserts: hands are blocky (sleeve boxes read as grey bars), objects sit small in frame (camera lowered to 0.72 m after the last render – not re-rendered), no "TV with mini scene".
* Profile variant is only a max body/head turn (sprites are camera-facing billboards, no true 90° view).
* Split pieces (beats > 5 s) get a rotated camera variant from `split.ts`, not covered by the lint.
* The 540p preview workflow was written but not run (needs `SOURCE_PASSPHRASE`); no full film was rendered.
* Security: the GitHub token pasted in chat should be revoked.
