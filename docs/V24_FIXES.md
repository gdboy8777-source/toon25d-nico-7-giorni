# V24 — user-feedback fix round (preview review, 11 screenshots + Chalamet refs)

Commit `ed290c3`. User complaints → fixes:

| # | Complaint (Bengali) | Root cause found | Fix |
|---|---|---|---|
| 1 | **"shobar chokh eo shada keno"** (everyone's eyes white) | v23 B2 lid floor 0.42 forced EXPLICITLY-closed faces (sleep/laugh) into flat half-beads; the hero sparkle drew 2-dot clusters under half-closed lids; `blank`/`tiny` eye styles drew big white sclera with pinprick/no pupils | closed faces (`lid ≤ 0.02`) keep a CLEAN closed arc; ONE small highlight only when `eh > 8 && lid > 0.5`; `tiny` pupil 4.8→8.5; `blank` got a 7.5 pupil; `tired` lid 0.36→0.5 |
| 2 | **"shobai float korchhe, vaschhe keno"** (floating / look seated) | shoe soles stopped 36 px above the sprite ground line (fy 884, canvas 960) + shins too short + contact shadow small | fy 884→**918** (soles on the ground line), knee 780→795 (longer shins), Actor contact core 0.6×0.27→**0.86×0.38**, cast shadow 1.15→1.32 & darker |
| 3 | **"phone screen main character er face block kore"** | PhoneScreen 760–860 px tall at mid-face level, inset 140 | H 760→**640** (big 860→720), inset 140→**180**, dropped +60 px, rotateY 9→6° |
| 4 | **"composition eto kharap"** (fg blur head ate 25% of frame) | `fgHead` foreground blur head survived the v23 clamp | **removed entirely** (`fgHead: []`) — depth reads through DOF + crowd bands |
| 5 | **"ekta curl thakbenah — shobchul curly, Timothée Chalamet moto"** | 'curl' style = 6-lobe fringe + ONE antenna ahoge; nicoAfter face too round | 'curl' rebuilt: 11-lobe scalloped curly mop + temple curl masses + inner C-curl texture, **antenna GONE**; nicoAfter: jaw 1→1.35, brow 1.45→1.8, headW 0.98→0.94, eyeW 1.06→1.14 (Chalamet structure), ears 12×19→10×15 tucked |
| 6 | **"ei music ta bg music hishebe add koro, loop e cholbe full video te, narration er tulonay 16× lower"** | music bed = min(0.1·narr, 0.035)·duck ≈ narration/41 and ducked | music = **narration/16 constant** (no duck), loops FULL video, gentle 1 s/1.5 s fades |
| 7 | **"pencil oirokom hoynah"** (pencil looked like an ice-cream cone) | tip cones misaligned on the barrel (independent rotations/offsets) | rebuilt on ONE axis: graphite tip → wood cone → barrel → ferrule → eraser, real proportions |
| 8 | small 'o' mouth = white donut (arrow screenshot) | talkMouth teeth strip (30 px) filled the whole 15 px mouth | teeth only when `o > 9`, height capped at `o·0.55` |

Verification: `docs/v24cmp/` before/after sheets (same beats as the user's 11 screenshots).
