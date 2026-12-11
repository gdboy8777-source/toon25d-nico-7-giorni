/**
 * v19 P0-4 / P0-2: object inserts rendered IN 3D (hands holding a phone, notebook + pen, wrist-watch, instrument case, board with a bar chart,
 * window reflection) and the stadium-scale "whole school" crowd (instanced billboards).
 * Reference: docs/audit_v19/cmp_05_insert_prop_shot.jpg — top-down mitten hands, readable UI, cast shadow, wood grain.
 * Units: metres. The insert objects sit on the table at the origin; the camera comes from above (top-down kinds) or from the front.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {canvasTex, radialTex} from '../textures';
import {useStage} from '../stageCtx';
import {rng} from '../util';
import {FONT_HAND, FONT_DISPLAY} from '../fonts';
import type {HandPose, InsertKind} from '../../episode/types';

type V = [number, number, number];
const SKIN = '#e8c9bb', SKIN_D = '#c9a193';

/* ============================================================ the table (set) */
export const InsertDesk: React.FC = () => {
  const wood = canvasTex('ins-wood', 512, 512, (g, w, h) => {
    g.fillStyle = '#3c3a58'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 90; i++) { // long grain streaks (cool, violet-brown)
      const y = r() * h; g.strokeStyle = `rgba(${r() > 0.5 ? '30,24,50' : '120,110,150'},${0.05 + r() * 0.1})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 14, w * 0.6, y + (r() - 0.5) * 14, w, y + (r() - 0.5) * 10); g.stroke();
    }
    g.fillStyle = 'rgba(20,16,36,0.35)'; for (let k = 1; k < 4; k++) g.fillRect(0, (k * h) / 4 - 1, w, 3); // plank joints
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2, 2);
  return (
    <group>
      <hemisphereLight args={['#c9ccf0', '#3a3a58', 1.2]} />
      <directionalLight position={[-0.6, 1.5, 0.5]} intensity={1.1} color="#dfe6ff" />
      {/* the ONE warm practical: a desk lamp just off-frame */}
      <pointLight position={[0.38, 0.35, -0.1]} color="#ffcf7a" intensity={0.5} distance={1.4} decay={2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[6, 6]} /><meshLambertMaterial map={wood} /></mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial map={radialTex('ins-pool', [[0, 'rgba(255,214,150,0.16)'], [0.55, 'rgba(255,200,130,0.05)'], [1, 'rgba(255,200,130,0)']])} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ============================================================ hands: mitten + thumb, 5 poses */
interface HandProps {pose: HandPose; side?: 1 | -1; pos?: V; rot?: number; tilt?: number; scale?: number; sleeve?: boolean}
const POSES: Record<HandPose, {thumb: V; thumbRot: number; fingers: number; index: number}> = {
  hold: {thumb: [0.036, 0.012, -0.012], thumbRot: -0.5, fingers: 1, index: 0.0},
  point: {thumb: [0.034, 0.008, 0.002], thumbRot: -0.2, fingers: 0.6, index: 0.052},
  fist: {thumb: [0.02, 0.026, -0.024], thumbRot: -1.2, fingers: 0.7, index: 0},
  open: {thumb: [0.046, 0.004, 0.0], thumbRot: -0.9, fingers: 1.15, index: 0.02},
  relax: {thumb: [0.036, 0.008, 0.006], thumbRot: -0.4, fingers: 0.95, index: 0.0},
};
/** Mitten hand: a palm slab, a fused four-finger block, a separate thumb, optional pointing index and a sleeve cuff. Local +z = toward the fingertips. */
export const Hand: React.FC<HandProps> = ({pose, side = 1, pos = [0, 0.02, 0], rot = 0, tilt = 0, scale = 1, sleeve = true}) => {
  const P = POSES[pose];
  const mat = <meshLambertMaterial color={SKIN} />;
  return (
    <group position={pos} rotation={[tilt, rot, 0]} scale={[side * scale, scale, scale]}>
      <mesh position={[0, 0, 0]} scale={[0.082, 0.026, 0.07]}><sphereGeometry args={[0.5, 16, 12]} />{mat}</mesh>
      <mesh position={[0, 0.002, 0.052 * P.fingers]} scale={[0.074, 0.022, 0.07 * P.fingers]}><sphereGeometry args={[0.5, 16, 12]} />{mat}</mesh>
      {P.index > 0 ? <mesh position={[-0.02, 0.004, 0.07 + P.index / 2]} scale={[0.017, 0.016, 0.03 + P.index]}><sphereGeometry args={[0.5, 12, 10]} />{mat}</mesh> : null}
      <mesh position={P.thumb} rotation={[0, P.thumbRot, 0]} scale={[0.02, 0.02, 0.058]}><sphereGeometry args={[0.5, 12, 10]} />{mat}</mesh>
      <mesh position={[0, -0.002, 0.012]} scale={[0.07, 0.008, 0.05]}><sphereGeometry args={[0.5, 10, 8]} /><meshBasicMaterial color={SKIN_D} transparent opacity={0.0} /></mesh>
      {sleeve ? (
        /* v20 P2: the old box sleeve read as a flat grey BAR next to the hand. A rounded sleeve (flattened cylinder) + soft cuff. */
        <group position={[0, 0.004, -0.17]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}><cylinderGeometry args={[0.052, 0.06, 0.24, 14]} /><meshLambertMaterial color="#6a6e96" /></mesh>
          <mesh position={[0, 0, 0.112]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}><cylinderGeometry args={[0.064, 0.056, 0.04, 14]} /><meshLambertMaterial color="#8a8eb6" /></mesh>
        </group>
      ) : null}
    </group>
  );
};

/* ============================================================ textures for the objects */
const wrap = (g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) => {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy); return yy + lh;
};

/** phone screen: a readable chat UI built from `lines` (alternating bubbles) */
const phoneTex = (lines: string[]) => canvasTex('ins-phone:' + lines.join('|'), 360, 760, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1e2140'); gr.addColorStop(1, '#14172c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2e55'; g.fillRect(0, 0, w, 96);
  g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(46, 52, 24, 0, 7); g.fill();
  g.fillStyle = '#e9ebff'; g.font = `700 30px ${FONT_DISPLAY}`; g.textBaseline = 'middle'; g.fillText('Sofia', 86, 46); g.font = `500 20px ${FONT_DISPLAY}`; g.fillStyle = '#8f95c8'; g.fillText('online', 86, 74);
  let y = 126; g.textBaseline = 'alphabetic';
  lines.slice(0, 5).forEach((ln, i) => {
    const mine = i % 2 === 1; g.font = `600 25px ${FONT_DISPLAY}`;
    const lines2: string[] = []; let cur = '';
    for (const wd of ln.split(' ')) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > 224 && cur) { lines2.push(cur); cur = wd; } else cur = t; }
    lines2.push(cur);
    const bh = lines2.length * 32 + 26, bw = Math.min(262, Math.max(...lines2.map((l) => g.measureText(l).width)) + 34), bx = mine ? w - bw - 18 : 18;
    g.fillStyle = mine ? '#6f5cff' : '#383d6e'; g.beginPath(); g.roundRect(bx, y, bw, bh, 22); g.fill();
    g.fillStyle = '#f4f5ff'; lines2.forEach((l, k) => g.fillText(l, bx + 17, y + 34 + k * 32));
    y += bh + 14;
  });
  g.fillStyle = '#23274a'; g.beginPath(); g.roundRect(16, h - 86, w - 32, 56, 28); g.fill();
}, {srgb: true});

const pageTex = (lines: string[], progress: number, key: string, ruled = true) => {
  const c = useMemo(() => { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 960; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {cv, t}; }, [key]);
  useLayoutEffect(() => {
    const g = c.cv.getContext('2d')!, w = c.cv.width, h = c.cv.height;
    g.fillStyle = '#e4e3ee'; g.fillRect(0, 0, w, h);
    if (ruled) { g.strokeStyle = 'rgba(90,100,170,0.35)'; g.lineWidth = 2; for (let y = 120; y < h - 30; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(200,90,110,0.45)'; g.beginPath(); g.moveTo(80, 0); g.lineTo(80, h); g.stroke(); }
    g.fillStyle = '#23244a'; g.font = `700 46px ${FONT_HAND}`; g.textBaseline = 'alphabetic';
    const total = lines.join('').length; let shown = Math.ceil(total * progress), y = 104;
    for (const ln of lines) { if (shown <= 0) break; g.fillText(ln.slice(0, shown), 104, y); shown -= ln.length; y += 52; }
    c.t.needsUpdate = true;
  });
  return c.t;
};

const watchTex = (t: number) => {
  const c = useMemo(() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return {cv, tx}; }, []);
  useLayoutEffect(() => {
    const g = c.cv.getContext('2d')!; g.fillStyle = '#ecebf6'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#23244a'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); g.stroke(); }
    const hand = (a: number, len: number, wd: number, col: string) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); g.stroke(); };
    hand(((11 * 60 + 52 + t / 60) / 720) * Math.PI * 2, 60, 9, '#23244a'); hand(((52 + t / 60) / 60) * Math.PI * 2, 92, 6, '#23244a'); hand((t / 60) * Math.PI * 2, 100, 2.5, '#d9a441');
    c.tx.needsUpdate = true;
  });
  return c.tx;
};

const chartTex = (lines: string[], progress: number, key: string) => {
  const c = useMemo(() => { const cv = document.createElement('canvas'); cv.width = 960; cv.height = 540; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return {cv, tx}; }, [key]);
  useLayoutEffect(() => {
    const g = c.cv.getContext('2d')!, w = 960, h = 540;
    // v21 A3: #17193a + 46px title read as a dark, unreadable slate at render size (f14369). Lighter slate, bigger type, stronger grid.
    g.fillStyle = '#252c5e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2f4ff'; g.font = `800 72px ${FONT_DISPLAY}`; g.textBaseline = 'alphabetic'; g.fillText((lines[0] ?? '').toUpperCase(), 54, 96);
    g.font = `600 42px ${FONT_DISPLAY}`; g.fillStyle = '#c3c9ff'; g.fillText(lines[1] ?? '', 54, 152);
    const n = 7, bw = 80, gap = 38, base = h - 70, vals = [0.18, 0.26, 0.31, 0.45, 0.58, 0.8, 1.0];
    g.strokeStyle = 'rgba(190,200,255,0.4)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(54, base - k * 70); g.lineTo(w - 54, base - k * 70); g.stroke(); }
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, Math.min(1, progress * 1.6 - i * 0.12)), bh = vals[i] * 300 * p, x = 80 + i * (bw + gap);
      g.fillStyle = i === n - 1 ? '#ffd25a' : '#8f96ff'; g.fillRect(x, base - bh, bw, bh);
    }
    c.tx.needsUpdate = true;
  });
  return c.tx;
};

/* ============================================================ the insert objects */
const Phone: React.FC<{lines: string[]; pose: HandPose}> = ({lines, pose}) => {
  const {t} = useStage();
  const tex = phoneTex(lines);
  const bob = Math.sin(t * 1.3) * 0.004;
  void pose;
  return (
    <group position={[0, 0.03 + bob, 0.01]} rotation={[0, 0.07, 0]}>
      <mesh><boxGeometry args={[0.078, 0.01, 0.16]} /><meshLambertMaterial color="#15162a" /></mesh>
      <mesh position={[0, 0.0055, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.07, 0.15]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

const Notebook: React.FC<{lines: string[]; writing: boolean; pose: HandPose}> = ({lines, writing, pose}) => {
  const {t} = useStage();
  const prog = writing ? Math.min(1, t / 4.2) : 1;
  const tex = pageTex(lines, prog, lines.join('|') + writing);
  // v24.1: the tip now TRACKS the end of the written text (pageTex layout: 720×960 canvas, text at x 104, baseline y 104, ≈24 px/char).
  // Old px/py formula parked the pencil in the page's bottom corner while the text wrote at the top ("pencil oirokom hoynah").
  const shown = Math.ceil(lines.join('').length * prog);
  const px = ((104 + shown * 24) / 720 - 0.5) * 0.28 + 0.012;
  const py = (104 / 960 - 0.5) * 0.37 + 0.015;
  void pose;
  return (
    <group>
      <mesh position={[0, 0.006, 0]}><boxGeometry args={[0.3, 0.012, 0.38]} /><meshLambertMaterial color="#2c2f58" /></mesh>
      <mesh position={[0, 0.0135, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.28, 0.37]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {writing ? (
        /* v20c: NO 3-D hand — it read as a giant mitten on a stick. A long pencil enters from the bottom of the frame, tip on the
           writing point: the hand is simply out of frame (the clean object-insert language).
           v24 (user: "pencil oirokom hoynah"): the old stack misaligned the cones on the barrel = an ice-cream scoop on a stick.
           Rebuilt on ONE axis: graphite tip -> wood cone -> hexagonal barrel -> ferrule -> eraser, real pencil proportions. */
        <group position={[px, 0.02, py]} rotation={[0, -0.5, 0]} scale={1.35}>
          <group rotation={[1.32, 0, 0]}>
            {/* tip at local y=0 (touches the page), +Y runs up the shaft toward the camera */}
            <mesh position={[0, 0.011, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.0021, 0.022, 10]} /><meshLambertMaterial color="#2a2233" /></mesh>
            <mesh position={[0, 0.042, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.005, 0.04, 12]} /><meshLambertMaterial color="#f0dcb8" /></mesh>
            <mesh position={[0, 0.207, 0]}><cylinderGeometry args={[0.005, 0.005, 0.29, 12]} /><meshLambertMaterial color="#e9b94c" /></mesh>
            <mesh position={[0, 0.361, 0]}><cylinderGeometry args={[0.0054, 0.0054, 0.018, 12]} /><meshLambertMaterial color="#c6c9d8" /></mesh>
            <mesh position={[0, 0.377, 0]}><cylinderGeometry args={[0.0048, 0.0048, 0.014, 12]} /><meshLambertMaterial color="#e79aa0" /></mesh>
          </group>
        </group>
      ) : null}
    </group>
  );
};

const Watch: React.FC = () => {
  const {t} = useStage();
  const tex = watchTex(t);
  return (
    <group rotation={[0, -0.35, 0]} position={[0, 0.0, 0]}>
      {/* v20c: no 3-D hand — the watch alone is the object insert.
          v21 A8: the old 5 cm-tall grey slab read as a BOOK with a sticker on it. Slim strap bands + buckle, raised case, bigger bright dial. */}
      <mesh position={[-0.075, 0.016, 0]} rotation={[0, 0, 0.07]} scale={[0.115, 0.016, 0.05]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#4a4e7e" /></mesh>
      <mesh position={[0.075, 0.016, 0]} rotation={[0, 0, -0.07]} scale={[0.115, 0.016, 0.05]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#4a4e7e" /></mesh>
      <mesh position={[-0.132, 0.022, 0]} scale={[0.016, 0.012, 0.06]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#c9cde8" /></mesh>
      <mesh position={[0, 0.032, 0]}><cylinderGeometry args={[0.042, 0.042, 0.018, 32]} /><meshLambertMaterial color="#d6d8ee" /></mesh>
      <mesh position={[0, 0.0425, 0]}><cylinderGeometry args={[0.037, 0.037, 0.003, 32]} /><meshLambertMaterial color="#f4f5ff" /></mesh>
      <mesh position={[0, 0.0455, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.034, 32]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

const Case: React.FC<{pose: HandPose}> = () => (
  <group rotation={[0, 0.25, 0]}>
    <mesh position={[0, 0.045, 0]} scale={[0.5, 0.09, 0.2]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#2a2744" /></mesh>
    <mesh position={[0, 0.092, 0]} scale={[0.46, 0.004, 0.17]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#3a3760" /></mesh>
    {[-0.16, 0.16].map((x) => <mesh key={x} position={[x, 0.094, 0.1]} scale={[0.045, 0.012, 0.012]}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color={new THREE.Color('#ffd98a').multiplyScalar(1.6)} toneMapped={false} /></mesh>)}
    <mesh position={[0, 0.1, -0.08]} scale={[0.12, 0.012, 0.03]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="#14142a" /></mesh>
  </group>
);

const Board: React.FC<{lines: string[]}> = ({lines}) => {
  const {t} = useStage();
  const tex = chartTex(lines, Math.min(1, t / 3.2), lines.join('|'));
  return (
    <group position={[0, 0.5, -0.4]}>
      <mesh position={[0, 0, -0.02]}><boxGeometry args={[1.02, 0.6, 0.04]} /><meshLambertMaterial color="#10112a" /></mesh>
      <mesh><planeGeometry args={[0.96, 0.54]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, -0.36, -0.05]}><boxGeometry args={[0.2, 0.12, 0.04]} /><meshLambertMaterial color="#1a1b3a" /></mesh>
    </group>
  );
};

const WindowRefl: React.FC<{lines: string[]}> = ({lines}) => {
  const {t} = useStage();
  const tex = canvasTex('ins-window', 1024, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#222652'); gr.addColorStop(1, '#4a4c80'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(5); for (let i = 0; i < 46; i++) { const x = r() * w, y = h * 0.45 + r() * h * 0.5, rad = 6 + r() * 20; const warm = r() > 0.7; g.fillStyle = warm ? 'rgba(255,205,120,0.55)' : 'rgba(190,200,255,0.35)'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(210,220,255,0.28)'; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 40 + r() * 60); g.stroke(); } // rain
    g.fillStyle = 'rgba(14,14,34,0.55)'; g.beginPath(); g.ellipse(w * 0.64, h * 0.52, 120, 150, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.64, h * 0.98, 230, 200, 0, 0, 7); g.fill(); // reflected head + shoulders
  });
  return (
    <group position={[0, 0.5, -0.4]}>
      <mesh><planeGeometry args={[1.1, 0.69]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {[-0.55, 0, 0.55].map((x) => <mesh key={x} position={[x, 0, 0.01]}><boxGeometry args={[0.03, 0.72, 0.02]} /><meshLambertMaterial color="#181a36" /></mesh>)}
      <mesh position={[0, 0.02 + Math.sin(t) * 0.002, 0.01]}><boxGeometry args={[1.12, 0.03, 0.02]} /><meshLambertMaterial color="#181a36" /></mesh>
    </group>
  );
};

export const INSERT_TOPDOWN: InsertKind[] = ['phone', 'notebook', 'writing', 'watch', 'case'];
export const InsertObject: React.FC<{kind: InsertKind; lines: string[]; pose?: HandPose}> = ({kind, lines, pose}) => {
  switch (kind) {
    case 'phone': return <Phone lines={lines} pose={pose ?? 'hold'} />;
    case 'notebook': return <Notebook lines={lines} writing={false} pose={pose ?? 'relax'} />;
    case 'writing': return <Notebook lines={lines} writing pose="hold" />;
    case 'watch': return <Watch />;
    case 'case': return <Case pose={pose ?? 'hold'} />;
    case 'board': return <Board lines={lines} />;
    default: return <WindowRefl lines={lines} />;
  }
};

/* ============================================================ stadium-scale crowd (instanced billboards) */
const BUST = (kind: 'head' | 'body') => {
  const s = new THREE.Shape();
  if (kind === 'head') s.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
  else { s.moveTo(-0.5, -0.5); s.lineTo(-0.5, 0.05); s.quadraticCurveTo(-0.5, 0.5, 0, 0.5); s.quadraticCurveTo(0.5, 0.5, 0.5, 0.05); s.lineTo(0.5, -0.5); s.closePath(); }
  return new THREE.ShapeGeometry(s, 10);
};
const SKINS = ['#e8c9bb', '#d9b19c', '#c08f78', '#f0d6c6', '#a97a63'];
const SHIRTS = ['#3b4a7c', '#51486f', '#2f3a5c', '#6a6b9a', '#44587a', '#5a3f6a', '#38506a', '#7a7aa8'];

export const Stadium: React.FC<{count?: number; seed?: number}> = ({count = 420, seed = 7}) => {
  const heads = useRef<THREE.InstancedMesh>(null), bodies = useRef<THREE.InstancedMesh>(null), orbs = useRef<THREE.InstancedMesh>(null);
  const hg = useMemo(() => BUST('head'), []), bg = useMemo(() => BUST('body'), []);
  const data = useMemo(() => {
    const r = rng(seed * 31 + 5), out: Array<{p: V; ry: number; s: number; skin: string; shirt: string; orb: boolean}> = [];
    let row = 0;
    while (out.length < count && row < 40) {
      const R = 7.5 + row * 1.05, y = 0.1 + row * 0.5, arc = Math.PI * (0.96 - row * 0.008), n = Math.max(8, Math.floor((R * arc) / 0.62));
      for (let i = 0; i < n && out.length < count; i++) {
        const a = -arc / 2 + (i + r() * 0.5) / n * arc + (row % 2) * 0.01, x = Math.sin(a) * R, z = -Math.cos(a) * R * 0.95 - 2.5;
        out.push({p: [x + (r() - 0.5) * 0.12, y + (r() - 0.5) * 0.06, z], ry: -a * 0.85, s: 0.92 + r() * 0.2, skin: SKINS[Math.floor(r() * SKINS.length)], shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], orb: r() < 0.12});
      }
      row++;
    }
    return out;
  }, [count, seed]);
  // v22 CRIT-P12: a sharp silhouette arc near the focus plane — the bokeh field alone read as floating BUBBLES, not people.
  // v23 R1: 26 same-value heads merged into one dark SMUDGE band — now 12, spread wide, varied heights, lighter value, smaller.
  const sil = useMemo(() => {
    const r = rng(seed * 77 + 3);
    return Array.from({length: 12}, (_, i) => {
      const a = -0.78 + (i / 11) * 1.56, R = 4.2 + r() * 1.9;
      return {x: Math.sin(a) * R, z: -Math.cos(a) * R * 0.95 - 2.5, y: (r() - 0.5) * 0.7, s: 0.66 + r() * 0.26};
    });
  }, [seed]);
  useLayoutEffect(() => {
    const m = new THREE.Object3D(), c = new THREE.Color();
    data.forEach((d, i) => {
      m.position.set(d.p[0], d.p[1] + 0.52 * d.s, d.p[2]); m.rotation.set(0, d.ry, 0); m.scale.set(0.5 * d.s, 0.5 * d.s, 1); m.updateMatrix(); heads.current!.setMatrixAt(i, m.matrix); heads.current!.setColorAt(i, c.set(d.skin));
      m.position.set(d.p[0], d.p[1] + 0.1 * d.s, d.p[2] - 0.01); m.scale.set(0.9 * d.s, 0.62 * d.s, 1); m.updateMatrix(); bodies.current!.setMatrixAt(i, m.matrix); bodies.current!.setColorAt(i, c.set(d.shirt));
      m.position.set(d.p[0], d.p[1] + 1.06 * d.s, d.p[2]); m.scale.set(d.orb ? 0.2 : 0.0001, d.orb ? 0.2 : 0.0001, 1); m.updateMatrix(); orbs.current!.setMatrixAt(i, m.matrix);
    });
    [heads, bodies, orbs].forEach((rf) => { rf.current!.instanceMatrix.needsUpdate = true; if (rf.current!.instanceColor) rf.current!.instanceColor.needsUpdate = true; rf.current!.frustumCulled = false; });
  }, [data]);
  return (
    <group>
      {/* v22 CRIT-P12: dark head+shoulder silhouettes on the near arc = a legible crowd layer behind the bokeh (v23 R1: spread + varied) */}
      {sil.map((d, i) => (
        <group key={i} position={[d.x, d.y, d.z]}>
          <mesh geometry={bg} position={[0, 0.2 * d.s, -0.01]} scale={[0.95 * d.s, 0.68 * d.s, 1]}><meshBasicMaterial color="#2c3162" toneMapped={false} /></mesh>
          <mesh geometry={hg} position={[0, 0.62 * d.s, 0]} scale={[0.5 * d.s, 0.5 * d.s, 1]}><meshBasicMaterial color="#2c3162" toneMapped={false} /></mesh>
        </group>
      ))}
      <instancedMesh ref={bodies} args={[bg, undefined, data.length]}><meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} /></instancedMesh>
      <instancedMesh ref={heads} args={[hg, undefined, data.length]}><meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} /></instancedMesh>
      {/* the film's metaphor: a gold timer-orb floating over some of the heads (bokeh once the DOF blurs them) */}
      <instancedMesh ref={orbs} args={[hg, undefined, data.length]}><meshBasicMaterial color={new THREE.Color('#ffcf5a').multiplyScalar(1.8)} toneMapped={false} side={THREE.DoubleSide} /></instancedMesh>
    </group>
  );
};

export const StadioSet: React.FC = () => {
  const flood = radialTex('stadio-flood', [[0, 'rgba(255,235,190,1)'], [0.3, 'rgba(255,225,170,0.35)'], [1, 'rgba(255,225,170,0)']]);
  return (
    <group>
      <hemisphereLight args={['#aab0e8', '#2a2a4a', 1.2]} />
      <mesh position={[0, 0, -8]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[80, 80]} /><meshLambertMaterial color="#2a2c52" /></mesh>
      <mesh position={[0, 0.01, -1]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.2, 2.3, 48]} /><meshBasicMaterial color="#6a6fa8" toneMapped={false} /></mesh>
      <mesh position={[0, 20, -34]}><planeGeometry args={[120, 60]} /><meshBasicMaterial color="#1a1c3c" toneMapped={false} /></mesh>
      {[-14, -6, 6, 14].map((x) => (
        <mesh key={x} position={[x, 13, -26]}><planeGeometry args={[6, 6]} /><meshBasicMaterial map={flood} color="#ffe3b0" transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      ))}
    </group>
  );
};
