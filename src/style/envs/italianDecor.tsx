/**
 * v18 Italian set dressing for the five Nico sets.  The v17 rooms were bare boxes (blank wall = "blank purple rectangle", blank bathroom wall
 * filling half the frame, empty corridor).  Every set now has authentic, readable Italian detail built from the same primitives (no images):
 *   aula      lavagna with Dante, crocifisso, tricolore, ritratto del Presidente, tavola periodica, Colosseo print, cattedra, plants on the sills
 *   corridoio fluorescent ceiling strips, bacheca, vetrina dei trofei, plaque "Liceo Scientifico G. Galilei", panche, Uomo Vitruviano, tricolore, bidello's trolley
 *   camera    Vespa poster, Italy map, football scarf, chitarra, bookshelf, sneakers, football, skateboard, Moka on the shelf
 *   bagno     bidet + toilet, scaldasalviette (towel radiator), washing machine, shelf with products, bath mat, plant, framed print, frosted window
 *   festa     neon "SALUTE!", tricolore bunting, disco ball, speakers, buffet (pizza boxes, Aperol bottles, cups), tricolore balloons, cassa + vinyl
 */
import React from 'react';
import * as THREE from 'three';
import {canvasTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb} from './italy2';

type V = [number, number, number];
const L: V = [0, Math.PI / 2, 0];   // plane on the LEFT wall (faces +x)
const R: V = [0, -Math.PI / 2, 0];  // plane on the RIGHT wall (faces -x)
const RED = '#c8323c', GRN = '#2f8f4e', WHT = '#f3efe6';

const Tex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => canvasTex(key, w, h, draw, {srgb: true});

const Flag: React.FC<{p: V; rot?: V; s?: number}> = ({p, rot, s = 1}) => (
  <group position={p} rotation={rot}>
    <Cy p={[0, 0, 0]} r={[0.012, 0.012]} h={0.9 * s} c="#4f4b5a" seg={6} rot={[0, 0, Math.PI / 2]} />
    <Bx p={[0.0, -0.2 * s, 0.02]} s={[0.3 * s, 0.2 * s, 0.01]} c={GRN} /><Bx p={[0.3 * s, -0.2 * s, 0.02]} s={[0.3 * s, 0.2 * s, 0.01]} c={WHT} /><Bx p={[0.6 * s, -0.2 * s, 0.02]} s={[0.3 * s, 0.2 * s, 0.01]} c={RED} />
  </group>
);

const Plant: React.FC<{p: V; s?: number; c?: string}> = ({p, s = 1, c = '#3f8a4e'}) => (
  <group position={p} scale={s}>
    <Cy p={[0, 0.12, 0]} r={[0.13, 0.09]} h={0.24} c="#b5603d" seg={10} />
    {[[0, 0.42, 0, 0.17], [-0.1, 0.34, 0.05, 0.12], [0.11, 0.36, -0.03, 0.13], [0.02, 0.55, 0.02, 0.11]].map(([x, y, z, r], i) => <Sp key={i} p={[x, y, z]} s={[r, r * 1.25, r]} c={i % 2 ? c : '#2f7a45'} />)}
  </group>
);

