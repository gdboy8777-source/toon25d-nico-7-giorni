/**
 * v12 Italian set: LUNGOMARE ALL'ORA BLU — a seaside promenade at blue hour.
 * Gradient sky + moon, a sea with a flickering moon-path, a far headland with a lit village, a LIGHTHOUSE whose beam sweeps the water,
 * three moored boats bobbing on the swell (hull + cabin + mast + lantern), umbrella pines, three lamp posts, a bench, bollards,
 * a swaying festoon of bulbs, seagulls crossing, drifting sea-spray.
 * Rules as italy2/3/4: metres, floor y = 0, camera at +z looking toward -z.
 * Promenade spans x in [-6.5, 6.5], z in [-3.0, 6]; sea wall at z = -3.2; water beyond.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust} from '../fx';
import {canvasTex, vGradTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];

const Layer: React.FC<{p: V; s: [number, number]; map: THREE.Texture; color?: string}> = ({p, s, map, color = '#ffffff'}) => (
  <mesh position={p}><planeGeometry args={s} /><meshBasicMaterial map={map} color={color} transparent toneMapped={false} depthWrite={false} fog={false} /></mesh>
);

/** headland silhouette with a lit village climbing it */
const headlandTex = (key: string, base: string, win: string) => canvasTex(key, 1024, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 16) { const k = x / w; ctx.lineTo(x, h - (40 + 120 * Math.exp(-Math.pow((k - 0.28) / 0.22, 2)) + 50 * Math.exp(-Math.pow((k - 0.78) / 0.12, 2)) + Math.sin(x * 0.05) * 6)); }
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  let r = 77; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < 90; i++) { const x = 60 + rnd() * 520, y = h - 30 - rnd() * 110 * Math.exp(-Math.pow((x / w - 0.28) / 0.3, 2)); ctx.fillStyle = win; ctx.fillRect(x, y, 5, 7); }
}, {srgb: true});

const beamTex = () => canvasTex('lung-beam', 512, 64, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,238,190,0.9)'); g.addColorStop(1, 'rgba(255,238,190,0)');
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, h / 2 - 3); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(0, h / 2 + 3); ctx.closePath(); ctx.fill();
}, {srgb: true});

const Lighthouse: React.FC = () => {
  const {t} = useStage();
  const bt = beamTex();
  const flare = 0.75 + 0.25 * Math.max(0, Math.sin(t * 1.2));
  return (
    <group position={[-12, 0, -22]}>
      <Cy p={[0, 1.4, 0]} r={[1.5, 1.8]} h={2.8} c="#e9e2ea" />
      <Cy p={[0, 3.4, 0]} r={[1.25, 1.5]} h={1.2} c="#b8484a" />
      <Cy p={[0, 4.6, 0]} r={[1.05, 1.25]} h={1.2} c="#e9e2ea" />
      <Cy p={[0, 5.8, 0]} r={[0.9, 1.05]} h={1.2} c="#b8484a" />
      <Cy p={[0, 6.7, 0]} r={[1.1, 1.1]} h={0.16} c="#2a2540" />
      <Cy p={[0, 7.25, 0]} r={[0.6, 0.6]} h={0.95} c="#ffe6a8" seg={12} />
      <Cy p={[0, 7.9, 0]} r={[0.05, 0.8]} h={0.45} c="#2a2540" />
      <Gl p={[0, 7.25, 0.4]} s={7 * flare} c={[255, 214, 140]} />
      <group position={[0, 7.25, 0]} rotation={[0, t * 0.6, 0]}>
        <mesh position={[8, 0, 0]}><planeGeometry args={[16, 1.4]} /><meshBasicMaterial map={bt} transparent toneMapped={false} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} opacity={0.75} side={THREE.DoubleSide} /></mesh>
        <mesh position={[-8, 0, 0]} rotation={[0, Math.PI, 0]}><planeGeometry args={[16, 1.4]} /><meshBasicMaterial map={bt} transparent toneMapped={false} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} opacity={0.75} side={THREE.DoubleSide} /></mesh>
      </group>
    </group>
  );
};

