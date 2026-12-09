# Audit & post-mortem — why the two agent repos never matched the reference video

> **Superseded in part by [AUDIT_V2.md](AUDIT_V2.md)** — this v1 audit sampled only 27 frames; its shot-length ("4–6 s") and grade claims were wrong. Kept for history.

Reference: *"What If You Could See How Long Someone Has a Crush on You"* (1920×1080, 30 fps, 13:44, VP9+Opus).
Repos audited: `crush-timer-remotion` (agent 1) and `crush-timer-remotion-animation` (agent 2).

> **Method / honesty note.** I downloaded the reference video, sampled it every 30 s (27 frames), pulled 4 extra full-res
> frames from busy moments, and read both repos' code, READMEs and the recreation contact-sheets. I did **not** watch all
> 13 minutes frame-by-frame and did not analyse audio. Findings below are therefore about *look & architecture*, which is
> what the sampled frames and the code are enough to prove. Validate shot-timing claims with `scripts/extract-frames.sh`.

## 1. What the reference actually is (the thing both agents missed)

| Layer | What the original does | Evidence in frames |
|---|---|---|
| **Sets** | **Real 3-D perspective rooms**: cafeteria with converging tables, hallway with lockers/window wall, bus with seat rows, glass reflections you can see *through*, ceiling light panels | hallway frame (0:330), bus window frames, 4 differently-angled cafeteria shots |
| **Characters** | **2-D hand-inked sprites** (egg head, dot eyes with heavy lids, wobbly ink line, soft white halo) standing *inside* those 3-D sets | wobbling outline, halo around silhouettes, flat limbs with a highlight stripe |
| **Camera** | A real camera: dolly, orbit, crane, whip-pan, handheld, rack-focus — objects parallax against each other | foreground window mullions slide over characters in the bus shot |
| **Light** | Cool blue-violet key + warm gold accents; god-rays, floor light pools, bloom on orbs/lamps; characters are **shaded by the scene** (blue shadow side, rim light) | dim characters in dark scenes, bright in the lit cafeteria |
| **Lens** | Strong depth-of-field with round bokeh (blurred orbs become discs), dust/snow motes at several depths | blurred foreground heads, orb bokeh at 0:06 / 0:420 |
| **Finish** | Cinemascope letterbox (~6.5 % bars), heavy vignette, animated grain, desaturated grade | black bars in every frame |
| **UI** | Stopwatch labels and "3 YEARS · 2 MONTHS · 11 DAYS" stamps that are **tracked to the 3-D orb** and blur with it | label follows orb in perspective |

**The look is "2D inked cut-outs composited into a 3-D lit world, shot with a real lens".** Not "flat vector paper diorama".

## 2. What went wrong

### Root cause #1 — the wrong mental model, locked in by sparse sampling
Agent 1's ANALYSIS.md samples **1 frame / 6 s** and calls the look *"2.5D cel-shaded paper-diorama"*; agent 2 calls it
*"flat 2D cartoon explainer"*. Both concluded *"it's 2D"* because the **characters** are 2D. Neither tested the
hypothesis against the **environments**. A 6 s sampling interval can't even show parallax (you need ≥2 frames of the same shot).
**Fix:** sample *within* shots (every 0.5 s for 10 representative shots), and answer an explicit checklist
(*Do vanishing points change during a move? Does the foreground slide faster than the background?*) before choosing a tech stack.

### Root cause #2 — camera = CSS transform on a flat layer
Both repos implement the camera as `transform: translate() scale() rotate()` on one div
(`Camera.tsx`: `scale(${s}) translate(...)`; `Scene.tsx`: `camTransform(...)`). A 2-D zoom has **no parallax, no perspective shift,
no orbit, no crane**. It is the single biggest reason the result feels like a slideshow. three.js was never installed
(`@remotion/three`, `three` absent from both `package.json`).

