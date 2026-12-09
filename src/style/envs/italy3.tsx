/**
 * v8 Italian sets: CANALE (Venetian canal at blue hour: moving water, gondola, arched bridge, mooring poles, lanterns),
 * GELATERIA (pastel counter, glass display of tubs, pendant bulbs, awning) and PIZZERIA (brick, wood-fired oven that flickers,
 * checkered tables with candles, the giant pizza). Same rules as italy2: metres, floor y=0, camera at +z looking toward -z.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust, Steam, GlowPlane} from '../fx';
import {canvasTex, checkerTex, chalkTex, cobbleTex, facadeTex, radialTex, vGradTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb, Pigeon, Cat} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];

const stripe = (key: string, a: string, b: string, n = 6) => canvasTex(key, 256, 64, (ctx, w, h) => {
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? b : a; ctx.fillRect((i * w) / n, 0, w / n + 1, h); }
}, {srgb: true});

/* ===================== CANALE ===================== */
export const Canale: React.FC = () => {
  const {t} = useStage();
  const walk = cobbleTex('canale-walk', '#7a7498', 10); walk.wrapS = walk.wrapT = THREE.RepeatWrapping; walk.repeat.set(7, 2);
  const far = facadeTex('canale-far', '#b98a6c', '#3f5a58', '#ffcf7a', 5); far.wrapS = THREE.RepeatWrapping; far.repeat.set(4, 1);
  const sky = vGradTex('canale-sky', [[0, '#2a2f66'], [0.55, '#6a5290'], [1, '#f2a98a']]);
  const water = canvasTex('canale-water', 512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c3566'); g.addColorStop(1, '#1d2250'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { // lantern reflections: soft vertical streaks broken by ripples
      const x = (i + 0.5) * (w / 9);
      for (let y = 0; y < h; y += 7) { const a = 0.34 * (1 - y / h) * (0.5 + 0.5 * Math.sin(y * 0.31 + i * 2)); ctx.fillStyle = `rgba(255,${190 + (i % 3) * 20},120,${a})`; ctx.fillRect(x - 12 - Math.sin(y * 0.2 + i) * 6, y, 24 + Math.sin(y * 0.4) * 8, 4); }
    }
    ctx.strokeStyle = 'rgba(190,200,255,0.16)'; ctx.lineWidth = 2; for (let y = 6; y < h; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.07 + y) * 2); ctx.stroke(); }
  }, {srgb: true});
  water.wrapS = water.wrapT = THREE.RepeatWrapping; water.repeat.set(3, 1); water.offset.set((t * 0.012) % 1, 0);
  const pali = stripe('canale-palo', '#2a3f7a', '#f1eef8', 8);
  const bob = Math.sin(t * 1.3) * 0.025;
  return (
    <group>
      <hemisphereLight args={['#b8b4e8', '#3a3258', 1.7]} />
      <directionalLight position={[-3, 8, 5]} intensity={0.5} color="#ffd9b8" />
      <pointLight position={[0, 3, -2]} color="#ffc890" intensity={20} distance={12} decay={2} />
      <pointLight position={[-4, 2.4, -6]} color="#ffb070" intensity={14} distance={11} decay={2} />
      {/* fondamenta (walkway) + canal + far bank */}
      <Pl p={[0, 0, 1.5]} s={[40, 6.6]} rot={FLOOR} map={walk} />
      <Bx p={[0, -0.12, -1.9]} s={[40, 0.24, 0.3]} c="#9a94b4" />
      <Pl p={[0, -0.55, -7]} s={[44, 10.5]} rot={FLOOR} map={water} unlit mul={1.15} />
      <Pl p={[0, 0, -13]} s={[44, 4]} rot={FLOOR} map={walk} />
      <Pl p={[0, 3.2, -12.6]} s={[44, 7]} map={far} />
      <Pl p={[0, 14, -30]} s={[90, 34]} map={sky} unlit />
      {/* arched bridge on the right */}
      {Array.from({length: 8}, (_, i) => {
        const u = i / 7; const z = -2.2 - u * 9.8; const y = Math.sin(u * Math.PI) * 1.55 + 0.05;
        const slope = Math.cos(u * Math.PI) * 0.38;
        return (
          <group key={i} position={[5.6, y, z]} rotation={[slope, 0, 0]}>
            <Bx p={[0, 0, 0]} s={[2.2, 0.22, 1.5]} c="#cfc6d8" />
            <Bx p={[-1.05, 0.38, 0]} s={[0.12, 0.5, 1.5]} c="#bdb3cc" />
            <Bx p={[1.05, 0.38, 0]} s={[0.12, 0.5, 1.5]} c="#bdb3cc" />
          </group>
        );
      })}
      <Bx p={[5.6, -0.3, -4.2]} s={[2.0, 0.5, 0.35]} c="#a89fbd" />
      {/* gondola (bobs on the water) */}
      <group position={[-1.6, -0.34 + bob, -4.3]} rotation={[0, 0.08, Math.sin(t * 1.1) * 0.03]}>
        <Bx p={[0, 0, 0]} s={[3.4, 0.32, 0.72]} c="#1b1a26" />
        <Bx p={[-1.85, 0.18, 0]} s={[0.5, 0.5, 0.2]} c="#1b1a26" rot={[0, 0, 0.5]} />
        <Bx p={[1.85, 0.3, 0]} s={[0.12, 0.9, 0.1]} c="#2a2838" rot={[0, 0, -0.18]} />
        <Bx p={[1.9, 0.78, 0]} s={[0.34, 0.07, 0.18]} c="#d9d2c0" />
        <Bx p={[0, 0.2, 0]} s={[1.1, 0.14, 0.56]} c="#a02a3a" />
        <Bx p={[-0.5, 0.52, 0]} s={[0.14, 0.7, 0.5]} c="#a02a3a" />
        <Cy p={[1.2, 0.9, 0.5]} r={[0.025, 0.025]} h={2.1} c="#7a5a44" rot={[0, 0, 0.35]} />
      </group>
      {/* striped mooring poles + lanterns */}
      {[-6.2, -3.3, 0.4, 3.4].map((x, i) => (
        <group key={i} position={[x, 0, -1.7]}>
          <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.07, 0.08, 1.9, 10]} /><meshLambertMaterial map={pali} /></mesh>
          <Sp p={[0, 1.72, 0]} s={[0.1, 0.07, 0.1]} c="#e8c25a" />
          <Bulb p={[0.3, 2.35, 0.4]} s={0.07} glow={2.0} />
        </group>
      ))}
      {Array.from({length: 11}, (_, i) => <Gl key={i} p={[-9 + i * 1.8, 3.3 - Math.sin((i / 10) * Math.PI) * 0.4, -12.2]} s={0.7} c={i % 2 ? [255, 214, 140] : [255, 160, 120]} />)}
      <Pigeon p={[2.2, 0, -0.6]} seed={4} rotY={0.8} />
      <Cat p={[-7.2, 0, -1.0]} rotY={1.0} />
      <Steam pos={[-1.6, -0.3, -4.2]} count={5} height={0.6} size={0.5} seed={9} opacity={0.12} />
      <Dust box={[-6, 6, 0.2, 4, -12, 2]} count={120} size={0.04} vel={[0.012, 0.02, 0.01]} seed={81} />
    </group>
  );
};

