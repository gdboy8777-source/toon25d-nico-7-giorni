import * as THREE from 'three';
import {rng} from './util';

const cache = new Map<string, THREE.CanvasTexture>();

export function canvasTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts?: {repeat?: [number, number]; srgb?: boolean}) {
  const k = key;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts?.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  cache.set(k, t);
  return t;
}

export const radialTex = (key: string, stops: Array<[number, string]>, size = 256) =>
  canvasTex('radial:' + key, size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

export const vGradTex = (key: string, stops: Array<[number, string]>) =>
  canvasTex('vgrad:' + key, 4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

/** big window wall: bright lavender panes, dark mullions, soft sky gradient, faint reflection streaks */
export const windowTex = (key: string, cols: number, rows: number, top: string, bottom: string, glass = 0.5) =>
  canvasTex('win:' + key, 1024, 512, (g, w, h) => {
    g.fillStyle = '#2a2c42'; g.fillRect(0, 0, w, h);
    const pw = w / cols, ph = h / rows, m = 7;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const gr = g.createLinearGradient(0, j * ph, 0, (j + 1) * ph);
      gr.addColorStop(0, top); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.fillRect(i * pw + m, j * ph + m, pw - m * 2, ph - m * 2);
      g.fillStyle = `rgba(255,255,255,${0.12 * glass})`;
      g.beginPath(); g.moveTo(i * pw + m, (j + 1) * ph - m); g.lineTo(i * pw + pw * 0.55, j * ph + m); g.lineTo(i * pw + pw * 0.75, j * ph + m); g.lineTo(i * pw + m + pw * 0.2, (j + 1) * ph - m); g.fill();
    }
  });

export const lockerTex = (key: string, base: string) =>
  canvasTex('lock:' + key, 1024, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = 12, lw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(i * lw, 0, 5, h);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(i * lw + 8, 10, lw - 18, h - 20);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let v = 0; v < 4; v++) g.fillRect(i * lw + lw * 0.25, 28 + v * 9, lw * 0.5, 3);
      g.fillStyle = '#9aa3bf'; g.fillRect(i * lw + lw * 0.7, h * 0.52, 5, 26);
    }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h * 0.5 - 2, w, 4);
  });

export const checkerTex = (key: string, a: string, b: string, n = 8) =>
  canvasTex('chk:' + key, 256, 256, (g, w, h) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect((i * w) / n, (j * h) / n, w / n + 1, h / n + 1); }
  });

/**
 * painterly mottling so flat colours feel like gouache.
 * v16 FIX (animator audit): v15 filled 900 hard-edged RECTANGLES whose colour channels were each 0 or 255 (pure red/green/blue/cyan/yellow smears),
 * on a 256x256 canvas that was STRETCHED over a 10 m wall (no repeat) => every party wall was striped with long horizontal rainbow streaks.
 * Now: neutral (black/white only) soft round blots, seamless (wrap-around), and tagged `userData.tileM` so `Pl` tiles it at ~1.6 m per repeat.
 */
export const paintTex = (key: string, base: string, amp = 0.08) => {
  const t = canvasTex('paint:' + key, 512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 380; i++) {
      const x = r() * w, y = r() * h, rad = 14 + r() * 46, dark = r() > 0.5, a = (0.25 + r() * 0.75) * amp;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const cx = x + ox, cy = y + oy;
        if (cx + rad < 0 || cx - rad > w || cy + rad < 0 || cy - rad > h) continue;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
        const c = dark ? '0,0,0' : '255,255,255';
        gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
    }
  });
  t.userData.tileM = 1.6;
  return t;
};

/** Italian facade: plaster wall with weathering, shuttered windows (persiane), flower box, drying-line hint. 1024x512, 4 bays. */
export const facadeTex = (key: string, wall: string, shutter: string, lit = '#ffcf7a', bays = 4) =>
  canvasTex('facade:' + key, 1024, 512, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    const r = rng(41 + key.length);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 240 : 0},${r() > 0.5 ? 220 : 0},${r() * 0.07})`; g.fillRect(r() * w, r() * h, 8 + r() * 60, 4 + r() * 30); }
    const bw = w / bays;
    for (let f = 0; f < 2; f++) for (let i = 0; i < bays; i++) {
      const cx = i * bw + bw / 2, cy = 120 + f * 220, ww = 70, hh = 118;
      const on = r() > 0.55;
      g.fillStyle = on ? lit : '#232845'; g.fillRect(cx - ww / 2, cy - hh / 2, ww, hh);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - 2, cy - hh / 2, 4, hh); g.fillRect(cx - ww / 2, cy - 2, ww, 4);
      g.fillStyle = shutter; // open shutters on both sides
      g.fillRect(cx - ww / 2 - 34, cy - hh / 2, 32, hh); g.fillRect(cx + ww / 2 + 2, cy - hh / 2, 32, hh);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      for (let k = 0; k < 9; k++) { g.fillRect(cx - ww / 2 - 34, cy - hh / 2 + 6 + k * 13, 32, 3); g.fillRect(cx + ww / 2 + 2, cy - hh / 2 + 6 + k * 13, 32, 3); }
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(cx - ww / 2 - 6, cy + hh / 2, ww + 12, 8); // sill
      if (r() > 0.5) { g.fillStyle = '#4f8a54'; for (let k = 0; k < 7; k++) g.fillRect(cx - 28 + k * 9, cy + hh / 2 - 10 - r() * 8, 7, 12); g.fillStyle = '#d65a6a'; for (let k = 0; k < 3; k++) g.fillRect(cx - 20 + k * 18, cy + hh / 2 - 16, 7, 7); }
    }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, w, 14); g.fillRect(0, 232, w, 5); // cornice + floor line
  });

/** Cobblestones (sampietrini): staggered rounded stones with dark joints. */
export const cobbleTex = (key: string, base: string, n = 10) =>
  canvasTex('cobble:' + key, 512, 512, (g, w, h) => {
    g.fillStyle = '#1f1c33'; g.fillRect(0, 0, w, h);
    const r = rng(5), sz = w / n;
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
      const x = i * sz + (j % 2 ? sz / 2 : 0) + 2, y = j * sz + 2, k = 0.82 + r() * 0.3;
      const c = parseInt(base.slice(1), 16);
      g.fillStyle = `rgb(${Math.min(255, ((c >> 16) & 255) * k) | 0},${Math.min(255, ((c >> 8) & 255) * k) | 0},${Math.min(255, (c & 255) * k) | 0})`;
      g.beginPath(); g.roundRect(x, y, sz - 4, sz - 4, 7); g.fill();
    }
  });

/** Chalkboard / menu with hand-lettered lines. */
export const chalkTex = (key: string, lines: string[], font = 'bold 44px "Trebuchet MS", sans-serif') =>
  canvasTex('chalk:' + key, 512, 384, (g, w, h) => {
    g.fillStyle = '#23302d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6a5136'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = 'rgba(240,236,224,0.9)'; g.font = font; g.textAlign = 'center';
    lines.forEach((l, i) => g.fillText(l, w / 2, 80 + i * 66));
  });
