# AUDIT v16 — "ugly blur / grain / noise" (render-quality pass on `Episode-nico-7-giorni`)

Method: rendered real frames of the film (`npm run stills:nico`) **1:1**, zoomed 3x with nearest-neighbour, and encoded a 30-frame clip with the CI flags
to measure bitrate. Every finding was reproduced on a still **before** the fix and re-checked **after** (before/after in `docs/preview/v16_*.jpg`).
No full render was started — this pass only changes the look/quality, so the next full render is the *last* one.

## Findings (all fixed)

| # | Symptom the user saw | Root cause (file) | Fix |
|---|---|---|---|
| Q1 | "grain/noise texture, everything looks dirty" | `Post.tsx`: `hash(vUv*uRes + uFrame*1.7)` white noise, amplitude ±3.5 %, **new random value every pixel every frame** | Triangular **dither only** (±1.2/255, kills banding) + a whisper of luma grain that changes **on threes**, shadows only |
| Q2 | "ugly blur", noisy bokeh that shimmers | DOF gathered 44 *raw* taps with a **per-frame random rotation** → salt-and-pepper noise inside every blurred area | Taps read a **pre-filtered colour pyramid** (full → 1/4 → 1/8 res) and use a **fixed** per-pixel rotation (interleaved-gradient noise) → smooth, temporally stable bokeh |
| Q3 | Coloured horizontal streaks in the blurred background (party set) | `textures.ts › paintTex`: 900 hard **rectangles with channels each 0/255** (pure R/G/B/C/Y smears) on a 256² canvas **stretched over a 10 m wall** | Neutral soft round blots, seamless, **tiled at 1.6 m** (`Pl` reads `userData.tileM`) |
| Q4 | Dashed lines running across bedroom / corridor / classroom walls | `liceo.tsx › wallTex`: 900 dots on a **regular lattice** `((i*97)%w,(i*53)%h)` stretched 3× wider than tall → rows of dashes | Seeded random speckle, horizontal wrap, **tiled with square texels** (`userData.tileAspect`) |
| Q5 | Milky white fog over the bedroom wide, hero washed out | 3 m additive `Gl` sprite for the hall door sits near the lens | 1.9 m |
| Q6 | Orange "ghost outline" outside the hair | v13 rim light painted over the **outermost 8 px = the ink line** | Rim moved **inside** the ink stroke, 4.5 px wide — black contour intact |
| Q7 | Banding / ring of dots around lamps | bloom = 14 point taps on 2 rings | Bloom reads the pre-filtered pyramid, jittered ring |
| Q8 | 16 visible ghost copies on whip-pans | 16 evenly spaced taps | 28 jittered taps on the pyramid |
| Q9 | Chroma blocks / ringing around ink (JPEG intermediates) | `remotion.config.ts`: JPEG q92 (4:2:0 chroma in the *intermediate*) | **PNG** frames (CI also passes `--image-format=png`) |
| Q10 | Frame edges flat | `uVig` uniform declared but **never used** | gentle vignette applied |
| Q11 | **3.8 GB** for 11:27 | Q1+Q2 (un-compressible noise) at CRF 16 | CRF 18 + `x264-preset=slow`; measured **17× smaller** on the same 30 frames (7.6 MB → 0.45 MB) |

Also: `sin()`-based hash (precision patterns on SwiftShader) replaced by arithmetic IGN.

## Performance note
The first fix used `generateMipmap` on the half-float target: **+2.9 s/frame** on the software GL the CI uses. Replaced by two tiny downsample passes
(1/4 and 1/8 res): 20-frame test 1:19 (old) → 1:35 (new). Do **not** switch back to driver mipmaps.

## Checklist for your own agent's double check
1. `npm run stills:nico` → zoom a blurred background 3×: must be smooth, no salt-and-pepper, no coloured streaks.
2. Walls (frames 2800, 3400, 1650): no dashed rows, no lattice.
3. Hero hair/jaw: black ink line unbroken, thin orange rim *inside* it.
4. Encode 30 frames with the CI flags: ≈15 KB/frame on static dialogue shots.
5. Still open (art, not rendering): the split-screen/phone shots (frame 800) are very dark; sprite faces of far extras are blurred to mush by design (DOF).
