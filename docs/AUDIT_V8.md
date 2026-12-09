# AUDIT v8 — crisp ink, auto-focus, 38 faces, hand props, body acting, 3 new sets, 18 new characters

Method: downloaded both Drive inputs (Drive 1 = a **zip of the user's own flat Bangla engine** → source of *discipline*, not pixels; Drive 2 = the 13:44 reference film, 258 MB,
VP9 1920×1080 30 fps) and pulled frames from it. Rendered the v7 showcase (`Episode-it-v7` f90/f150/f740) at 1:1 and read them next to the film as an animator:
*ink edge · halo · what is in focus · acting range · body · props · set richness.* Every finding below was reproduced on a still **before** the fix and re-checked **after**.

![before (v7)](preview/v8_before_v7.jpg)

## A. The "ugly blur" — five separate causes, all fixed
| # | Where | What you see | Root cause | Fix |
|---|---|---|---|---|
| F1 | `camera.ts` + recipes | the *hero* is slightly soft, the partner sharper (or vice-versa) | focus was a **fixed world point** typed in the recipe, not tied to the actor; and `focusDist` was the **Euclidean** distance while the DOF shader compares **view-space depth** → off-axis subjects always a little out of focus | `evalCam` now uses depth along the optical axis; `ActorSpec.focus` (principal) → `Stage` auto-focuses the head when the authored focus was meant for the hero (within 35 %); rack-focus / OTS foreground shots keep their keys |
| F2 | `Post.tsx` | in-focus ink line grainy/soft | every pixel with CoC > 0.7 got a 44-tap randomly-rotated blur, even hero pixels 3 % off the focal plane | **dead zone** (CoC − 1.8 px); blur only above 0.9 px |
| F3 | `Actor.tsx` | close-ups look magnified-bitmap soft | sprite canvas fixed at 640×960 | resolution follows the on-screen size (1 / 1.5 / 2×), only grows during a shot, anisotropy 8 |
| F4 | `Actor.tsx` | staircase edge on the sticker border | `alphaTest` is not anti-aliased by MSAA | `alphaToCoverage` + alphaTest 0.4 |
| F5 | `characterCanvas.ts` | fuzzy white glow smearing the outline | halo = one 9 px gaussian blur of the silhouette | **crisp** pale paper-sticker border (silhouette dilated with 8–12 offset copies, 6 px) + faint soft glow behind it — as in the film |
| F6 | `Post.tsx` | no crispness after MSAA + bilinear | no sharpening | unsharp mask weighted by "in focus" (fades out as CoC grows) |

![crisp hero](preview/v8_cry_crisp.jpg)

## B. Acting / expression upgrade
| # | Gap | Fix |
|---|---|---|
| E1 | 20 faces | **38 faces**: love (heart eyes), dizzy (spiral eyes + orbiting stars), terrified (tiny pupils, shock lines), deadpan, excited (star eyes + grin), embarrassed, proud, confused (`?`), relieved (exhale puff), jealous (side-eye), tired (bags + yawn), hungry (drool), scheming (glint), determined (flame eyes), joy-cry, nervous, gasp (`!`), gloom (vertical lines) |
| E2 | faces only | **comic FX layer** (hearts, sparkles, `?`/`!`, shock lines, gloom lines, dizzy stars, bags, exhale, glint, zzz, notes) that pops in / fades with the expression blend |
| E3 | body never acted | `src/style/motion.ts`: surprise = crouch → stretch → damped squash landing; fear = shiver; sob = shoulder jerks; laugh = jiggle; anger = tremble; tired = slump; relieved = big exhale; love = sway |
| E4 | arms dead while walking (v7 bug) | opposite arm swing, stride bob + squash on footfalls, lean into the walk |
| E5 | secondary motion | shoulders ride the breath, hat lags the head and lifts on a pop, brow flash on speech stress, eye micro-saccades |
| E6 | hands were empty mittens (v7 open item) | **14 handheld props** (espresso+steam, phone, gelato, pizza slice, valigia, umbrella, map, flower, camera, baguette, cane, balloon, newspaper, wine); the arm goes to a `propUp` pose when it holds one |
| E7 | emotion keywords | 18 new IT/EN cue lists (`ti amo`, `aiuto`, `ce l'ho fatta`, `meno male`, `capogiro`, `oddio` …) – specific feelings are tested before generic joy |

![hearts](preview/v8_love_hearts.jpg) ![dizzy](preview/v8_dizzy.jpg) ![joy-cry + baguette](preview/v8_joycry_baguette.jpg) ![nervous + valigia](preview/v8_nervous_valigia.jpg)

## C. Worlds and cast
* **Sets**: `canale` (Venetian canal: scrolling water with lantern reflections, bobbing gondola, arched bridge, striped mooring poles), `gelateria` (glass display of tubs, pendant bulbs, awning, menu board), `pizzeria` (brick, **flickering wood-fired oven**, the giant pizza, checkered tables with candles). Registered in `ENVS`, `recipes.ts` (staging numbers, cameras inside the set) and the Italian STT pack.
* **Cast (+18)**: gondoliere (breton stripes + boater), carabiniere, cameriere (bow-tie, wine), suora, nonno with cane, modella, tourist with camera, **viaggiatore with valigia** (the film's lost-suitcase tourist), gelataio, fornaio (baguette), poeta, bimba with balloon, caffè customer, pizzaiolo with slice, signora with flower, map tourist, umbrella man. New hats: gondolier, carabiniere, top hat.
* Demo: `episodes/it-v8.json` (17 beats, built from the frames of the user's own screenshots: pizza "Wow", lost valigia, "Basta!", golden-light piazza) → `npm run stills:v8`.

![pizzeria](preview/v8_pizzeria_awe.jpg) ![gelateria](preview/v8_gelateria.jpg) ![canale](preview/v8_canale.jpg) ![piazza](preview/v8_piazza.jpg)

## D. Bugs I introduced myself (caught on stills, fixed)
| # | Seen | Cause | Fix |
|---|---|---|---|
| R1 | **green ghost halo on every blurred character** | my first lens-fringe mixed raw (unblurred) R/B into the already-blurred colour | fringe applied at the base sample only, faded out where CoC grows |
| R2 | balloon invisible | props are drawn before the head; the balloon floated behind it | balloon floats beside the head |
| R3 | pizzeria S 0.41, gelateria V 0.58 → **palette gate FAIL** | warm sets too hot / too bright | regraded: `npm run qa:v8` PASS on all sampled stills |
| R4 | canale wide = a row of people at one depth | staging numbers | staggered z; partly improved (see open) |

## E. Gates
`npm run check` (tsc + 6 storyboard lints incl. `it-v8`) passes. `qa:v8` on the sampled stills: all PASS after R3 (mean V 0.44 / S 0.24; band V 0.24–0.53, S 0.10–0.38).

## F. Still open (honest)
* `canale` wide still reads as a line of people along the quay; the hero balloon is only partly visible when the arms are crossed.
* No true profile / back-of-head art (3/4 is faked); hands are mittens with a thumb (no finger poses); mouth = envelope, not visemes; no seated pose.
* Station clock still reads as a ring after bloom (v7 R5 only fixed the white disc).
* Only **stills** were rendered here (≈ 5–8 s each on 2 CPU cores). Full video + audio mux = CI chunks / GPU.
* **Security**: the PAT pasted into chat must be treated as leaked — rotate it. It was used only through a transient URL; `origin` was reset to the clean URL right after the clone and never written to a file.