/* ===================== GELATERIA ===================== */
export const Gelateria: React.FC = () => {
  const floor = checkerTex('gel-floor', '#d9c3cf', '#9fb8b4', 10); floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(5, 5);
  const wall = canvasTex('gel-wall', 256, 256, (ctx, w, h) => { ctx.fillStyle = '#86b8b0'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.1)'; for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 0 : 16; x < w; x += 32) ctx.fillRect(x, y, 30, 14); }, {srgb: true});
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(5, 2);
  const awn = stripe('gel-awn', '#e87a9a', '#f6efe8', 12);
  const menu = chalkTex('gel-menu', ['GELATO', 'cioccolato · 2€', 'pistacchio · 2€', 'fragola · 2€', 'stracciatella · 2€']);
  const flavours = ['#f7a8c4', '#9fe0cf', '#e8d8a0', '#7a4a34', '#a8c04a', '#f2c23c', '#f7a8c4', '#c9a0e8'];
  return (
    <group>
      <hemisphereLight args={['#c8b8e8', '#4a3458', 1.9]} />
      <directionalLight position={[-3, 6, 5]} intensity={0.45} color="#ffd9c8" />
      <pointLight position={[0, 2.7, -1]} color="#ffc8a0" intensity={22} distance={10} decay={2} />
      <pointLight position={[-2.5, 2.2, 0.5]} color="#ffb8c8" intensity={9} distance={8} decay={2} />
      <Pl p={[0, 0, -2]} s={[16, 18]} rot={FLOOR} map={floor} />
      <Pl p={[0, 2, -5]} s={[16, 5]} map={wall} />
      <Pl p={[-6, 2, -2]} s={[18, 5]} rot={[0, Math.PI / 2, 0]} map={wall} />
      <Pl p={[6, 2, -2]} s={[18, 5]} rot={[0, -Math.PI / 2, 0]} map={wall} />
      <Pl p={[0, 4.6, -2]} s={[16, 18]} rot={[Math.PI / 2, 0, 0]} c="#6a5a7a" />
      {/* counter + glass display */}
      <Bx p={[0, 0.5, -3.1]} s={[7.2, 1.0, 1.1]} c="#f1d9e2" />
      <Bx p={[0, 1.02, -3.1]} s={[7.3, 0.06, 1.2]} c="#e87a9a" />
      <mesh position={[0, 1.38, -3.0]}><boxGeometry args={[6.6, 0.62, 0.9]} /><meshLambertMaterial color="#cfe6ee" transparent opacity={0.22} /></mesh>
      {Array.from({length: 8}, (_, i) => (
        <group key={i} position={[-2.9 + i * 0.83, 1.22, -3.0]}>
          <Cy p={[0, 0, 0]} r={[0.3, 0.27]} h={0.2} c="#e9e4f2" />
          <Sp p={[0, 0.16, 0]} s={[0.29, 0.17, 0.29]} c={flavours[i]} />
          <Sp p={[0.05, 0.3, 0.02]} s={[0.12, 0.1, 0.12]} c={flavours[(i + 3) % 8]} />
        </group>
      ))}
      <mesh position={[-1.5, 3.0, -4.9]}><planeGeometry args={[2.2, 1.4]} /><meshBasicMaterial map={menu} toneMapped={false} /></mesh>
      {/* awning over the counter, pendant bulbs, cone stand, stools */}
      <mesh position={[0, 2.9, -3.2]} rotation={[0.35, 0, 0]}><boxGeometry args={[7.4, 0.05, 1.6]} /><meshLambertMaterial map={awn} /></mesh>
      {Array.from({length: 7}, (_, i) => <Bulb key={i} p={[-3.3 + i * 1.1, 2.35, -1.6]} s={0.07} glow={1.8} />)}
      {[-4.2, -3.2, 3.2, 4.2].map((x, i) => (
        <group key={i} position={[x, 0, -1.2 - (i % 2) * 0.5]}>
          <Cy p={[0, 0.5, 0]} r={[0.04, 0.04]} h={1.0} c="#4a3a44" />
          <Cy p={[0, 1.0, 0]} r={[0.26, 0.26]} h={0.1} c={i % 2 ? '#e87a9a' : '#6fb8a8'} />
          <Cy p={[0, 0.02, 0]} r={[0.26, 0.26]} h={0.04} c="#4a3a44" />
        </group>
      ))}
      <Bx p={[4.6, 0.7, -3.9]} s={[0.7, 1.4, 0.5]} c="#e87a9a" />
      {[0, 1, 2].map((i) => <Sp key={i} p={[4.6 + (i - 1) * 0.19, 1.5, -3.9]} s={[0.1, 0.18, 0.1]} c="#e6b66a" />)}
      <Gl p={[0, 2.4, -3]} s={4.5} c={[255, 190, 160]} />
      <Steam pos={[2.2, 1.1, -3.1]} count={5} height={0.45} size={0.2} seed={12} opacity={0.14} />
      <Dust box={[-4, 4, 0.4, 3, -4, 0]} count={90} size={0.035} vel={[0.01, 0.02, 0.01]} seed={91} />
    </group>
  );
};

/* ===================== PIZZERIA ===================== */
export const Pizzeria: React.FC = () => {
  const {t} = useStage();
  const flick = 1 + Math.sin(t * 17) * 0.1 + Math.sin(t * 29.3) * 0.07;
  const brick = canvasTex('piz-brick', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6e4a4e'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { const k = 0.82 + ((x * 7 + y * 3) % 17) / 90; ctx.fillStyle = `rgb(${Math.round(150 * k)},${Math.round(84 * k)},${Math.round(78 * k)})`; ctx.fillRect(x + 2, y + 2, 60, 28); }
  }, {srgb: true});
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(5, 2);
  const floor = cobbleTex('piz-floor', '#6c5a6a', 8); floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(5, 5);
  const cloth = checkerTex('piz-cloth', '#d9534a', '#f6efe8', 6);
  return (
    <group>
      <hemisphereLight args={['#a89ac8', '#3a2a40', 1.5]} />
      <directionalLight position={[-3, 6, 5]} intensity={0.35} color="#ffd0b0" />
      <pointLight position={[3.6, 1.2, -3.4]} color="#ff8a3a" intensity={30 * flick} distance={9} decay={2} />
      <pointLight position={[-1, 2.8, -1]} color="#ffc890" intensity={16} distance={10} decay={2} />
      <Pl p={[0, 0, -2]} s={[16, 18]} rot={FLOOR} map={floor} />
      <Pl p={[0, 2, -5.6]} s={[16, 5]} map={brick} />
      <Pl p={[-6, 2, -2]} s={[18, 5]} rot={[0, Math.PI / 2, 0]} map={brick} />
      <Pl p={[6, 2, -2]} s={[18, 5]} rot={[0, -Math.PI / 2, 0]} map={brick} />
      <Pl p={[0, 4.6, -2]} s={[16, 18]} rot={[Math.PI / 2, 0, 0]} c="#4a3446" />
      {/* wood-fired oven */}
      <group position={[3.6, 0, -4.6]}>
        <Bx p={[0, 0.5, 0]} s={[2.6, 1.0, 1.8]} c="#8a5a4a" />
        <mesh position={[0, 1.0, 0]} scale={[1.5, 1.05, 1.1]}><sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#b0705a" /></mesh>
        <mesh position={[0, 0.62, 1.0]}><circleGeometry args={[0.55, 20]} /><meshBasicMaterial color={new THREE.Color('#ff9a3a').multiplyScalar(2.2 * flick)} toneMapped={false} /></mesh>
        <Gl p={[0, 0.7, 1.2]} s={3.2 * flick} c={[255, 140, 60]} />
        <Cy p={[0, 2.6, -0.3]} r={[0.2, 0.25]} h={1.6} c="#7a5448" />
        <Steam pos={[0, 3.4, -0.3]} count={6} height={0.9} size={0.3} seed={4} opacity={0.14} />
      </group>
      {/* counter with the GIANT pizza */}
      <Bx p={[-1.4, 0.5, -3.6]} s={[4.2, 1.0, 1.1]} c="#7a5a44" />
      <Bx p={[-1.4, 1.03, -3.6]} s={[4.3, 0.07, 1.2]} c="#cdbba0" />
      <Cy p={[-1.6, 1.12, -3.6]} r={[0.95, 0.95]} h={0.06} c="#e0a64a" seg={36} />
      <Cy p={[-1.6, 1.145, -3.6]} r={[0.8, 0.8]} h={0.04} c="#cf5a3a" seg={36} />
      {Array.from({length: 11}, (_, i) => <Cy key={i} p={[-1.6 + Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.15), 1.18, -3.6 + Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.15)]} r={[0.11, 0.11]} h={0.03} c="#b0302f" seg={14} />)}
      <Steam pos={[-1.6, 1.25, -3.6]} count={6} height={0.5} size={0.28} seed={6} opacity={0.16} />
      {/* checkered tables with candles */}
      {[[-4.2, -1.0], [-2.4, 0.4], [3.6, -0.6], [1.2, 0.9]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cy p={[0, 0.36, 0]} r={[0.05, 0.05]} h={0.72} c="#3a2a30" />
          <Cy p={[0, 0.74, 0]} r={[0.5, 0.5]} h={0.05} c="#ffffff" seg={24} />
          <mesh position={[0, 0.77, 0]} rotation={FLOOR}><circleGeometry args={[0.5, 24]} /><meshLambertMaterial map={cloth} /></mesh>
          <Cy p={[0, 0.84, 0]} r={[0.03, 0.03]} h={0.12} c="#f1e8d4" />
          <Bulb p={[0, 0.94, 0]} s={0.03 * (0.9 + 0.2 * Math.sin(t * 11 + i))} glow={0.9} />
        </group>
      ))}
      {Array.from({length: 6}, (_, i) => <Bulb key={i} p={[-4.6 + i * 1.9, 2.9 - (i % 2) * 0.15, -1.8]} s={0.06} glow={1.6} />)}
      <Dust box={[-4, 4, 0.4, 3, -4, 0]} count={90} size={0.035} vel={[0.01, 0.02, 0.01]} seed={77} color="#ffcf9a" />
    </group>
  );
};
