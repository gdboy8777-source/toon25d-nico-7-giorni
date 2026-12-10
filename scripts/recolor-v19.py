#!/usr/bin/env python3
"""v19 P0-1 one-off palette migration: walls/dado/floor explicit, every other non-emissive warm hex -> grey-violet (same value, S*0.35, hue 255°).
Emissive/accent colours (S>=0.65 or V>=0.85) are kept = the 'practical' warm sources. Idempotent."""
import re, colorsys, sys
EXPL = {'#ead4a0': '#6a6b82', '#e6cf9c': '#62647c', '#5f9a84': '#3b4a5c', '#b09a86': '#5b5a6e', '#b29c86': '#5b5a6e', '#d6d3cf': '#8a8aa0'}
def conv(m):
    h = m.group(0).lower()
    if h in EXPL: return EXPL[h]
    r, g, b = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    H, S, V = colorsys.rgb_to_hsv(r, g, b); d = H * 360
    if S > 0.2 and (d < 70 or d > 330) and S < 0.65 and V < 0.85:
        r, g, b = colorsys.hsv_to_rgb(255 / 360, S * 0.35, V)
        return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))
    return h
for f in sys.argv[1:]:
    s = open(f).read(); open(f, 'w').write(re.sub(r'#[0-9a-fA-F]{6}\b', conv, s))
