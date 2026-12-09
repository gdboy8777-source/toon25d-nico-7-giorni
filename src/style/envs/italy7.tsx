/**
 * v14 Italian set: CUCINA DELLA NONNA — a warm home kitchen (checker-tile floor, red-checked table, stove with a steaming pot,
 * hanging copper pots, garlic + chilli strings, open jar shelves, mint fridge, a morning window).
 * Why: every earlier set was PUBLIC (street, square, bar, cellar). Italian stories live at the family table — this is the first
 * HOME set, and the first with a warm *daylight* key so a face can be lit from the side by a window, not by a bulb.
 * Rules as italy2..6: metres, floor y = 0, camera at +z looking toward -z. Room x in [-5.1, 5.1], z in [-6.1, 5.6], ceiling y = 3.4.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust, Steam} from '../fx';
import {canvasTex, checkerTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];
const JARS = ['#c4443f', '#e2b24a', '#6a8a4a', '#d9c9a8', '#a8506a', '#e08a3a'];

const Pot: React.FC<{p: V; r?: number; c?: string}> = ({p, r = 0.16, c = '#b8703a'}) => (
  <group position={p}>
    <Cy p={[0, 0, 0]} r={[r, r * 0.85]} h={r * 1.1} c={c} seg={14} />
    <Cy p={[r * 1.25, r * 0.3, 0]} r={[0.018, 0.018]} h={r * 0.9} c="#3a2a2a" rot={[0, 0, Math.PI / 2]} seg={6} />
  </group>
);

export const Cucina: React.FC = () => {
  const {t} = useStage();
  const floor = checkerTex('cucina-floor', '#c9b79a', '#8a5a48', 10);
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(1.2, 1.2);
  const cloth = checkerTex('cucina-cloth', '#e8e0d6', '#c4443f', 12);
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(1, 0.6);
  const tile = canvasTex('cucina-tile', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d2c6'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const v = ((x * 5 + y * 3) % 4) * 4; ctx.fillStyle = `rgb(${236 + v - 8},${232 + v - 8},${222 + v - 6})`; ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
    ctx.fillStyle = 'rgba(74,120,150,0.55)'; for (let x = 0; x < 8; x += 2) { ctx.beginPath(); ctx.arc(x * 64 + 32, 160, 14, 0, Math.PI * 2); ctx.fill(); } // painted azulejo dots
  }, {srgb: true});
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(2, 1);
  const wall = canvasTex('cucina-wall', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c4a068'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(150,110,60,${Math.random() * 0.04})`; ctx.fillRect(Math.random() * w, Math.random() * h, 24, 24); }
  }, {srgb: true});
  const sway = (k: number) => Math.sin(t * 0.7 + k) * 0.03;
  return (
    <group>
      {/* daylight from the window (cool-warm split) + warm pendant fill: faces get a SIDE key instead of flat top light */}
      <hemisphereLight args={['#fff0d8', '#6a4a40', 0.9]} />
      <directionalLight position={[4, 3, -2]} color="#fff2cf" intensity={1.6} />
      <pointLight position={[0.4, 2.5, -0.5]} color="#ffd9a0" intensity={12} distance={9} decay={2} />
      <pointLight position={[-3.2, 1.9, -4.5]} color="#ffb27a" intensity={4} distance={5} decay={2} />
      {/* shell */}
      <Pl p={[0, 0, -0.25]} s={[10.4, 11.7]} rot={FLOOR} map={floor} />
      <Bx p={[0, 1.7, -6.2]} s={[10.4, 3.5, 0.2]} c="#ffffff" map={wall} />
      <Bx p={[-5.2, 1.7, -0.25]} s={[0.2, 3.5, 11.7]} c="#ffffff" map={wall} />
      <Bx p={[5.2, 1.7, -0.25]} s={[0.2, 3.5, 11.7]} c="#ffffff" map={wall} />
      <Bx p={[0, 3.45, -0.25]} s={[10.4, 0.2, 11.7]} c="#d9c9a8" />
      {[-4.4, -1.4, 1.6].map((z) => <Bx key={z} p={[0, 3.3, z]} s={[10.2, 0.2, 0.3]} c="#6a4228" />)}
      {/* tiled splash-back behind the stove / counter */}
      <Bx p={[-2.4, 1.1, -6.05]} s={[4.6, 1.0, 0.06]} c="#ffffff" map={tile} />
      {/* stove + steaming pot */}
      <group position={[-3.2, 0, -5.55]}>
        <Bx p={[0, 0.46, 0]} s={[1.5, 0.92, 0.9]} c="#2e2a34" />
        <Bx p={[0, 0.94, 0]} s={[1.56, 0.06, 0.96]} c="#8c8a96" />
        <Pot p={[-0.3, 1.08, 0]} r={0.24} c="#9a9ab0" />
        <Pot p={[0.35, 1.04, 0.05]} r={0.17} c="#b8703a" />
        {[-0.5, -0.15, 0.2].map((x) => <Cy key={x} p={[x, 0.55, 0.46]} r={[0.04, 0.04]} h={0.04} c="#d8d2c6" rot={[Math.PI / 2, 0, 0]} seg={8} />)}
        <Steam pos={[-0.3, 1.35, 0]} count={9} height={1.0} size={0.26} seed={4} opacity={0.4} />
        <Steam pos={[0.35, 1.2, 0.05]} count={5} height={0.6} size={0.16} seed={9} opacity={0.3} />
      </group>
      {/* open shelves with jars */}
      <Bx p={[-3.2, 2.1, -6.0]} s={[2.2, 0.06, 0.34]} c="#6a4228" />
      <Bx p={[-3.2, 2.62, -6.0]} s={[2.2, 0.06, 0.34]} c="#6a4228" />
      {[-4.0, -3.55, -3.1, -2.65, -2.3].map((x, i) => <Cy key={x} p={[x, 2.25, -5.98]} r={[0.09, 0.09]} h={0.22} c={JARS[i % JARS.length]} seg={10} />)}
      {[-3.9, -3.4, -2.9, -2.4].map((x, i) => <Cy key={x} p={[x, 2.77, -5.98]} r={[0.08, 0.08]} h={0.22} c={JARS[(i + 3) % JARS.length]} seg={10} />)}
      {/* window with morning light */}
      <group position={[2.2, 1.95, -6.05]}>
        <Bx p={[0, 0, 0]} s={[1.9, 1.5, 0.08]} c="#6a4228" />
        <Pl p={[0, 0, 0.05]} s={[1.65, 1.25]} c="#bfe0ff" unlit mul={1.5} />
        <Bx p={[0, 0, 0.07]} s={[0.07, 1.25, 0.04]} c="#6a4228" />
        <Bx p={[0, 0, 0.07]} s={[1.65, 0.07, 0.04]} c="#6a4228" />
        <Gl p={[0, 0, 0.5]} s={4.2} c={[255, 235, 190]} />
      </group>
      {/* fridge (mint, rounded-ish) */}
      <group position={[4.3, 0, -5.4]}>
        <Bx p={[0, 0.95, 0]} s={[1.0, 1.9, 0.85]} c="#9acbb8" />
        <Bx p={[-0.4, 1.2, 0.44]} s={[0.04, 0.5, 0.05]} c="#e8e4f0" />
        <Bx p={[0, 1.5, 0.43]} s={[0.96, 0.03, 0.02]} c="#6a8a7a" />
      </group>
      {/* the family table: checked cloth, bread, a bowl, a wine jug — and four stools */}
      <group position={[1.2, 0, -1.4]}>
        <Bx p={[0, 0.74, 0]} s={[2.7, 0.07, 1.1]} c="#ffffff" map={cloth} />
        {[[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]].map(([x, z]) => <Cy key={`${x}${z}`} p={[x, 0.36, z]} r={[0.05, 0.05]} h={0.72} c="#6a4228" seg={6} />)}
        <Sp p={[-0.6, 0.86, 0.05]} s={[0.3, 0.1, 0.12]} c="#d9a860" />
        <Cy p={[0.25, 0.83, -0.1]} r={[0.2, 0.14]} h={0.1} c="#e8e4f0" seg={14} />
        <Sp p={[0.25, 0.9, -0.1]} s={[0.12, 0.05, 0.12]} c="#c4443f" />
        <Cy p={[0.85, 0.9, 0.15]} r={[0.07, 0.09]} h={0.26} c="#4a1424" seg={10} />
      </group>
      {/* hanging copper pots + garlic / chilli strings (they sway; nothing in a real kitchen is static) */}
      {[[-1.5, -2.8, 0.3], [-0.9, -3.0, 0.2], [-2.2, -3.4, 0.24]].map(([x, z, r], i) => (
        <group key={i} position={[x, 3.3, z]} rotation={[0, 0, sway(i)]}>
          <Cy p={[0, -0.35, 0]} r={[0.008, 0.008]} h={0.7} c="#2a2020" seg={4} />
          <Pot p={[0, -0.78, 0]} r={r} c={i % 2 ? '#c08046' : '#a8602e'} />
        </group>
      ))}
      {[[3.0, -5.9], [4.2, -5.0]].map(([x, z], i) => (
        <group key={i} position={[x, 3.2, z]} rotation={[0, 0, sway(i + 3)]}>
          <Cy p={[0, -0.4, 0]} r={[0.008, 0.008]} h={0.8} c="#6a4228" seg={4} />
          {[0, 1, 2, 3, 4].map((k) => <Sp key={k} p={[(k % 2) * 0.05 - 0.025, -0.15 - k * 0.14, 0]} s={[0.07, 0.08, 0.07]} c={i ? '#c4302f' : '#efe6d2'} />)}
        </group>
      ))}
      {/* pendant bulb over the table */}
      <Cy p={[1.2, 3.0, -1.4]} r={[0.012, 0.012]} h={0.8} c="#1a1220" seg={4} />
      <Bulb p={[1.2, 2.6 - Math.sin(t * 0.8) * 0.004, -1.4]} s={0.1} glow={1.5} />
      <Dust box={[-4, 4, 0.2, 3.0, -5, 4]} count={55} size={0.022} vel={[0.01, 0.006, 0.004]} seed={14} color="#fff2d0" />
    </group>
  );
};