/* ============================================================================================ AULA */
export const AulaDecor: React.FC = () => {
  const board = Tex('d-lavagna', 512, 192, (c, w, h) => {
    c.fillStyle = '#25382f'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // v21 A7: 34px script + monospace scribbles + 40 dust smears read as glyph NOISE at render distance. Bigger Dante, one clean formula line, fewer smears.
    // v22 CRIT-P11: 46px filled the board so completely that wides cut it mid-word ("Nel mezzo de…") — 36px keeps it whole.
    c.fillStyle = 'rgba(244,244,234,0.92)'; c.font = 'italic 36px serif'; c.fillText('Nel mezzo del cammin', 34, 56); c.fillText('di nostra vita…', 68, 98);
    c.font = '28px monospace'; c.fillText('x² − 5x + 6 = 0', 280, 152);
    c.strokeStyle = 'rgba(244,244,234,0.75)'; c.lineWidth = 3; c.beginPath(); c.arc(90, 156, 26, 0, 6.3); c.moveTo(90, 156); c.lineTo(116, 156); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 12; i++) c.fillRect((i * 149) % w, (i * 79) % h, 34, 3); // chalk dust smears
  });
  const table = Tex('d-tavola', 160, 220, (c, w, h) => {
    c.fillStyle = '#f1ead8'; c.fillRect(0, 0, w, h); const cols = ['#b7acd8', '#e8b04a', '#7bb36a', '#5a9ad8', '#a86ac8'];
    for (let r = 0; r < 7; r++) for (let k = 0; k < 9; k++) { if ((r < 2 && k > 0 && k < 8) || (r >= 5 && k === 0)) continue; c.fillStyle = cols[(r + k) % cols.length]; c.fillRect(8 + k * 16, 22 + r * 26, 14, 22); }
    c.fillStyle = '#2a2f55'; c.fillRect(8, 6, w - 16, 10);
  });
  const colosseo = Tex('d-colosseo', 200, 140, (c, w, h) => {
    c.fillStyle = '#f2b46a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f8d9a0'; c.beginPath(); c.arc(150, 38, 20, 0, 6.3); c.fill();
    c.fillStyle = '#857e9c'; c.beginPath(); c.ellipse(100, 100, 82, 26, 0, 0, 6.3); c.fill(); c.fillRect(18, 62, 164, 38);
    c.fillStyle = '#5b566a'; for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) c.fillRect(24 + k * 14.5, 66 + r * 11, 8, 8);
    c.fillStyle = '#fff'; c.fillRect(0, h - 22, w, 22); c.fillStyle = '#2a2f55'; c.font = 'bold 14px sans-serif'; c.fillText('ROMA  ·  COLOSSEO', 36, h - 7);
  });
  const ritratto = Tex('d-ritratto', 96, 120, (c, w, h) => { c.fillStyle = '#c9c4d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3040'; c.fillRect(30, 70, 36, 50); c.fillStyle = '#e2bfa0'; c.beginPath(); c.ellipse(48, 46, 18, 22, 0, 0, 6.3); c.fill(); c.fillStyle = '#9a9aa4'; c.beginPath(); c.ellipse(48, 30, 19, 11, 0, Math.PI, 0); c.fill(); });
  return (
    <group>
      {/* back wall: blackboard (wood frame + chalk tray), crocifisso, ritratto, tricolore */}
      <Bx p={[-0.4, 1.85, -6.46]} s={[3.5, 1.4, 0.05]} c="#78728a" />
      <Pl p={[-0.4, 1.85, -6.43]} s={[3.3, 1.2]} map={board} />
      <Bx p={[-0.4, 1.17, -6.4]} s={[3.5, 0.05, 0.1]} c="#69647a" />
      {[-1.2, -0.7, 0.4].map((x, i) => <Bx key={i} p={[x, 1.2, -6.38]} s={[0.07, 0.02, 0.02]} c={i === 1 ? '#f4d98a' : '#f4f4f0'} />)}
      <Bx p={[-0.4, 2.95, -6.45]} s={[0.07, 0.36, 0.03]} c="#3f3b4a" /><Bx p={[-0.4, 3.04, -6.45]} s={[0.26, 0.06, 0.03]} c="#3f3b4a" />
      <Pl p={[-2.9, 2.2, -6.45]} s={[0.55, 0.7]} map={ritratto} />
      <Bx p={[-2.9, 2.2, -6.47]} s={[0.62, 0.77, 0.03]} c="#59546a" />
      <Flag p={[2.2, 2.2, -6.4]} s={1.15} />
      {/* teacher's desk + chair */}
      <group position={[-0.4, 0, -5.55]}>
        <Bx p={[0, 0.76, 0]} s={[1.5, 0.05, 0.75]} c="#89829b" /><Bx p={[0, 0.38, -0.3]} s={[1.4, 0.72, 0.04]} c="#6b667a" />
        {[-0.7, 0.7].map((x) => <Bx key={x} p={[x, 0.38, 0]} s={[0.04, 0.72, 0.7]} c="#6b667a" />)}
        <Bx p={[-0.4, 0.82, 0.05]} s={[0.32, 0.05, 0.24]} c="#d9534a" /><Bx p={[0.2, 0.83, -0.05]} s={[0.26, 0.06, 0.2]} c="#2f5a8a" />
        <Cy p={[0.55, 0.88, 0.1]} r={[0.04, 0.035]} h={0.12} c="#e8e6f0" seg={10} />
      </group>
      {/* right wall: periodic table, Colosseum print, hooks with jackets */}
      <Pl p={[4.96, 1.9, -3.6]} s={[1.1, 1.5]} rot={R} map={table} />
      <Pl p={[4.96, 1.9, -1.9]} s={[1.4, 1.0]} rot={R} map={colosseo} />
      <Bx p={[4.94, 1.9, -1.9]} s={[0.03, 1.08, 1.48]} c="#59546a" />
      {[-0.2, 1.0, 2.2].map((z, i) => <group key={z}><Bx p={[4.92, 1.55, z]} s={[0.06, 0.05, 0.5]} c="#59546a" /><Bx p={[4.84, 1.1, z]} s={[0.1, 0.8, 0.34]} c={['#2f5a8a', '#b5453f', '#4a4a56'][i]} /></group>)}
      {/* windowsill plants + a globe on the left */}
      {[-4.4, -1.4].map((z) => <Plant key={z} p={[-4.82, 1.08, z + 0.5]} s={0.8} />)}
      <Bx p={[-4.86, 1.04, -1.4]} s={[0.22, 0.04, 2.0]} c="#d8d2c4" />
      <group position={[4.5, 0, 3.8]}><Cy p={[0, 0.5, 0]} r={[0.02, 0.02]} h={1.0} c="#3a3a40" seg={6} /><Sp p={[0, 1.15, 0]} s={[0.22, 0.22, 0.22]} c="#4a82b8" /></group>
      <Gl p={[2.6, 2.9, -2.4]} s={2.4} c={[255, 236, 210]} />
    </group>
  );
};

