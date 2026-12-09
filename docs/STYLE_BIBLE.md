# Style bible — "2D ink in a 3D world"

## Proportions (canvas 640×960 → 2.0 m tall at scale 1)
* Head: circle r=150 px (≈ 0.31 m), centre (320,250). Head ≈ 35 % of body height.
* Ears: r≈24 bumps at 26 px below centre. Neck 48 px wide.
* Eyes: ellipses 19×24 px at ±54 px, **heavy upper lid line** (8 px ink); `lid` 0.5 = bored, 0.8 = neutral, 1.15 = surprised, 0 = closed arc.
* Brows: 7 px ink, 54 px long, `tilt` > 0 sly/angry, < 0 sad.
* Mouth: 7 px ink line; 10 shapes (flat, smile, smirk, frown, "o", laugh, talk-flap).
* Line: ink `#1c1727`, 7–10 px, redrawn **every 2 frames** with ±1.8 px noise offsets ("boil").
* Halo: 9 px white blur behind the silhouette (alpha = `light.rim`).

## Light & colour
* Key: cool blue-violet; accent: gold `#ffc83a` (HDR core `rgb(2.6,1.9,0.55)` so it blooms).
* Per-environment grade in `ENVS`: exposure 0.66 (cafeteria) → 0.85 (bus); contrast 1.1; tint multiplies toward blue; vignette 0.6–0.75.
* Characters get `shade` (scene shadow colour) on the side away from the light + a vertical falloff, and a multiply `tint` per set.
* Fog = set colour, near 6–14 m, far 22–46 m (atmospheric depth).

## Camera & lens
* Lens 27–36° vertical FOV for dialogue, 40–52° for tight interiors (bus), 42° for crane reveals.
* Camera height ≈ 1.3 m (eye level) for normal shots; crane up to 7 m.
* Moves: dolly 1–3 m over 4–5 s with `inOut` ease; orbit 30–45°; handheld 0.4–1.0 (position ±3 cm, roll ±0.3°).
* DOF aperture 10–45 px @1080p; rack focus 0.9 s ease between targets.
* Whip pan: 8 frames out + 8 frames in, cut at the blur peak.

## Post (order)
DOF gather (44 taps, depth-aware) → whip blur + chroma split → bloom (threshold 0.95) → extended-Reinhard tone-map → gamma → contrast → tint/lift → vignette → grain (±0.035) → fade → 6.5 % letterbox.

## Typography
* Titles: Montserrat 800 uppercase, word-by-word spring pop, key words gold, 5 % dark stroke, soft gold glow.
* Citation tag: Montserrat 600, 19 px, bottom-left.
* Age stamp: numbers 50 px / units small-caps 35 px, running HH:MM:SS clock below.
* Handwriting: Caveat 700. Bangla captions: Noto Sans Bengali 700 on 55 % dark pill.

## Shot rhythm (from reference)
Average 4–6 s. Alternate **wide establishing (dolly in)** ↔ **tight two-shot (rack focus)** ↔ **insert (notebook/phone/stamp)**. One "reveal" crane per act. Light-gold orb in nearly every cafeteria shot.