### Root cause #3 — fake 3-D by hand-drawn "one-point projector"
Agent 1's `makeBox()` hand-projects rooms into SVG. It works for static frames but can't move with a camera,
can't be lit, can't occlude sprites correctly and takes ~10× more code per set than real geometry.
Agent 2's `envs1/envs2.tsx` are painted gradients with no geometry at all.

### Root cause #4 — fake depth-of-field
DOF was `filter: blur()` on a *whole* layer or on a *hand-flagged* character (`blur` prop). Real DOF depends on distance from the focal plane
and produces bokeh discs from bright points. Result: the blurry foreground heads look like a Gaussian smear, orbs never turn into discs, and nothing can rack focus.

### Root cause #5 — characters not integrated with the scene
Characters were drawn with fixed colours and a clean 7–9 px vector line:
* no line boil (the original re-draws the outline "on twos" → organic wobble),
* no halo / rim light,
* no scene-driven shading (a character in the dark bus looks identical to one in the lit cafeteria),
* no contact shadow, so they float.

### Root cause #6 — "too clean, too bright, too wide"
The recreation sheets show a bright lavender cafeteria with crisp edges, full-body characters and no letterbox. The original is **darker, moodier, cropped tighter, letterboxed** and
**grained**. Colour grade was approximated by a CSS multiply tint instead of a tone-mapped HDR pipeline, so there is no bloom on gold light, which is the video's signature.

### Root cause #7 — process failures
| Failure | Consequence |
|---|---|
| No side-by-side QA loop (ref frame ↔ recreation frame at same timecode) | drift went unnoticed for 142 shots |
| Storyboard authored from the SRT (text) rather than from cut detection | shot lengths/types invented ("≈5–7 s") |
| Built **breadth first** (142 shots, 17 envs) before the *style kernel* was right | every wrong decision was multiplied 142× |
| Repo 2 commits the extracted narration (`public/narration.webm`, 28 MB) | copyright + repo bloat; repo 1 instead ships an empty `public/audio/` so the preview video is silent |
| CI renders 13-min video in 8 chunks with no still-regression test | wrong look discovered only after hours of rendering |
| No performance budget (SVG filters per character per frame) | local renders impractical, so nobody iterated |

## 3. What this repo changes (fix → file)

| Root cause | Fix | Where |
|---|---|---|
| 1 | Evidence-first workflow + sampling scripts + checklist | `SKILL.md`, `scripts/extract-frames.sh` |
| 2 | Real perspective camera (dolly/orbit/crane/handheld/dutch/rack-focus) | `src/style/camera.ts`, `Stage.tsx` |
| 3 | Real 3-D geometry sets (cafeteria, hallway, bus, stage) | `src/style/envs/index.tsx` |
| 4 | Depth-buffer bokeh DOF + HDR bloom + whip blur in one post shader | `src/style/Post.tsx` |
| 5 | Canvas2D inked rig with line-boil, halo, scene shade, contact shadow; billboarded **into** 3-D | `characterCanvas.ts`, `Actor.tsx` |
| 6 | Tone-mapped HDR pipeline, grade/vignette/grain/letterbox, per-env grade presets | `Post.tsx`, `envs/index.tsx` |
| 7 | Still-first QA script, tiny kernel before breadth, no copyrighted audio | `scripts/stills.mjs`, `docs/STYLE_BIBLE.md` |

## 4. Known gaps in *this* kit (so you can improve it next)
* Characters are front-facing cut-outs; turns are faked with feature-shift + squash (3/4 look). A true side/back view needs extra sprite sheets.
* Sets are low-poly and procedurally textured; the original has richer props (guitar case, notebook, phone, bookshelves).
* Limited arm poses (7) and 10 expressions; no hand-held prop system yet.
* DOF is a single-pass gather (good bokeh, slight halos on thin edges).
* Software-GL rendering is slow (~3 s/frame at 960×540 for crowd shots). Use a GPU machine or GitHub Actions chunks for final output.