/* ============================================================================================ CORRIDOIO */
export const CorridoioDecor: React.FC = () => {
  const plaque = Tex('d-targa', 256, 80, (c, w, h) => { c.fillStyle = '#2d3a5e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#bab0d6'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#f3e7c4'; c.font = 'bold 22px serif'; c.fillText('LICEO SCIENTIFICO', 32, 34); c.font = '20px serif'; c.fillText('“Galileo Galilei”', 56, 62); });
  const vit = Tex('d-vitruvio', 128, 160, (c, w, h) => { c.fillStyle = '#e9dcb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#423f4a'; c.lineWidth = 2.5; c.beginPath(); c.arc(64, 82, 48, 0, 6.3); c.stroke(); c.strokeRect(24, 38, 80, 80); c.beginPath(); c.moveTo(64, 50); c.lineTo(64, 100); c.moveTo(30, 74); c.lineTo(98, 74); c.moveTo(64, 100); c.lineTo(48, 130); c.moveTo(64, 100); c.lineTo(80, 130); c.stroke(); c.beginPath(); c.arc(64, 44, 8, 0, 6.3); c.stroke(); });
  const trofei = Tex('d-trofei', 192, 128, (c, w, h) => { c.fillStyle = '#2a2236'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(190,210,240,0.16)'; c.fillRect(0, 0, w, h); for (let s = 0; s < 2; s++) { c.fillStyle = '#43404a'; c.fillRect(6, 44 + s * 54, w - 12, 5); } [[30, 44], [78, 44], [136, 44], [50, 98], [112, 98]].forEach(([x, y], i) => { c.fillStyle = i % 2 ? '#d9b44a' : '#c0c4cc'; c.beginPath(); c.moveTo(x - 12, y - 28); c.lineTo(x + 12, y - 28); c.lineTo(x + 7, y - 8); c.lineTo(x - 7, y - 8); c.fill(); c.fillRect(x - 3, y - 8, 6, 8); c.fillRect(x - 9, y - 2, 18, 3); }); });
  return (
    <group>
      {/* fluorescent strips down the ceiling (emissive) + soft glow */}
      {[1.2, -2.2, -5.6, -9.0, -12.2].map((z) => <group key={z}><Bx p={[0, 3.27, z]} s={[0.34, 0.04, 1.6]} c="#f4f7ff" unlit mul={1.6} /><Gl p={[0, 3.0, z]} s={1.6} c={[225, 235, 255]} /></group>)}
      {/* right wall furniture */}
      <Pl p={[2.66, 1.6, -3.2]} s={[1.5, 1.0]} rot={R} map={trofei} />
      <Bx p={[2.64, 1.6, -3.2]} s={[0.05, 1.1, 1.6]} c="#69647a" />
      <Pl p={[2.66, 2.35, -6.2]} s={[1.3, 0.4]} rot={R} map={plaque} />
      <Pl p={[2.66, 1.7, -7.8]} s={[0.75, 0.95]} rot={R} map={vit} />
      <Bx p={[2.64, 1.7, -7.8]} s={[0.04, 1.02, 0.82]} c="#4f4b5a" />
      {[-0.4, -6.9, -9.8].map((z, i) => <group key={z}>
        <Bx p={[2.38, 0.46, z]} s={[0.4, 0.06, 1.5]} c="#78728a" />{[-0.65, 0.65].map((o) => <Bx key={o} p={[2.38, 0.22, z + o]} s={[0.36, 0.44, 0.05]} c="#3a3a44" />)}
        {i === 0 ? <Bx p={[2.34, 0.62, z + 0.3]} s={[0.3, 0.22, 0.4]} c="#2f5a8a" /> : null}
      </group>)}
      <Plant p={[2.25, 0, 1.6]} s={1.5} c="#3f8a4e" /><Plant p={[-2.3, 0, -10.8]} s={1.3} />
      <Flag p={[2.62, 2.7, -1.2]} rot={[0, -Math.PI / 2, 0]} s={1.1} />
      {/* bidello's cleaning trolley far down the hall: bucket + yellow sign */}
      <group position={[-2.0, 0, -11.2]}><Bx p={[0, 0.35, 0]} s={[0.5, 0.7, 0.4]} c="#2f5aa0" /><Bx p={[0.0, 0.95, 0.05]} s={[0.3, 0.45, 0.02]} c="#f2cf3a" /><Cy p={[0.2, 0.9, 0]} r={[0.012, 0.012]} h={1.2} c="#aaa" seg={6} /></group>
    </group>
  );
};

/* ============================================================================================ CAMERA DI NICO */
export const CameraDecor: React.FC = () => {
  const vespa = Tex('d-vespa', 128, 180, (c, w, h) => { c.fillStyle = '#6fb7a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6efe0'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#6fb7a8'; c.fillRect(14, 14, w - 28, h - 56);
    c.fillStyle = '#e04a3f'; c.beginPath(); c.ellipse(64, 86, 38, 20, 0, 0, 6.3); c.fill(); c.fillRect(30, 66, 46, 20); c.fillStyle = '#222'; [38, 90].forEach((x) => { c.beginPath(); c.arc(x, 108, 12, 0, 6.3); c.fill(); }); c.fillStyle = '#f6efe0'; c.fillRect(70, 52, 5, 18);
    c.fillStyle = '#c8323c'; c.font = 'bold 20px serif'; c.fillText('VESPA', 36, h - 22); });
  const mappa = Tex('d-mappa', 120, 150, (c, w, h) => { c.fillStyle = '#d8cfae'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fb0d0'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = '#9bb66a'; c.strokeStyle = '#3f5a2a'; c.lineWidth = 2; c.beginPath(); [[44, 16], [66, 18], [74, 36], [70, 56], [86, 74], [98, 98], [90, 106], [78, 90], [66, 84], [70, 112], [58, 134], [50, 126], [52, 100], [40, 70], [36, 40]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); });
  const sciarpa = Tex('d-sciarpa', 200, 56, (c, w, h) => { c.fillStyle = '#9b1f2f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b830'; c.fillRect(0, 12, w, 8); c.fillRect(0, 36, w, 8); c.fillStyle = '#f2efe6'; c.font = 'bold 22px sans-serif'; c.fillText('FORZA  RAGAZZI', 26, 34); });
  return (
    <group>
      {/* right wall: Vespa + map + scarf */}
      <Pl p={[2.17, 1.7, -1.6]} s={[0.8, 1.12]} rot={R} map={vespa} /><Bx p={[2.15, 1.7, -1.6]} s={[0.03, 1.18, 0.86]} c="#2a2230" />
      <Pl p={[2.17, 1.65, -0.35]} s={[0.7, 0.88]} rot={R} map={mappa} /><Bx p={[2.15, 1.65, -0.35]} s={[0.03, 0.94, 0.76]} c="#2a2230" />
      <Pl p={[2.17, 2.12, 0.65]} s={[1.0, 0.28]} rot={R} map={sciarpa} />
      {/* shelf with books, moka, vinyl records — v22 CRIT-P4: pushed deeper (z 1.9→1.15) + wider (x 2.0→2.3): at z 1.9 it sat 0.2-1.2 m
          from the close-shot lens as a giant brown blur blob eating a third of the frame (f2800/f3170) */}
      <group position={[2.3, 1.2, 1.15]}>
        <Bx p={[0, 0, 0]} s={[0.3, 0.04, 1.3]} c="#6b667a" />
        {['#c8323c', '#2f5aa0', '#e8b830', '#3f8a4e', '#f2efe6', '#7a4aa0', '#c8323c'].map((c, i) => <Bx key={i} p={[0, 0.17, -0.5 + i * 0.075]} s={[0.2, 0.3 + (i % 3) * 0.03, 0.06]} c={c} rot={[0, 0, i === 6 ? 0.18 : 0]} />)}
        <Cy p={[0, 0.14, 0.2]} r={[0.05, 0.075]} h={0.2} c="#c9ced8" seg={8} /><Cy p={[0, 0.27, 0.2]} r={[0.0, 0.05]} h={0.06} c="#c9ced8" seg={8} />
        <Cy p={[0.0, 0.2, 0.5]} r={[0.17, 0.17]} h={0.012} c="#15131c" seg={20} rot={[0, 0, Math.PI / 2]} />
      </group>
      {/* acoustic guitar leaning on the left wall, skateboard, football, sneakers */}
      <group position={[-2.0, 0, 1.6]} rotation={[0, 0.2, 0]}><Sp p={[0, 0.3, 0]} s={[0.17, 0.22, 0.05]} c="#b5703a" /><Sp p={[0, 0.58, 0]} s={[0.12, 0.14, 0.05]} c="#b5703a" /><Bx p={[0, 0.98, 0]} s={[0.04, 0.6, 0.03]} c="#33303a" /><Cy p={[0, 0.38, 0.05]} r={[0.05, 0.05]} h={0.01} c="#15131c" seg={10} rot={[Math.PI / 2, 0, 0]} /></group>
      <Bx p={[-2.0, 0.5, 0.6]} s={[0.04, 0.9, 0.22]} c="#d9534a" rot={[0, 0, -0.12]} />
      {/* v22 CRIT-P4: football (z 2.4→0.9) + sneakers (z 2.6-2.7→1.3-1.45) were lens-hugging foreground blobs in every close shot */}
      <Sp p={[1.9, 0.11, 0.9]} s={[0.11, 0.11, 0.11]} c="#f2efe6" />
      {[[1.45, 1.3], [1.62, 1.45]].map(([x, z], i) => <group key={i}><Bx p={[x, 0.05, z]} s={[0.12, 0.1, 0.3]} c={i ? '#e8e6f0' : '#c8323c'} rot={[0, 0.3 + i * 0.4, 0]} /></group>)}
      {/* rug + string of paper lanterns + desk-lamp glow already exist; add warm rug */}
      <Bx p={[0.2, 0.012, 0.8]} s={[1.7, 0.02, 1.2]} c="#8f87a8" /><Bx p={[0.2, 0.014, 0.8]} s={[1.4, 0.02, 0.9]} c="#b5abd6" />
      <Plant p={[1.8, 0, -3.8]} s={1.3} />
    </group>
  );
};

/* ============================================================================================ BAGNO */
export const BagnoDecor: React.FC = () => {
  const stampa = Tex('d-bagno-print', 96, 128, (c, w, h) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2b46a'; c.beginPath(); c.arc(48, 46, 22, 0, 6.3); c.fill(); c.fillStyle = '#3a78a8'; c.fillRect(8, 70, w - 16, 40); c.fillStyle = '#d8e8f0'; for (let k = 0; k < 4; k++) c.fillRect(12 + k * 20, 78 + (k % 2) * 8, 14, 3); });
  const frosted = Tex('d-frost', 96, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#bcd8ec'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,150,180,0.35)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, i * 11); c.lineTo(w, i * 11 + 4); c.stroke(); } });
  const stripes = (k: string, a: string, b: string) => Tex(k, 64, 96, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(0, i * 12, w, 12); } });
  return (
    <group>
      {/* left wall: frosted window, toilet + BIDET (the one object that says "Italian bathroom"), plant, framed print */}
      <group position={[-1.68, 1.75, 0.4]}><Pl p={[0, 0, 0]} s={[0.8, 1.0]} rot={L} map={frosted} unlit mul={1.1} /><Bx p={[0.02, 0, 0]} s={[0.04, 1.06, 0.86]} c="#e6e2d8" /><Gl p={[0.3, 0, 0]} s={1.4} c={[190, 220, 255]} /></group>
      <group position={[-1.38, 0, -0.9]}>
        <Bx p={[0, 0.2, 0]} s={[0.4, 0.4, 0.5]} c="#f2f4f8" /><Cy p={[0, 0.41, 0.02]} r={[0.2, 0.17]} h={0.05} c="#e8ecf2" seg={16} /><Bx p={[-0.12, 0.7, 0]} s={[0.16, 0.5, 0.42]} c="#f2f4f8" />
      </group>
      <group position={[-1.38, 0, -1.7]}>
        <Bx p={[0, 0.19, 0]} s={[0.36, 0.38, 0.52]} c="#f2f4f8" /><Cy p={[0, 0.4, 0]} r={[0.17, 0.14]} h={0.05} c="#dfe5ee" seg={16} /><Cy p={[-0.14, 0.52, 0]} r={[0.015, 0.015]} h={0.14} c="#c9ced8" seg={6} />
      </group>
      <Plant p={[-1.5, 0.0, 2.0]} s={1.2} />
      <Pl p={[-1.68, 1.55, -2.1]} s={[0.55, 0.72]} rot={L} map={stampa} /><Bx p={[-1.66, 1.55, -2.1]} s={[0.03, 0.78, 0.6]} c="#3a3040" />
      {/* right wall: scaldasalviette (towel radiator) with striped towels, washing machine + shelf of products, mat on the floor */}
      <group position={[1.62, 1.2, 1.3]}>
        {[0, 1, 2, 3, 4, 5].map((i) => <Bx key={i} p={[0, -0.5 + i * 0.2, 0]} s={[0.04, 0.04, 0.5]} c="#dfe3ea" />)}
        <Bx p={[0, 0, -0.25]} s={[0.04, 1.1, 0.04]} c="#dfe3ea" /><Bx p={[0, 0, 0.25]} s={[0.04, 1.1, 0.04]} c="#dfe3ea" />
        <Pl p={[-0.05, 0.15, 0.0]} s={[0.42, 0.7]} rot={R} map={stripes('d-towel1', '#d8584a', '#f2efe6')} />
      </group>
      <group position={[1.4, 0, -0.4]}>
        <Bx p={[0, 0.43, 0]} s={[0.6, 0.86, 0.6]} c="#eef0f4" /><Cy p={[-0.31, 0.45, 0]} r={[0.2, 0.2]} h={0.03} c="#9fb4c8" seg={18} rot={[0, 0, Math.PI / 2]} /><Bx p={[-0.31, 0.78, 0.18]} s={[0.02, 0.06, 0.2]} c="#c9ced8" />
      </group>
      <group position={[1.58, 1.55, -0.4]}><Bx p={[0, 0, 0]} s={[0.2, 0.03, 0.8]} c="#cfd3dc" />{['#e8b830', '#3a78c4', '#d8584a', '#f2efe6'].map((c, i) => <Cy key={i} p={[-0.02, 0.1, -0.3 + i * 0.2]} r={[0.035, 0.035]} h={0.18} c={c} seg={10} />)}</group>
      <Bx p={[0, 0.012, 0.5]} s={[0.9, 0.02, 0.55]} c="#d8584a" /><Bx p={[0, 0.014, 0.5]} s={[0.7, 0.02, 0.4]} c="#f2efe6" />
      <Gl p={[1.2, 2.2, 0.8]} s={2.0} c={[235, 240, 255]} />
    </group>
  );
};

/* ============================================================================================ FESTA */
export const FestaDecor: React.FC = () => {
  const {t} = useStage();
  const neon = Tex('d-neon', 384, 128, (c, w, h) => { c.fillStyle = '#0c0a18'; c.fillRect(0, 0, w, h); c.shadowColor = '#ff4fa0'; c.shadowBlur = 22; c.fillStyle = '#ffd7ec'; c.font = 'bold 74px sans-serif'; c.textAlign = 'center'; c.fillText('SALUTE!', w / 2, 88); c.shadowBlur = 0; c.strokeStyle = '#ff4fa0'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); });
  const aperol = Tex('d-aperol', 64, 96, (c, w, h) => { c.fillStyle = '#e85a1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6efe0'; c.fillRect(8, 36, w - 16, 30); c.fillStyle = '#e85a1c'; c.font = 'bold 12px sans-serif'; c.fillText('SPRITZ', 12, 56); });
  const pulse = 0.85 + Math.sin(t * 6.2) * 0.15;
  const spin = t * 0.9;
  const bunting = [...Array(17)].map((_, i) => ({x: -4.8 + i * 0.6, y: 2.62 - Math.sin((i / 16) * Math.PI) * -0.16 - 0.16, c: [GRN, WHT, RED][i % 3]}));
  return (
    <group>
      {/* neon sign (right of the TV), tricolore bunting along the back wall */}
      <Pl p={[0.9, 1.95, -6.36]} s={[1.5, 0.5]} map={neon} unlit mul={pulse * 1.2} /><Gl p={[0.9, 1.95, -6.2]} s={2.6} c={[255, 90, 170]} />
      {/* v22 CRIT-P10: rot π/4 squares read as floating diamonds — hanging pennant flags now */}
      {bunting.map((b, i) => <Bx key={i} p={[b.x, b.y - 0.11, -6.34]} s={[0.17, 0.27, 0.01]} c={b.c} />)}
      {/* disco ball: mirror facets sparkle as it turns */}
      <group position={[1.0, 2.5, -3.6]}>
        <Cy p={[0, 0.2, 0]} r={[0.006, 0.006]} h={0.4} c="#222" seg={4} />
        <mesh rotation={[0, spin, 0]}><icosahedronGeometry args={[0.22, 1]} /><meshStandardMaterial color="#d8dcf0" metalness={1} roughness={0.15} flatShading emissive="#5a5a8a" emissiveIntensity={0.5} /></mesh>
        <Gl p={[0, 0, 0]} s={1.3} c={[200, 210, 255]} />
      </group>
      {/* speaker towers + DJ/record table */}
      {[-1.6, 2.7].map((x) => <group key={x} position={[x, 0, -6.05]}><Bx p={[0, 0.55, 0]} s={[0.55, 1.1, 0.42]} c="#14121c" />{[0.35, 0.8].map((y, i) => <Cy key={i} p={[0, y, 0.22]} r={[i ? 0.1 : 0.18, i ? 0.1 : 0.18]} h={0.03} c="#2c2a38" seg={18} rot={[Math.PI / 2, 0, 0]} />)}</group>)}
      <group position={[-0.5, 0, -5.8]}><Bx p={[0, 0.5, 0]} s={[1.2, 1.0, 0.5]} c="#2a2236" /><Bx p={[0, 1.02, 0]} s={[1.1, 0.04, 0.44]} c="#3a3048" /><Cy p={[-0.25, 1.06, 0]} r={[0.17, 0.17]} h={0.02} c="#0e0d14" seg={20} /><Cy p={[0.25, 1.06, 0]} r={[0.17, 0.17]} h={0.02} c="#0e0d14" seg={20} /><Bx p={[0, 1.07, 0.15]} s={[0.2, 0.02, 0.08]} c="#ff4fa0" unlit /></group>
      {/* buffet on the right wall: pizza boxes, Aperol bottles, cups, chips bowl, tricolore balloons */}
      <group position={[5.0, 0, -2.6]}>
        <Bx p={[0, 0.82, 0]} s={[0.7, 0.05, 2.4]} c="#f1ead8" /><Bx p={[0, 0.4, 0]} s={[0.62, 0.8, 2.3]} c="#7a6a8a" />
        {[-0.8, -0.2].map((z, i) => <group key={z}><Bx p={[0, 0.89, z]} s={[0.46, 0.06, 0.46]} c="#d9b47a" rot={[0, i * 0.3, 0]} /><Bx p={[0, 0.95, z]} s={[0.46, 0.06, 0.46]} c="#e4c38c" rot={[0, i * 0.3 + 0.1, 0]} /></group>)}
        {[0.35, 0.55, 0.75].map((z, i) => <Cy key={z} p={[0, 1.0, z]} r={[0.045, 0.05]} h={0.38} c={['#e85a1c', '#2f8f4e', '#e85a1c'][i]} seg={10} />)}
        {[0.95, 1.05, 1.1].map((z, i) => <Cy key={z} p={[-0.1, 0.9 + (i % 2) * 0.0, z - 0.1 + i * 0.01]} r={[0.04, 0.03]} h={0.09} c={i === 1 ? '#c8323c' : '#f2efe6'} seg={10} />)}
        <Cy p={[0.1, 0.9, 0.2]} r={[0.17, 0.12]} h={0.1} c="#d8584a" seg={14} />
      </group>
      {[[-5.0, -5.6, GRN], [-4.75, -5.75, WHT], [-4.9, -5.3, RED], [4.9, -5.7, RED], [5.0, -5.4, WHT], [4.7, -5.8, GRN]].map(([x, z, c], i) => <group key={i} position={[x as number, 0, z as number]}><Sp p={[0, 1.95 + (i % 2) * 0.12, 0]} s={[0.17, 0.2, 0.17]} c={c as string} /><Cy p={[0, 1.0, 0]} r={[0.004, 0.004]} h={1.8} c="#ddd" seg={3} /></group>)}
      <pointLight position={[1.0, 2.2, -3.6]} color="#b4a0ff" intensity={4 * pulse} distance={6} decay={2} />
      <pointLight position={[0.9, 1.8, -5.6]} color="#ff4fa0" intensity={3.5 * pulse} distance={5} decay={2} />
    </group>
  );
};
