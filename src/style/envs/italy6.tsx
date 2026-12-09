/**
 * v13 Italian set: ENOTECA — a candle-lit wine cellar bar (brick vault, wine racks, barrels, a long counter, pendant bulbs, a candle table).
 * Written because every Italian set so far was either a street, a square or a seaside: nothing for "brindisi / serata / confidenze" scenes,
 * which is exactly where the new faces (tipsy, flirty, nostalgic, offended) live.
 * Rules as italy2..5: metres, floor y = 0, camera at +z looking toward -z. Room x in [-6, 6], z in [-6.6, 6.5], ceiling y = 3.6.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust} from '../fx';
import {canvasTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Gl, Bulb} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];
const WINES = ['#1f3a2a', '#4a1424', '#243a24', '#5a1a30', '#2a2a14'];

const BottleRack: React.FC<{p: V; cols: number; rows: number}> = ({p, cols, rows}) => (
  <group position={p}>
    <Bx p={[0, 0, 0]} s={[cols * 0.3 + 0.2, rows * 0.3 + 0.2, 0.16]} c="#3a2418" />
    {Array.from({length: rows}, (_, r) => Array.from({length: cols}, (_, c) => (
      <group key={`${r}-${c}`} position={[(c - (cols - 1) / 2) * 0.3 + (r % 2) * 0.07, (r - (rows - 1) / 2) * 0.3, 0.14]}>
        <Cy p={[0, 0, 0]} r={[0.062, 0.062]} h={0.26} c={WINES[(r * 3 + c) % WINES.length]} rot={[Math.PI / 2, 0, 0]} seg={10} />
        <Cy p={[0, 0, 0.14]} r={[0.03, 0.045]} h={0.07} c="#e6d9b8" rot={[Math.PI / 2, 0, 0]} seg={8} />
      </group>
    )))}
  </group>
);

const Barrel: React.FC<{p: V; rot?: V}> = ({p, rot = [0, 0, Math.PI / 2]}) => (
  <group position={p}>
    <Cy p={[0, 0, 0]} r={[0.5, 0.5]} h={1.05} c="#7a4a2a" rot={rot} seg={18} />
    <Cy p={[0, 0, 0]} r={[0.53, 0.53]} h={0.07} c="#2a2a34" rot={rot} seg={18} />
  </group>
);

export const Enoteca: React.FC = () => {
  const {t} = useStage();
  const plank = canvasTex('eno-plank', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const v = (i * 13) % 5 * 5; ctx.fillStyle = `rgb(${88 + v},${58 + v},${40 + v})`; ctx.fillRect(0, i * 64 + 2, w, 60); }
  }, {srgb: true});
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 4);
  const brick = canvasTex('eno-brick', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a2a30'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = ((x * 7 + y * 5) % 6) * 5; ctx.fillStyle = `rgb(${128 + v},${74 + v},${62 + v})`; ctx.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
  }, {srgb: true});
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 1);
  const flick = (k: number) => 0.9 + 0.1 * Math.sin(t * 9 + k) * Math.sin(t * 5.3 + k * 2);
  return (
    <group>
      <hemisphereLight args={['#e8c8b0', '#3a2238', 1.1]} />
      <pointLight position={[0, 2.7, 0.5]} color="#ffc98a" intensity={15} distance={11} decay={2} />
      <pointLight position={[-3.2, 1.4, -1]} color="#ffb070" intensity={5 * flick(1)} distance={5} decay={2} />
      <pointLight position={[2.2, 2.4, -4]} color="#ffc98a" intensity={8} distance={7} decay={2} />
      {/* shell: wood floor, brick walls, vault slab + arch beams */}
      <Pl p={[0, 0, -0.1]} s={[12.4, 13.4]} rot={FLOOR} map={plank} />
      <Bx p={[0, 1.8, -6.7]} s={[12.4, 3.7, 0.2]} c="#ffffff" map={brick} />
      <Bx p={[-6.1, 1.8, -0.1]} s={[0.2, 3.7, 13.4]} c="#ffffff" map={brick} />
      <Bx p={[6.1, 1.8, -0.1]} s={[0.2, 3.7, 13.4]} c="#ffffff" map={brick} />
      <Bx p={[0, 3.7, -0.1]} s={[12.4, 0.2, 13.4]} c="#4a3030" />
      {[-5.6, -2.4, 0.8, 4.0].map((z) => (
        <group key={z}>
          <Bx p={[0, 3.45, z]} s={[12.2, 0.28, 0.36]} c="#3a2418" />
          <Bx p={[-5.9, 2.7, z]} s={[0.3, 1.6, 0.36]} c="#3a2418" />
          <Bx p={[5.9, 2.7, z]} s={[0.3, 1.6, 0.36]} c="#3a2418" />
        </group>
      ))}
      {/* back wall: racks full of bottles */}
      <BottleRack p={[-3.6, 1.6, -6.45]} cols={8} rows={6} />
      <BottleRack p={[3.6, 1.6, -6.45]} cols={8} rows={6} />
      <BottleRack p={[0, 2.25, -6.45]} cols={5} rows={3} />
      {/* barrels stacked on the left */}
      <Barrel p={[-5.1, 0.52, -5.2]} />
      <Barrel p={[-5.1, 0.52, -3.9]} />
      <Barrel p={[-5.1, 1.55, -4.55]} />
      {/* long tasting counter */}
      <group position={[2.4, 0, -3.7]}>
        <Bx p={[0, 0.52, 0]} s={[4.4, 1.04, 0.7]} c="#5a3626" />
        <Bx p={[0, 1.07, 0.02]} s={[4.6, 0.08, 0.84]} c="#8a5a38" />
        {[-1.6, -0.4, 0.9, 1.7].map((x, i) => <Cy key={x} p={[x, 1.28, 0]} r={[0.055, 0.055]} h={0.32} c={WINES[i]} seg={10} />)}
        {[-1.0, 0.2, 1.3].map((x) => <Cy key={x} p={[x, 1.19, 0.2]} r={[0.05, 0.03]} h={0.14} c="#f4eefc" seg={10} />)}
      </group>
      {/* candle table (left) */}
      <group position={[-3.0, 0, -0.8]}>
        <Cy p={[0, 0.7, 0]} r={[0.5, 0.5]} h={0.07} c="#8a5a38" seg={20} />
        <Cy p={[0, 0.35, 0]} r={[0.08, 0.12]} h={0.7} c="#2a2a34" seg={10} />
        <Cy p={[0, 0.2, 0]} r={[0.28, 0.28]} h={0.05} c="#2a2a34" seg={14} />
        <Cy p={[0.04, 0.84, 0]} r={[0.03, 0.03]} h={0.2} c="#f6ecd2" seg={8} />
        <Bulb p={[0.04, 0.98, 0]} s={0.03} glow={0.9 * flick(2)} />
        <Cy p={[0.26, 0.77, 0.1]} r={[0.05, 0.03]} h={0.14} c="#f4eefc" seg={10} />
      </group>
      {/* pendant bulbs on cords */}
      {[[-3.6, -3.4], [-0.6, -2.2], [2.4, -3.0], [-2.6, 1.2], [1.4, 0.8]].map(([x, z], i) => (
        <group key={i}>
          <Cy p={[x, 3.15, z]} r={[0.012, 0.012]} h={0.9} c="#1a1220" seg={4} />
          <Bulb p={[x, 2.68 - Math.sin(t * 0.9 + i) * 0.004, z]} s={0.09} glow={1.6 * flick(i)} />
        </group>
      ))}
      <Gl p={[0, 2.2, -5.2]} s={3.6} c={[255, 190, 120]} />  {/* v13 render check: s=7 washed the bottle racks out to a beige wall */}
      <Dust box={[-5, 5, 0.2, 3.2, -6, 5]} count={70} size={0.025} vel={[0.01, 0.006, 0.004]} seed={91} color="#ffe2b8" />
    </group>
  );
};
