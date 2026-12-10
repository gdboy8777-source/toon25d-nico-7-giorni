# toon25d — a Remotion style kit for **2D inked characters in a real 3D world**

Reverse-engineered from the animated explainer *"What If You Could See How Long Someone Has a Crush on You"* after auditing two earlier
agent attempts (see **[docs/AUDIT_POSTMORTEM.md](docs/AUDIT_POSTMORTEM.md)**). The earlier repos treated the video as flat 2-D with a CSS-zoom "camera".
The original is **2-D hand-inked sprites standing inside real 3-D sets, filmed with a real lens** — this kit does exactly that.

![preview](docs/preview/contact.jpg)

> Version history (v2 … v19) lives in **[docs/CHANGELOG.md](docs/CHANGELOG.md)**; the latest audit is **[docs/AUDIT_V19_COMPETITOR.md](docs/AUDIT_V19_COMPETITOR.md)**.

## Make another video in 4 commands
```bash
python3 scripts/transcribe.py narration.mp3 analysis --lang it --model medium # phrase timings (Italian; use --lang bn for Bangla)
node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mine.json --channel=italiano
node scripts/storyboard-lint.mjs episodes/mine.json                        # art-direct, then lint
npx remotion studio                                                        # Episode-mine (register it in src/Root.tsx)
```

## What you get
| | |
|---|---|
| **3-D sets** | cafeteria, hallway, night bus (snow outside), spotlight stage, caffè, piazza, vicolo, **trattoria, mercato, stazione (v7)** — real geometry, fog, light pools, god-rays |
| **2-D character rig** | Canvas2D procedural: egg head, heavy-lid eyes, 20 expressions, 15 arm poses, body yaw, 6 hats, walk cycle, 12 cast presets, ink *line-boil*, white halo, scene-driven shading, contact shadow |
| **Real camera** | dolly · orbit · crane · handheld · dutch · rack-focus (focus targets in world space) |
| **Lens/post (one shader)** | depth-buffer bokeh DOF, HDR bloom (gold orbs/lamps), whip-pan blur + chroma split, tone-map, grade, vignette, grain, 6.5 % letterbox |
| **Tracked 2-D UI** | stopwatch labels that follow 3-D orbs in perspective and blur with the lens; kinetic titles; age stamp; citation tag; Bangla captions; CSS-3D notebook insert |
| **Process** | [`SKILL.md`](SKILL.md) (agent skill: how to reverse-engineer a video into this style), [style bible](docs/STYLE_BIBLE.md), frame-extraction + still-QA scripts, CI |

## Quick start
```bash
npm install
npm run dev                                   # Remotion Studio
bash scripts/analyze-video.sh ref.mp4 analysis # whole-film evidence report (cuts, colour, audio, sheets)
node scripts/palette.mjs out/stills/*.png      # measure stills vs reference targets
node scripts/stills.mjs 70 175 380 --scale=0.5 # QA stills -> out/stills
npx remotion render Showcase out/showcase.mp4 --gl=angle     # full 30 s demo (GPU) – use --gl=swangle on CPU-only boxes
# minimal Linux without root:  source scripts/setup-linux-libs.sh
```
The 30 s `Showcase` composition has 7 shots (wide dolly, rack-focus close-up, crane reveal + kinetic title, hallway walk, bus orbit, spotlight, notebook insert).

## Write your own shot
```tsx
import {Stage, ShotSpec} from './style/Stage';
const shot: ShotSpec = {
  env: 'cafeteria', dur: 4.5,
  cam: {a:{pos:[0,1.3,6.4], look:[0,1.4,-3], fov:32}, b:{pos:[0,1.28,3.4], look:[0,1.4,-3]}, handheld:.4, dof:16, focus:[{t:0,p:[0,1.4,-3]}]},
  actors: [{look:'curlKid', at:[0,-3], legs:true, face:K([[0,'neutral'],[2,'smirk']]), orb:{timer:239}}],
};
// <Sequence from={…} durationInFrames={…}><Stage shot={shot}/></Sequence>
```
Add a character: new entry in `LOOKS` (`characterCanvas.ts`). Add a set: new component + entry in `ENVS` (`envs/index.tsx`) with bg/fog/grade/light/tint.

## Layout
```
src/style/  Stage · Actor · characterCanvas · camera · Post · fx · envs/ · Overlays · textures
src/episode Episode · recipes · types   (storyboard → shots)
episodes/   demo.json (original 27.6 s script) · your storyboards
src/        Showcase (v1/v2 demo) · Root
docs/       AUDIT_POSTMORTEM · STYLE_BIBLE · preview/
scripts/    analyze-video.sh · transcribe.py · narration-law.py · storyboard-from-transcript.mjs · storyboard-lint.mjs
            stills.mjs · palette.mjs · compare.sh · extract-frames.sh · setup-linux-libs.sh
```

## Notes
* No third-party audio/video is included. Put your narration in `public/audio/` (git-ignored).
* Rendering is WebGL: ~3 s/frame at 960×540 on 2 CPU cores with software GL for crowd shots; far faster on a GPU.
* The kit is a style foundation, not a finished clone: see "Known gaps" in the audit doc.
