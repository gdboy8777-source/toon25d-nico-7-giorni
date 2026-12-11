# Full episode render — v24.2 (2026-12-11)

Run: `48780625488` — **success** (20 render shards + stitch + QA).
Comp: `Episode-nico-7-giorni` (266 beats, 20884 frames @ 30fps, 1080p, H.264 + AAC 192k, loudnorm I=-16:LRA=7:TP=-1.5).

## ⬇️ Download (final video, 384.8 MB)

**https://github.com/gdboy8777-source/toon25d-nico-7-giorni/actions/runs/48780625488/artifacts/16534224713**

(>100 MB files cannot live in Git — the video ships as the `final-video` Actions artifact; sign in as the repo owner. Run page with contact sheets + QA: https://github.com/gdboy8777-source/toon25d-nico-7-giorni/actions/runs/48780625488 )

## v24.2 changes in this render
- **BG music a touch louder** — narration/10 (was /16; user: "ektu barao"), still 20 dB under the voice, loops the full video.
- v24.1 carried over: no blob eyes (curl temple masses removed), no white dots under closed eyes (filled under-eye crescents), pencil tip tracks the writing point.

## QA in the render
The stitch job ran ffprobe (duration/codec/frames), volumedetect, blackdetect (d=0.2) and freezedetect (>3 s) on the final MP4 and
uploaded `qa-report` + `contact-sheets` artifacts — see the run page. Job conclusion: success.