const Boat: React.FC<{p: V; k?: number; hull: string; trim: string; seed: number}> = ({p, k = 1, hull, trim, seed}) => {
  const {t} = useStage();
  const bob = Math.sin(t * 1.3 + seed) * 0.07, roll = Math.sin(t * 0.9 + seed * 2) * 0.05, pitch = Math.sin(t * 1.1 + seed * 3) * 0.03;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} scale={k} rotation={[pitch, 0, roll]}>
      <Bx p={[0, 0.2, 0]} s={[3.2, 0.5, 1.1]} c={hull} />
      <Bx p={[0, 0.5, 0]} s={[3.3, 0.1, 1.2]} c={trim} />
      <Bx p={[-0.2, 0.9, 0]} s={[1.1, 0.7, 0.8]} c="#efe6d4" />
      <Bx p={[-0.2, 1.3, 0]} s={[1.3, 0.1, 0.95]} c={trim} />
      <Cy p={[0.9, 1.6, 0]} r={[0.04, 0.05]} h={2.2} c="#5a4636" />
      <Bulb p={[0.9, 2.78, 0]} s={0.07} glow={1.1 + Math.sin(t * 3 + seed) * 0.1} />
    </group>
  );
};

const Pine: React.FC<{p: V; k?: number; seed?: number}> = ({p, k = 1, seed = 0}) => {
  const {t} = useStage();
  const sw = Math.sin(t * 0.7 + seed) * 0.012;
  return (
    <group position={p} scale={k}>
      <Cy p={[0, 1.8, 0]} r={[0.11, 0.2]} h={3.6} c="#5a4030" />
      <group rotation={[sw, 0, sw]}>
        <Sp p={[0, 3.9, 0]} s={[1.7, 0.5, 1.5]} c="#2a5444" />
        <Sp p={[-0.9, 3.6, 0.2]} s={[1.0, 0.36, 0.9]} c="#31604d" />
        <Sp p={[0.95, 3.7, -0.1]} s={[1.0, 0.34, 0.9]} c="#244a3c" />
      </group>
    </group>
  );
};

const Lamp: React.FC<{p: V; seed: number}> = ({p, seed}) => {
  const {t} = useStage();
  return (
    <group position={p}>
      <Cy p={[0, 0.08, 0]} r={[0.2, 0.24]} h={0.16} c="#2a2a3a" />
      <Cy p={[0, 1.6, 0]} r={[0.05, 0.07]} h={3.2} c="#2a2a3a" />
      <Bx p={[0, 3.25, 0]} s={[0.34, 0.06, 0.34]} c="#2a2a3a" />
      <Bulb p={[0, 3.12, 0]} s={0.12} glow={1.5 + Math.sin(t * 7 + seed) * 0.04} />
    </group>
  );
};

const Gull: React.FC<{seed: number}> = ({seed}) => {
  const {t} = useStage();
  const u = (t * 0.045 + seed * 0.29) % 1, x = 18 - u * 36, y = 5 + Math.sin(u * 9 + seed) * 0.9 + seed * 0.3, flap = Math.sin(t * 6 + seed * 2) * 0.55;
  return (
    <group position={[x, y, -16 - seed * 1.5]}>
      <mesh rotation={[0, 0, flap]} position={[-0.16, 0, 0]}><planeGeometry args={[0.34, 0.06]} /><meshBasicMaterial color="#f0ecf8" side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, -flap]} position={[0.16, 0, 0]}><planeGeometry args={[0.34, 0.06]} /><meshBasicMaterial color="#f0ecf8" side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

const Glitter: React.FC<{i: number}> = ({i}) => {
  const {t} = useStage();
  const z = -6 - i * 1.35, x = Math.sin(i * 2.7) * (0.4 + i * 0.12) + 4.0, o = 0.25 + 0.5 * Math.max(0, Math.sin(t * 3 + i * 1.9));
  return <mesh position={[x, 0.03, z]} rotation={FLOOR}><planeGeometry args={[0.9 + i * 0.16, 0.07]} /><meshBasicMaterial color="#ffeec0" transparent opacity={o} toneMapped={false} depthWrite={false} fog={false} /></mesh>;
};

