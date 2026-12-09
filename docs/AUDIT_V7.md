# AUDIT v7 — animator pass 2 (acting range, body turns, living sets, 10 new characters)

Method: rendered the v6 showcase (`Episode-it-v6`, frames 45/120/200) next to frames of the reference film (1920×1080 VP9, 13:44) and
read them as an animator would: **character consistency, environment richness, expressions, physical acting, blocking, motion,
interaction**. Then read the code that produces each of those frames. Every finding was reproduced in a still *before* the fix and
re-checked in a still *after*.

Honest scope: this pass re-read 3 reference frames (the full-film scan is `docs/ANALYSIS.md` / `AUDIT_V2.md`) and rendered **stills**
(14 frames of the new `it-v7` episode, 7 re-rendered after the fixes), not a full video (~3 s/frame on 2 CPU cores).
Drive 1 is still the user's own flat Bangla engine (zip): a source of *discipline* (behaviour → gesture → validate), never of pixels.

## A. Gaps / bugs found (and fixed)

| # | Where | What an animator sees | Root cause | Fix |
|---|---|---|---|---|
| E1 | `Actor.tsx` | Everybody stands square to the lens; two people "talking" both face camera; no 3/4 | `yaw = atan2(cam − pos)`: pure billboard; body turn existed only in the canvas and only followed the gaze | `facing` channel (keyed, eased 0.35 s): body squash/shift, head features travel to ±1.5, nose bridge appears only when the head turns, billboard yaw +0.42·facing (real perspective foreshortening) |
| E2 | `acting.ts` `EMOTION_FACE` | `shy`, `worried`, `smug` could never be shown | emotions were **aliased** to `smile`, `sad`, `smirk`; only 10 faces | 10 new faces (angry+vein, worried+sweat, awe+sparkle eyes, wink, cry+tears, shy+blush hatch, disgust, shout, pout, smug) = **20 faces**; 7 new emotions; Italian + English keyword inference |
| E3 | `recipes.ts groupsAt` | Background groups are statues: same neutral face, nobody talks or glances | groups set only position + static `lookX` | groups are scenes: turn-taking speaking windows, flapping speaker with Italian gestures, listeners with their own face + nod/tilt, irregular glances, members stand 3/4 toward the group centre |
| E4 | `acting.ts` gestures | A 7–9 s beat holds ONE arm pose, then rests; a held pose is frozen | one `arms` key per beat; no secondary motion | long beats chain 2–3 gestures (never repeating); poses punch on speech stress; 4 new poses (think, fist, clap, beckon), animated clap/beckon |
| E5 | sets | Nothing moves in the world except laundry | no ambient actors/animals | `walkersAt` (1.0–1.4 m/s: crossing lanes, or walking toward the lens down the alley), animated pigeons, cat, flickering candles, steam, ticking station clock |
| E6 | `orbs` framing | Hero stood dead-centre and hid the nearest timer; 40 % of the frame was empty cobbles | hero at x = 0.8·side, no piazza foreground | hero stands to the side and turns toward the crowd; piazza foreground gets pigeons, bicycle, Vespa |
| E7 | `vicolo` | The "Vespa" read as a blue cart | box on two cylinders | modelled Vespa + bicycle with basket |
| E8 | cast / sets | 8 Italian characters, 6 sets: crowds read as clones | — | **+10 characters** (priest, vigile, pizzaiolo, child, signora, tourist, biker, painter, student, gelataia), 6 hat types, beard, freckles, sunglasses, cassock/vest; **+3 sets**: trattoria, mercato, stazione |
| E9 | `storyboard-from-transcript.mjs` | Italian pack could not choose the new sets | keyword table | trattoria / mercato / stazione packs |

## B. Bugs introduced by my own first v7 draft (caught by looking at stills, fixed)

| # | Seen | Cause | Fix |
|---|---|---|---|
| R1 | Child principal: head cut by the frame bottom; as OTS foreground not in frame at all | `Look.size = 0.72` multiplied into scale; recipes assume adult height | principals get `0.9/size` (kid feel, adult framing); extras keep real size |
| R2 | Painter's beard covered the mouth like a mask | polygon started at y = 292 (mouth y = 322) | chin-only polygon below y = 318 |
| R3 | Nose bridge looked like a hook | control point 38 px out | 9–21 px, starts at y = 20 |
| R4 | Sunglasses hid the *cry* | lenses always on the eyes | strong feelings push the glasses up onto the forehead |
| R5 | Station clock = glowing white disc after bloom | unlit white | #a8a4bc |
| R6 | Straw-hat brim swallowed a third of an OTS | brim rx 244 | 206 |

## C. Gates
`npm run check` (tsc + 5 storyboard lints incl. `it-v7`) passes. `npm run qa:v7`: 7/7 stills PASS (mean V 0.325, S 0.235; band V 0.24–0.53,
S 0.10–0.38). New sets stay inside the reference band: violet-dusk key + amber accents.

## D. Still open
* No true profile / back-of-head art: 3/4 is *faked* (feature shift + squash); someone walking **away** from camera still shows a face.
* Hands are mittens with a thumb: no finger poses, no held props (cup, phone, fork). Next: prop attachment on the wrist joint.
* Mouth = opening envelope, not visemes. Background lip-flap is random, not text-driven.
* No seated pose: in trattoria/caffè people stand beside chairs. Needs a `sit` leg pose + lower contact shadow.
* Full-length render and audio mux not done here (CI chunks / GPU).
* **Security**: the PAT pasted into chat must be treated as leaked — rotate it. It was used only via a transient URL; `origin` was reset to the clean URL right after cloning.

## E. Result stills (`it-v7`)
![vicolo](preview/v7_f0045.jpg)
![mercato two-shot](preview/v7_f0130.jpg)
![kid close](preview/v7_f0355.jpg)
![cry](preview/v7_f0585.jpg)
![stazione OTS](preview/v7_f0665.jpg)
![piazza orbs](preview/v7_f0740.jpg)
