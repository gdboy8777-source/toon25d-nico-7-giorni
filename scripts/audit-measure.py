#!/usr/bin/env python3
"""v19 competitor-gap metrics. Pass/fail gate for the look of a render vs the reference film.
  python3 scripts/audit-measure.py --repo 'out/stills/Episode-nico-7-giorni_f*.png'
  python3 scripts/audit-measure.py --repo '...' --seq 5570 5593   # + motion cadence on consecutive stills
Reference numbers were measured on docs/audit_v19/ref_every10s/*.jpg (82 frames, one per 10 s of the 13:44 competitor film).
Both sides: letterbox bars cropped (7 % top/bottom), resized to 320x180 before measuring."""
import argparse, glob, json, sys
import numpy as np
from PIL import Image

TARGET = {  # reference film (measured) and the pass band we ask the repo to reach
    'warm_px':  {'ref': 0.03, 'pass': (0.00, 0.10)},   # share of saturated warm hue pixels (yellow/orange/red/pink)
    'cool_px':  {'ref': 0.26, 'pass': (0.18, 0.45)},   # share of saturated blue/violet pixels
    'green_px': {'ref': 0.00, 'pass': (0.00, 0.04)},
    'mean_V':   {'ref': 0.35, 'pass': (0.28, 0.40)},   # brightness
}

def load(p):
    im = Image.open(p).convert('RGB'); w, h = im.size
    return im.crop((0, int(h * .07), w, int(h * .93))).resize((320, 180))

def hue_stats(p):
    a = np.array(load(p).convert('HSV')).astype(float) / 255
    H, S, V = a[..., 0] * 360, a[..., 1], a[..., 2]
    m = (S > 0.25) & (V > 0.25)
    return {'warm_px': float((((H < 70) | (H > 340)) & m).mean()), 'cool_px': float((((H > 190) & (H < 300)) & m).mean()),
            'green_px': float((((H >= 70) & (H < 170)) & m).mean()), 'mean_V': float(V.mean())}

def mean_of(paths):
    s = [hue_stats(p) for p in paths]
    return {k: float(np.mean([x[k] for x in s])) for k in s[0]}, len(s)

def motion(frames):
    ims = [np.array(Image.open(f).convert('L').resize((480, 270))).astype(float) for f in frames]
    d = [float(np.abs(ims[i + 1] - ims[i]).mean()) for i in range(len(ims) - 1)]
    return {'mean_abs_diff_per_frame': d, 'min': min(d), 'max': max(d), 'frozen_frames(<0.05)': sum(1 for x in d if x < 0.05)}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--repo', required=True); ap.add_argument('--ref', default='docs/audit_v19/ref_every10s/*.jpg')
    ap.add_argument('--seq', nargs=2, type=int); ap.add_argument('--comp', default='Episode-nico-7-giorni'); ap.add_argument('--json')
    a = ap.parse_args()
    rp = sorted(glob.glob(a.repo)); cp = sorted(glob.glob(a.ref))
    if not rp or not cp: sys.exit('no frames found')
    r, rn = mean_of(rp); c, cn = mean_of(cp); bad = 0
    print(f'{"metric":10s} {"repo":>7s} {"ref":>7s}  pass-band      (repo n={rn}, ref n={cn})')
    for k, t in TARGET.items():
        ok = t['pass'][0] <= r[k] <= t['pass'][1]; bad += (not ok)
        print(f'{k:10s} {r[k]:7.3f} {c[k]:7.3f}  {t["pass"][0]:.2f}-{t["pass"][1]:.2f}   {"PASS" if ok else "FAIL"}')
    out = {'repo': r, 'ref': c}
    if a.seq:
        fr = [f'out/stills/{a.comp}_f{n:04d}.png' for n in range(a.seq[0], a.seq[1] + 1)]
        out['motion'] = motion(fr); print('motion (0-255 mean abs diff/frame):', [round(x, 2) for x in out['motion']['mean_abs_diff_per_frame']])
    if a.json: json.dump(out, open(a.json, 'w'), indent=1)
    sys.exit(1 if bad else 0)