export const Lungomare: React.FC = () => {
  const {t} = useStage();
  const sky = vGradTex('lung-sky', [[0, '#141a46'], [0.4, '#2e3a80'], [0.75, '#7a6aa8'], [1, '#f0a888']]);
  const far = headlandTex('lung-far', '#2a2e62', '#ffd38a');
  const sea = vGradTex('lung-sea', [[0, '#3a4a8a'], [0.5, '#1f2a60'], [1, '#141a46']]);
  const pave = canvasTex('lung-pave', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9a98ac'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const v = ((x * 11 + y * 7) % 6) * 4; ctx.fillStyle = `rgb(${150 + v},${148 + v},${170 + v})`; ctx.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28);
    }
  }, {srgb: true});
  pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(5, 4);
  const N = 13;
  return (
    <group>
      <hemisphereLight args={['#aab8f0', '#4a3a6a', 1.5]} />
      <directionalLight position={[8, 6, -6]} intensity={0.9} color="#bcc8ff" />
      <pointLight position={[0, 3, 0.5]} color="#ffd6a0" intensity={16} distance={10} decay={2} />
      <pointLight position={[-4.4, 3, -1.5]} color="#ffd6a0" intensity={7} distance={6} decay={2} />
      <pointLight position={[4.4, 3, -1.5]} color="#ffd6a0" intensity={7} distance={6} decay={2} />
      {/* sky, moon, headland, sea */}
      <Layer p={[0, 12, -60]} s={[170, 64]} map={sky} />
      <Sp p={[9, 10.5, -58]} s={[2.4, 2.4, 1]} c="#fff4d6" unlit />
      <Gl p={[9, 10.5, -57]} s={20} c={[200, 215, 255]} />
      <Layer p={[-4, 2.4, -42]} s={[90, 22.5]} map={far} />
      <mesh position={[0, -0.02, -32]} rotation={FLOOR}><planeGeometry args={[160, 64]} /><meshBasicMaterial map={sea} toneMapped={false} fog={false} /></mesh>
      {Array.from({length: 22}, (_, i) => <Glitter key={i} i={i} />)}
      <Lighthouse />
      {[0, 1, 2, 3].map((i) => <Gull key={i} seed={i + 1} />)}
      {/* boats on the swell */}
      <Boat p={[-3.4, -0.05, -5.0]} k={1.2} hull="#2f5f8a" trim="#e9e2ea" seed={1} />
      <Boat p={[4.6, -0.05, -7.4]} k={1.35} hull="#b8484a" trim="#f2e8d0" seed={4} />
      <Boat p={[-8.5, -0.05, -11]} k={1.5} hull="#e9e2ea" trim="#2f5f8a" seed={7} />
      {/* promenade + sea wall */}
      <Pl p={[0, 0, 1.4]} s={[16, 9.4]} rot={FLOOR} map={pave} />
      <Bx p={[0, 0.34, -3.2]} s={[16, 0.68, 0.5]} c="#c8c0d0" />
      <Bx p={[0, 0.72, -3.2]} s={[16, 0.1, 0.62]} c="#ddd6e4" />
      <Bx p={[0, -0.6, -3.5]} s={[16, 1.2, 0.2]} c="#6a6488" />
      {[-6.2, -2.0, 2.2, 6.4].map((x) => <Bx key={x} p={[x, 0.5, -3.2]} s={[0.4, 1.0, 0.56]} c="#d6cfdc" />)}
      {/* bollards + bench */}
      {[-5.4, -3.3, 3.3, 5.4].map((x, i) => <Cy key={i} p={[x, 0.3, -2.7]} r={[0.1, 0.13]} h={0.6} c="#3a3a52" />)}
      <group position={[-1.4, 0, -2.5]}>
        <Bx p={[0, 0.46, 0]} s={[1.8, 0.07, 0.5]} c="#7a4a32" />
        <Bx p={[0, 0.82, -0.22]} s={[1.8, 0.4, 0.06]} c="#7a4a32" />
        {[-0.8, 0.8].map((x) => <Bx key={x} p={[x, 0.22, 0]} s={[0.07, 0.44, 0.44]} c="#2a2a3a" />)}
      </group>
      {/* pines, lamps */}
      <Pine p={[-6.0, 0, -1.4]} seed={1} />
      <Pine p={[6.2, 0, -2.2]} k={1.2} seed={3} />
      <Pine p={[-7.4, 0, -5.6]} k={1.1} seed={5} />
      <Lamp p={[-4.4, 0, -2.7]} seed={1} />
      <Lamp p={[0.6, 0, -2.9]} seed={2} />
      <Lamp p={[4.6, 0, -2.7]} seed={3} />
      {/* festoon of bulbs strung lamp to lamp */}
      {Array.from({length: N}, (_, i) => { const u = i / (N - 1); return <Bulb key={i} p={[-4.4 + u * 9, 3.1 - Math.sin(u * Math.PI) * 0.36 + Math.sin(t * 1.2 + i) * 0.015, -2.8]} s={0.06} glow={1.0} />; })}
      <Dust box={[-6, 6, 0.3, 3.6, -3, 5]} count={90} size={0.03} vel={[0.02, 0.01, 0.004]} seed={77} color="#dfe8ff" />
    </group>
  );
};
