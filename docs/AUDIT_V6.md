# Audit v6 — an animator's pass: character consistency, acting, blocking, environment richness, shot energy

Method: cloned the repo, `npm ci`, `tsc`, **rendered real stills** (swangle Chrome) of `it-demo` *before touching anything*, pulled 11 frames from the 13:44 reference film (Drive 2, downloaded with the `confirm=t` form because Google shows a virus-scan page for big files) and put them next to ours. Drive 1 is, again, the user's own Bangla engine (zip) → source of *discipline*, never of pixels (iron rule 19). After the fixes: re-rendered the same 9 frames (`docs/preview/v6_before_grid.jpg` vs `v6_after_grid.jpg`), a new 6-beat showcase (`episodes/it-v6.json`, `v6_vicolo_grid.jpg`), ran `npm run check` and the palette gate on all 15 stills.
Honest limits: `transcribe.py` still not executed (no faster-whisper here); no full-length render (CI/GPU); all numbers come from 0.5-scale stills.

## 1. Findings (each one reproduced in a still or in code) and fixes
### Character consistency / physical acting
| # | Finding | Evidence | Fix |
|---|---|---|---|
| D1 | **Ink too thin.** After mip-minification the outline read ~35 % thinner than the film's (the film's heads carry a bold, even line). | side-by-side grid | `INK_K 1.35 → 1.7` |
| D2 | **Gestures were sliders**: arms went pose A → pose B with `ease.soft` — no anticipation, no overshoot, no settle. | `Actor.tsx` | `armCurve()` (12 % anticipation dip, ~6 % overshoot, 0.5 s) |
| D3 | **Only the face "turned"**; shoulders stayed square to the lens, so two people "facing each other" still stood like a passport photo. | two-shot still | torso narrows (−16 %) and slides toward the look direction (`turn`) |
| D4 | **No overlapping action**: head, arms and body moved independently or not at all. | code | head drags opposite to an arm swing, squashes on an expression change (`pop`), nods on speech stress (`mouth` envelope) |
| D5 | **Standing actors were frozen** (only a 3 px breathing bob). | code | weight shift: rotation about the *feet* <1° + 1.8 cm slide, 5-9 s period per person, off while walking |
| D6 | Mitten hands with no thumb. | still | thumb on both hands |
| D7 | Clone crowds: identical height; background people drawn from the *same pool as the principals* → **the hero's twin stood next to him** (blue-hoodie twin in `it-demo` beat 4). | still | `bgPool` excludes the beat's cast, per-person scale 0.94-1.08 |
| D8 | A background barista was always added, even when `itBarista` was the subject → **two baristas in one frame**. | code + still | only if not in `cast` |

### Blocking
| # | Finding | Fix |
|---|---|---|
| B1 | **OTS foreground head was never in frame — in every set since v3.** The foreground mate sat 1.2 m to the side of a lens whose half-width at that distance is 0.74 m. The signature shot of the reference (big blurred head at the frame edge) was silently missing. | `x −0.95 → −0.55` (caffè/piazza/vicolo/cafeteria), hallway `−0.8 → −0.5`; ear/cheek now enter the frame edge |
| B2 | **Line-ups.** Crowd z-range was 0.4 m in the caffè → one row of people (SKILL §5 rejects this itself). | `groupsAt()`: conversation groups of 2-3, turned toward each other, staggered in depth |
| B3 | Principals in `two`/`close`/`ots`/`wide` looked at the lens-ish, not at each other. | `lookBias()` shifts the acting gaze track toward the partner |
| B4 | **Every shot was the same slow push-in** → cuts felt like one move repeated (v5 fixed only the *noise* seed, C3). | `moveVariant()`: push (50 %) · pull-out · lateral truck (parallax) · pedestal rise · push + dutch drift, deterministic per beat; `cam:"push"` forces the classic move |

### Overlays / UI
| # | Finding | Fix |
|---|---|---|
| U1 | Orb timers printed on top of each other in crowd shots (`0:02:04:46`). | nearest-first layout, overlapping labels dropped, 8-frame fade-in |
| U2 | Age stamp collided with the orb label (v5 open item #3). | stamp moves to the top-right when the beat has an orb |
| U3 | **Insert beats dropped captions/stamps/titles entirely** (`overlayFor` was never passed to `NotebookInsert`) and ignored the channel's letterbox (6.5 % vs 6.3 %). | overlay + `bar` passed |
| U4 | Notebook was a static prop. | pen slides in, rides the writing front with hand jitter and a contact shadow, lifts away; page colour moved toward the film's warm-pink paper |

### Environment richness
* **New set `vicolo`** (open item #2): narrow alley, facades with open shutters, doors with warm light and steps, potted plants, wall lanterns, *four laundry lines with swaying clothes*, festoni, a Vespa as an out-of-focus foreground anchor, dust.
* **Caffè got life**: steam off the machine and cups (`Steam` in `fx.tsx`), flickering neon "CAFFÈ", wall clock with a *ticking* second hand, pastry case with cornetti, plants, tricolore.
* `storyboard-from-transcript` mapped the Italian word *vicolo* to `piazza`; now `vicolo|bucato|panni|vespa|stradina|scooter|gatto` → the new set.

### Self-inflicted bug caught by the gate (kept in the log on purpose)
I moved the caffè *orbs* camera to z = 4.8, **outside the front wall (z = 4.2)**: the still came out at V 0.161 and `palette.mjs` FAILed it. Fixed (z = 4.0, fov 46). Rule 9 in action: the number could fail, so I saw it.

## 2. Result
15 stills, all PASS with `--channel=italiano`: mean V 0.328 / S 0.226 (film 0.38 / 0.21). `npm run check` clean (tsc + 4 storyboards).

## 3. Still open (ordered by fidelity gain)
1. Rig is still a billboard: no true profile / back-of-head sprites (the film shows audiences from behind); no tapered limbs; hair does not follow the turn.
2. Caffè *orbs* wide still reads as a single band of people; needs a counter-side seating plan (people *on* the stools, `y` offset).
3. The Vespa reads as a small cart: needs a rounded body (lathe geometry) and a mirror.
4. More inserts (phone, scontrino, newspaper) — only the notebook exists. More Italian sets: trattoria, tram, stazione, campo da calcio.
5. Whisper / word-level timing still untested here; beats are phrase-level.
6. **Secret hygiene:** the same PAT was pasted in chat again. It was used only through a transient URL (the clone's `origin` was reset to the clean URL right after). **Rotate it** — it is now in two conversations.
