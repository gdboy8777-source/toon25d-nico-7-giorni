/**
 * v11 Italian set: TERRAZZA AL TRAMONTO — a rooftop terrace at the blue/golden edge of dusk.
 * Layered skyline (campanile + dome + tiled roofs with lit windows, 3 depth layers with real parallax), balustrade with
 * balusters and a pigeon + cat, a pergola with two sagging strings of bulbs that SWAY, a swinging laundry line, potted
 * lemon trees, a checkered table with candle + wine + glasses, swallows crossing the sky, drifting pollen.
 * Rules as italy2/3: metres, floor y = 0, camera at +z looking toward -z. Terrace spans x in [-5, 5], z in [-4.6, 6]; balustrade at z = -4.8.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust} from '../fx';
import {canvasTex, vGradTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb, Pigeon, Cat} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];

/** one skyline layer drawn into an alpha canvas: roofs, towers, a dome, lit windows */
const skylineTex = (key: string, base: string, win: string, seed: number, density: number, tall: number) => canvasTex(key, 1024, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  let r = seed;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  let x = -20;
  while (x < w + 20) {
    const bw = 50 + rnd() * 90 * density, bh = 40 + rnd() * 90 * tall;
    ctx.fillStyle = base; ctx.fillRect(x, h - bh, bw, bh);
    if (rnd() < 0.7) { ctx.beginPath(); ctx.moveTo(x - 6, h - bh); ctx.lineTo(x + bw / 2, h - bh - 22 - rnd() * 18); ctx.lineTo(x + bw + 6, h - bh); ctx.closePath(); ctx.fill(); } // tiled roof
    for (let wy = h - bh + 14; wy < h - 16; wy += 24) for (let wx = x + 10; wx < x + bw - 12; wx += 20) {
      if (rnd() < 0.34) { ctx.fillStyle = win; ctx.fillRect(wx, wy, 8, 12); ctx.fillStyle = base; }
    }
    x += bw + rnd() * 10;
  }
  // campanile + dome on the layers that ask for it
  if (tall > 0.9) {
    ctx.fillStyle = base; ctx.fillRect(700, 20, 38, h - 20); ctx.beginPath(); ctx.moveTo(694, 20); ctx.lineTo(719, -20); ctx.lineTo(744, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = win; ctx.fillRect(712, 46, 14, 24);
    ctx.fillStyle = base; ctx.beginPath(); ctx.arc(330, h - 70, 74, Math.PI, 0); ctx.fill(); ctx.fillRect(256, h - 70, 148, 70); ctx.fillRect(326, h - 170, 8, 30);
    ctx.beginPath(); ctx.arc(330, h - 176, 10, 0, Math.PI * 2); ctx.fill();
  }
}, {srgb: true});

const Layer: React.FC<{p: V; s: [number, number]; map: THREE.Texture; color: string}> = ({p, s, map, color}) => (
  <mesh position={p}><planeGeometry args={s} /><meshBasicMaterial map={map} color={color} transparent toneMapped={false} depthWrite={false} fog={false} /></mesh>
);

const Swallow: React.FC<{seed: number}> = ({seed}) => {
  const {t} = useStage();
  const u = ((t * 0.07 + seed * 0.37) % 1);
  const x = -16 + u * 32, y = 8 + Math.sin(u * 14 + seed) * 1.1 + seed * 0.4, flap = Math.sin(t * 16 + seed * 3) * 0.7;
  return (
    <group position={[x, y, -22 - seed]}>
      <mesh rotation={[0, 0, flap]} position={[-0.07, 0, 0]}><planeGeometry args={[0.16, 0.035]} /><meshBasicMaterial color="#1b1636" side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, -flap]} position={[0.07, 0, 0]}><planeGeometry args={[0.16, 0.035]} /><meshBasicMaterial color="#1b1636" side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

const Lemon: React.FC<{p: V; k?: number}> = ({p, k = 1}) => {
  const {t} = useStage();
  const sw = Math.sin(t * 0.9 + p[0]) * 0.02;
  return (
    <group position={p} scale={k}>
      <Cy p={[0, 0.3, 0]} r={[0.34, 0.26]} h={0.6} c="#b4623c" />
      <Cy p={[0, 0.62, 0]} r={[0.36, 0.36]} h={0.07} c="#8f4a2c" />
      <Cy p={[0, 1.15, 0]} r={[0.04, 0.06]} h={1.0} c="#5a4030" />
      <group rotation={[sw, 0, sw]}>
        <Sp p={[0, 1.85, 0]} s={[0.62, 0.52, 0.62]} c="#3f7a4a" />
        <Sp p={[-0.36, 1.6, 0.08]} s={[0.36, 0.3, 0.36]} c="#4a8a54" />
        <Sp p={[0.38, 1.66, -0.05]} s={[0.34, 0.3, 0.34]} c="#366e44" />
        <Sp p={[0.18, 1.55, 0.4]} s={[0.07, 0.09, 0.07]} c="#f2cf43" />
        <Sp p={[-0.22, 1.9, 0.44]} s={[0.07, 0.09, 0.07]} c="#f2cf43" />
        <Sp p={[0.3, 2.0, 0.28]} s={[0.07, 0.09, 0.07]} c="#f6d95a" />
      </group>
    </group>
  );
};

