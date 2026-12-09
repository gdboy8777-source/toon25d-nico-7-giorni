# Reference evidence report

source: `video.mp4`  duration: **823.9s**

## Shot grammar (scene-score thresholds)

| threshold | cuts | avg shot s | median s | p10 s | p90 s |
|---|---|---|---|---|---|
| 0.18 | 313 | 2.62 | 2.30 | 1.37 | 4.13 |
| 0.3 | 219 | 3.75 | 2.62 | 1.47 | 8.03 |
| 0.4 | 116 | 7.04 | 2.83 | 1.57 | 20.03 |
| 0.5 | 57 | 14.21 | 6.98 | 1.80 | 42.67 |

0.18 includes whip-pans/flash frames (over-counts); 0.4 only catches hard cuts (under-counts). Truth is in between: use both when planning shot count.

## Colour (picture area, every 3rd second)

* mean RGB **(86, 80, 95)**
* brightness V mean **0.383** (p10 0.235, p90 0.529)
* saturation S mean **0.209** (p10 0.096, p90 0.350)
* check your own stills with `node scripts/palette.mjs out/stills/*.png` or compare with the same crop (cut 6.5 % bars) 

## Letterbox

* top 68px / bottom 68px of 1080 -> **6.3 %** each (`uBar` in Post.tsx)

## Audio

* integrated loudness -14.1 LUFS, LRA 2.4 LU
* silent gaps > 0.6 s (< -40 dB): **0**  (0 => continuous narration/music bed: build the edit around the audio, never leave dead air)