const Shirt: React.FC<{x: number; c: string; i: number}> = ({x, c, i}) => {
  const {t} = useStage();
  const swing = Math.sin(t * 1.4 + i * 1.3) * 0.12 + Math.sin(t * 3.1 + i) * 0.03;
  return (
    <group position={[x, 2.45, -4.0]} scale={0.78} rotation={[0, swing * 0.6, swing]}>
      <Bx p={[0, -0.28, 0]} s={[0.46, 0.5, 0.03]} c={c} />
      <Bx p={[-0.3, -0.1, 0]} s={[0.2, 0.16, 0.03]} c={c} />
      <Bx p={[0.3, -0.1, 0]} s={[0.2, 0.16, 0.03]} c={c} />
    </group>
  );
};

export const Terrazza: React.FC = () => {
  const {t} = useStage();
  const sky = vGradTex('terr-sky', [[0, '#26285e'], [0.45, '#6a4f8e'], [0.8, '#e88d86'], [1, '#ffcf8c']]);
  const far = skylineTex('terr-far', '#5d4f86', '#ffc27a', 11, 1.2, 0.9);
  const mid = skylineTex('terr-mid', '#40356a', '#ffcf86', 29, 1.0, 1.0);
  const near = skylineTex('terr-near', '#2a2250', '#ffd990', 47, 0.9, 0.7);
  const tiles = canvasTex('terr-tiles', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b8694a'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = ((x * 7 + y * 13) % 5) * 5; ctx.fillStyle = `rgb(${176 + v},${96 + v},${70 + v})`; ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }, {srgb: true});
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(5, 5);
  const sag = (i: number, n: number) => Math.sin((i / (n - 1)) * Math.PI) * 0.32;
  const N = 11;
  return (
    <group>
      <hemisphereLight args={['#c8b4e8', '#5a3a50', 1.55]} />
      <directionalLight position={[-7, 3, -3]} intensity={1.1} color="#ffb184" />
      <pointLight position={[-1.8, 1.5, -2.2]} color="#ffd2a0" intensity={4.5} distance={5} decay={2} />
      <pointLight position={[0, 2.5, -1]} color="#ffd29a" intensity={14} distance={9} decay={2} />
      {/* sky + three skyline layers (real parallax) */}
      <Layer p={[0, 12, -42]} s={[130, 54]} map={sky} color="#ffffff" />
      <Sp p={[-9, 5.6, -40]} s={[2.6, 2.6, 1]} c="#ffe9c4" unlit />
      <Gl p={[-9, 5.6, -39]} s={22} c={[255, 190, 130]} />
      <Layer p={[0, 5.2, -30]} s={[96, 24]} map={far} color="#ffffff" />
      <Layer p={[0, 3.6, -19]} s={[66, 16.5]} map={mid} color="#ffffff" />
      <Layer p={[0, 1.6, -11.5]} s={[44, 11]} map={near} color="#ffffff" />
      {[0, 1, 2, 3, 4].map((i) => <Swallow key={i} seed={i + 1} />)}
      {/* floor + roof parapet / balustrade */}
      <Pl p={[0, 0, 0.5]} s={[14, 12]} rot={FLOOR} map={tiles} />
      <Bx p={[0, 0.5, -4.85]} s={[14, 0.08, 0.34]} c="#e6d8c4" />
      <Bx p={[0, 0.12, -4.85]} s={[14, 0.24, 0.34]} c="#d6c6b0" />
      <Bx p={[0, 1.1, -4.85]} s={[14, 0.12, 0.4]} c="#efe2cf" />
      {Array.from({length: 28}, (_, i) => <Cy key={i} p={[-6.75 + i * 0.5, 0.62, -4.85]} r={[0.05, 0.075]} h={0.88} c="#e9dccb" seg={8} />)}
      {[-6.8, -2.3, 2.3, 6.8].map((x) => <Bx key={x} p={[x, 0.62, -4.85]} s={[0.26, 1.0, 0.26]} c="#efe2cf" />)}
      <Bx p={[-5.2, 0.6, -2]} s={[0.3, 1.2, 8.6]} c="#d6c6b0" />
      <Bx p={[5.2, 0.6, -2]} s={[0.3, 1.2, 8.6]} c="#d6c6b0" />
      {/* pergola with two sagging bulb strings */}
      {[-4.4, 4.4].map((x) => [0.8, -3.6].map((z) => <Bx key={`${x}${z}`} p={[x, 1.4, z]} s={[0.14, 2.8, 0.14]} c="#6a4a36" />))}
      {[0.8, -3.6].map((z) => <Bx key={z} p={[0, 2.82, z]} s={[9.2, 0.1, 0.12]} c="#8a6a52" />)}
      {[-4.4, 4.4].map((x) => <Bx key={x} p={[x, 2.82, -1.4]} s={[0.16, 0.12, 4.6]} c="#5a3e2e" />)}
      {Array.from({length: N}, (_, i) => <Bulb key={`a${i}`} p={[-4.4 + (i / (N - 1)) * 8.8, 2.78 - sag(i, N) + Math.sin(t * 1.1 + i) * 0.012, 0.8]} s={0.07} glow={1.15} />)}
      {Array.from({length: N}, (_, i) => <Bulb key={`b${i}`} p={[-4.4 + (i / (N - 1)) * 8.8, 2.78 - sag(i, N) * 0.9 + Math.sin(t * 1.3 + i * 1.7) * 0.012, -2.0]} s={0.07} glow={1.15} />)}
      {/* laundry line */}
      <Bx p={[0, 2.46, -4.0]} s={[9.6, 0.02, 0.02]} c="#cfc6b8" />
      {['#e8e4f2', '#e0697a', '#f2cf6a', '#7aa2d6', '#f2eee6', '#9ad0a0'].map((c, i) => <Shirt key={i} x={-3.9 + i * 1.5} c={c} i={i} />)}
      {/* lemon trees, table, candle, wine */}
      <Lemon p={[-4.4, 0, -3.7]} k={1.1} />
      <Lemon p={[4.3, 0, -3.5]} />
      <Lemon p={[4.6, 0, 1.6]} k={0.9} />
      <group position={[-1.9, 0, -2.4]}>
        <Cy p={[0, 0.7, 0]} r={[0.05, 0.05]} h={1.4} c="#3a3450" />
        <Cy p={[0, 0.74, 0]} r={[0.72, 0.72]} h={0.05} c="#e2dcec" seg={28} />
        <Cy p={[0, 0.77, 0]} r={[0.7, 0.7]} h={0.012} c="#9a4a48" seg={28} />
        <Cy p={[0.18, 0.95, 0.1]} r={[0.05, 0.05]} h={0.34} c="#2f5a3a" />
        <Cy p={[0.18, 1.17, 0.1]} r={[0.018, 0.04]} h={0.12} c="#2f5a3a" />
        <Cy p={[-0.2, 0.84, -0.12]} r={[0.035, 0.02]} h={0.14} c="#f3d6e0" seg={10} />
        <Cy p={[-0.04, 0.84, 0.28]} r={[0.035, 0.02]} h={0.14} c="#f3d6e0" seg={10} />
        <Cy p={[0, 0.84, -0.3]} r={[0.04, 0.04]} h={0.12} c="#f8f1e0" />
        <Bulb p={[0, 0.94 + Math.sin(t * 9) * 0.004, -0.3]} s={0.028} glow={0.55 + Math.sin(t * 7.3) * 0.05} />
        {[[-0.95, 0, 0.5], [0.95, 0.1, -0.5]].map(([x, , z], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, i ? -1.3 : 1.3, 0]}>
            <Bx p={[0, 0.46, 0]} s={[0.44, 0.05, 0.44]} c="#7a4a32" />
            <Bx p={[0, 0.78, -0.2]} s={[0.44, 0.6, 0.05]} c="#7a4a32" />
            {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([a, b], k) => <Bx key={k} p={[a, 0.22, b]} s={[0.04, 0.44, 0.04]} c="#5a3626" />)}
          </group>
        ))}
      </group>
      {/* animals + pollen */}
      <Pigeon p={[2.6, 1.16, -4.85]} seed={3} rotY={0.4} />
      <Pigeon p={[3.1, 1.16, -4.85]} seed={7} rotY={-0.6} />
      <Cat p={[-3.3, 1.16, -4.85]} rotY={Math.PI} />
      <Dust box={[-5, 5, 0.3, 3.4, -4, 5]} count={110} size={0.035} vel={[0.015, 0.025, 0.006]} seed={131} color="#ffe2a8" />
    </group>
  );
};
