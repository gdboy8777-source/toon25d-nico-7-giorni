/**
 * Episode sets for "E se diventassi il ragazzo più attraente della scuola… per 7 giorni?"  (Toon25D, channel italiano)
 *   LiceoAula · LiceoCorridoio · CameraNico · BagnoNico · CasaMatteo
 * Rules as italy2..8: metres, floor y = 0, procedural geometry + painted canvas textures + real lights (no generated images).
 * Italian-school authenticity: terrazzo floor, two-tone painted walls (dado), wired-glass door panel, tapparelle, radiator,
 * wall clock, carta geografica, bacheca, appendiabiti — no locker wall, no cafeteria.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust, Shaft, GlowPlane, Steam} from '../fx';
import {canvasTex, paintTex} from '../textures';
import {useStage} from '../stageCtx';
import {rng} from '../util';
import {Bx, Pl, Cy, Sp, Gl, Bulb} from './italy2';
import {AulaDecor, CorridoioDecor, CameraDecor, BagnoDecor, FestaDecor} from './italianDecor';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];
const CEIL: V = [Math.PI / 2, 0, 0];
const rep = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

/** two-tone Italian wall: dado (lower band) + upper paint + a dark rail between them */
const wallTex = (key: string, lower: string, upper: string, split = 0.36) => {
  const t = canvasTex(key, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = upper; ctx.fillRect(0, 0, w, h);
    if (split > 0) { ctx.fillStyle = lower; ctx.fillRect(0, h * (1 - split), w, h * split); ctx.fillStyle = 'rgba(20,20,40,0.35)'; ctx.fillRect(0, h * (1 - split) - 3, w, 4); }
    // v16: plaster grain. v15 placed 900 dots on the lattice ((i*97)%w, (i*53)%h) => regular diagonal rows, and the 256 px canvas was then
    // stretched 3x wider than tall over the long walls => the rows turned into DASHED LINES running across every wall (bedroom, corridor).
    // Now: seeded random positions, soft, with horizontal wrap-around so the tile repeats seamlessly (see userData.tileAspect + Pl).
    const r = rng(key.length * 131 + 17);
    for (let i = 0; i < 700; i++) {
      const x = r() * w, y = r() * h, d = 2 + r() * 4;
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '10,10,30'},${0.012 + r() * 0.028})`;
      ctx.fillRect(x, y, d, d); if (x + d > w) ctx.fillRect(x - w, y, d, d);
    }
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, {srgb: true});
  t.userData.tileAspect = true; // Pl repeats it horizontally with square texels instead of stretching it
  return t;
};

const terrazzo = (key: string, base: string, rx: number, ry: number) =>
  rep(canvasTex(key, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const cols = ['#8d8ca6', '#6c7088', '#7c7a96', '#555a74', '#9a99b2']; // v19: cool terrazzo chips
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.ellipse((i * 79) % w, (i * 131) % h, 2 + (i % 4), 1.5 + (i % 3), i, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(20,20,40,0.28)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h); // tile joints
  }, {srgb: true}), rx, ry);

const parquet = (key: string, base: [number, number, number], rx: number, ry: number) =>
  rep(canvasTex(key, 512, 512, (ctx, w, h) => {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const v = ((r * 7 + c * 13) % 9) * 3;
      ctx.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`;
      const off = (r % 2) * 64; ctx.fillRect(c * 128 + off - 64, r * 64, 126, 62);
      ctx.fillRect(c * 128 + off + 64, r * 64, 126, 62);
    }
    ctx.fillStyle = 'rgba(20,10,5,0.45)';
    for (let r = 0; r < 8; r++) ctx.fillRect(0, r * 64, w, 2);
    for (let k = 0; k < 40; k++) ctx.fillRect(((k * 61) % 8) * 64, (k * 37) % h, 2, 64);
  }, {srgb: true}), rx, ry);

/* ---------- shared furniture ---------- */
const Desk: React.FC<{p: V; w?: number; tone?: string}> = ({p, w = 1.2, tone = '#a49db7'}) => (
  <group position={p}>
    <Bx p={[0, 0.74, 0]} s={[w, 0.04, 0.56]} c={tone} />
    <Bx p={[0, 0.715, 0]} s={[w + 0.02, 0.02, 0.58]} c="#6c687a" />
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} p={[sx * (w / 2 - 0.05), 0.36, sz * 0.22]} r={[0.017, 0.017]} h={0.72} c="#4b5060" seg={6} />))}
    <Bx p={[0, 0.5, 0.05]} s={[w - 0.1, 0.03, 0.4]} c="#615d6a" /><Bx p={[0, 0.5, 0.26]} s={[w - 0.04, 0.46, 0.02]} c="#7e788d" />
  </group>
);
const Chair: React.FC<{p: V; c?: string}> = ({p, c = '#3d6f8c'}) => (
  <group position={p}>
    <Bx p={[0, 0.44, 0]} s={[0.42, 0.04, 0.4]} c={c} />
    <Bx p={[0, 0.72, -0.19]} s={[0.4, 0.28, 0.03]} c={c} />
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} p={[sx * 0.18, 0.22, sz * 0.17]} r={[0.013, 0.013]} h={0.44} c="#4b5060" seg={6} />))}
  </group>
);

/* ===================================================================================================== AULA */
const LiceoAulaBase: React.FC = () => {
  const {t} = useStage();
  const floor = terrazzo('aula-floor', '#5b5a6e', 5, 6);
  const wall = wallTex('aula-wall', '#3b4a5c', '#6a6b82');
  const side = wallTex('aula-wall-l', '#3b4a5c', '#62647c');
  const sway = Math.sin(t * 0.7) * 0.012;
  const clockA = (t * 2 * Math.PI) / 60; // second hand
  const mapTex = canvasTex('aula-map', 256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#d8cfae'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8fb4c9'; ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#9bb66a'; ctx.strokeStyle = '#4a5a30'; ctx.lineWidth = 3; ctx.beginPath(); // stylised Italian boot
    const pts: Array<[number, number]> = [[90, 40], [130, 36], [150, 62], [140, 100], [165, 130], [190, 160], [210, 200], [205, 232], [185, 226], [172, 190], [150, 172], [138, 210], [150, 262], [130, 300], [108, 290], [112, 250], [96, 200], [86, 150], [60, 110], [66, 70]];
    ctx.moveTo(pts[0][0], pts[0][1]); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(112, 322, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // Sicilia
    ctx.fillStyle = '#e8e0c4'; ctx.fillRect(0, 0, w, 8); ctx.fillStyle = '#35333a'; ctx.fillRect(0, h - 10, w, 10);
  }, {srgb: true});
  const notice = canvasTex('aula-bacheca', 256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#9a93b0'; ctx.fillRect(0, 0, w, h);
    const sheets = ['#f2efe6', '#f4d98a', '#bcd5ee', '#f2efe6', '#e9b8b8', '#f2efe6'];
    sheets.forEach((c, i) => { ctx.save(); ctx.translate(22 + (i % 3) * 78, 18 + Math.floor(i / 3) * 84); ctx.rotate(((i * 7) % 5 - 2) * 0.03); ctx.fillStyle = c; ctx.fillRect(0, 0, 62, 70); ctx.fillStyle = 'rgba(30,30,60,0.5)'; for (let l = 0; l < 6; l++) ctx.fillRect(6, 10 + l * 9, 40 + (l * 7) % 14, 2); ctx.fillStyle = '#c4443f'; ctx.fillRect(28, -2, 6, 6); ctx.restore(); });
  }, {srgb: true});
  const seats: Array<[number, number]> = [[-3.3, -3.5], [-2.0, -3.5], [0.6, -3.5], [1.9, -3.5], [3.5, -3.5], [-3.3, -1.5], [-2.0, -1.5], [0.6, -1.5], [1.9, -1.5], [3.5, -1.5], [-3.3, 0.5], [0.6, 0.5], [1.9, 0.5]];
  return (
    <group>
      <hemisphereLight args={['#f0e2d0', '#3b3a58', 0.95]} />
      {/* key: daylight through the three left windows (camera-left), soft; weak cool ceiling fill */}
      {[-4.4, -1.4, 1.6].map((z) => <pointLight key={z} position={[-4.3, 2.1, z]} color="#e4ecff" intensity={13} distance={9.5} decay={2} />)}
      {[-3.6, -0.2, 3.2].map((x) => <pointLight key={x} position={[x, 3.1, -1.4]} color="#f1f3ff" intensity={4.5} distance={8} decay={2} />)}
      <Pl p={[0, 0, -0.5]} s={[10.4, 12.4]} rot={FLOOR} map={floor} />
      <Pl p={[0, 3.4, -0.5]} s={[10.4, 12.4]} rot={CEIL} c="#8a8aa0" />
      <Pl p={[0, 1.7, -6.5]} s={[10.4, 3.4]} map={wall} />
      <Pl p={[-5.0, 1.7, -0.5]} s={[12.4, 3.4]} rot={[0, Math.PI / 2, 0]} map={side} />
      <Pl p={[5.0, 1.7, -0.5]} s={[12.4, 3.4]} rot={[0, -Math.PI / 2, 0]} map={side} />
      <Pl p={[0, 1.7, 5.6]} s={[10.4, 3.4]} map={wall} />
      {/* windows (left wall): frames, bright sky, tapparella blinds half down that sway a little */}
      {[-4.4, -1.4, 1.6].map((z, i) => (
        <group key={z} position={[-4.96, 1.95, z]}>
          <Pl p={[0, 0, 0.0]} s={[1.9, 1.7]} rot={[0, Math.PI / 2, 0]} c="#cfe0ff" unlit mul={1.25} />
          <Bx p={[0.03, 0, 0]} s={[0.05, 1.78, 0.06]} c="#e6e2d8" /><Bx p={[0.03, 0, -0.95]} s={[0.05, 1.78, 0.06]} c="#e6e2d8" /><Bx p={[0.03, 0, 0.95]} s={[0.05, 1.78, 0.06]} c="#e6e2d8" />
          <Bx p={[0.03, 0.88, 0]} s={[0.05, 0.06, 1.9]} c="#e6e2d8" /><Bx p={[0.03, -0.88, 0]} s={[0.05, 0.06, 1.9]} c="#e6e2d8" /><Bx p={[0.03, 0, 0]} s={[0.05, 1.7, 0.04]} c="#e6e2d8" />
          <Bx p={[0.07, 0.56 + (i === 1 ? -0.18 : 0), 0]} s={[0.04, 0.5 + (i === 1 ? 0.18 : 0), 1.9]} c="#aeb3bd" rot={[sway * (i + 1), 0, 0]} />
          <Shaft from={[-0.1, 0.4, 0]} to={[3.6, -1.9, 0.5]} r0={0.5} r1={1.5} opacity={0.1} color="#eaf1ff" />
          <Bx p={[0.14, -1.35, 0]} s={[0.22, 0.62, 1.7]} c="#e9e6df" />
          {[...Array(8)].map((_, k) => <Bx key={k} p={[0.15, -1.35, -0.7 + k * 0.2]} s={[0.2, 0.55, 0.02]} c="#cfccc4" />)}
        </group>
      ))}
      {/* back wall: wall clock, carta geografica, bacheca, crocifisso, coat hooks + a jacket, door with wired-glass panel */}
      <group position={[-2.8, 2.65, -6.44]}>
        <Cy p={[0, 0, 0]} r={[0.26, 0.26]} h={0.05} c="#f1eee6" seg={24} rot={[Math.PI / 2, 0, 0]} />
        <Bx p={[0, 0, 0.03]} s={[0.025, 0.2, 0.01]} c="#1d1a22" rot={[0, 0, 0.9]} /><Bx p={[0, 0, 0.032]} s={[0.02, 0.13, 0.01]} c="#1d1a22" rot={[0, 0, -0.4]} />
        <Bx p={[0, 0, 0.036]} s={[0.006, 0.23, 0.01]} c="#c4443f" rot={[0, 0, -clockA]} />
      </group>
      <Pl p={[-0.2, 2.0, -6.46]} s={[1.0, 1.35]} map={mapTex} />
      <Bx p={[1.6, 2.7, -6.46]} s={[0.04, 0.3, 0.02]} c="#27262a" /><Bx p={[1.6, 2.74, -6.46]} s={[0.18, 0.04, 0.02]} c="#27262a" />
      <Pl p={[2.7, 1.9, -6.46]} s={[1.5, 1.1]} map={notice} />
      <group position={[-4.1, 1.35, -6.4]}>
        <Bx p={[0, 0, 0]} s={[1.3, 0.05, 0.08]} c="#5c586a" />
        {[-0.5, -0.17, 0.17, 0.5].map((x) => <Cy key={x} p={[x, -0.06, 0.06]} r={[0.02, 0.02]} h={0.12} c="#8a8f9c" seg={6} rot={[Math.PI / 2, 0, 0]} />)}
        <Bx p={[-0.17, -0.38, 0.1]} s={[0.34, 0.7, 0.07]} c="#3f4f6c" /><Bx p={[0.5, -0.25, 0.1]} s={[0.3, 0.44, 0.1]} c="#6b657a" />
      </group>
      <group position={[4.35, 0, -6.44]}>
        <Bx p={[0, 1.05, 0]} s={[1.0, 2.1, 0.06]} c="#77718a" /><Bx p={[0.35, 1.0, 0.04]} s={[0.1, 0.1, 0.02]} c="#ccd0d8" />
        <Pl p={[0, 1.55, 0.04]} s={[0.36, 0.7]} c="#bdd0e6" unlit mul={0.9} />
        {[-0.18, -0.06, 0.06, 0.18].map((x) => <Bx key={x} p={[x, 1.55, 0.045]} s={[0.004, 0.7, 0.004]} c="#6c7280" />)}
        <Bx p={[0.58, 1.05, 0]} s={[0.1, 2.15, 0.1]} c="#e6e2d8" /><Bx p={[-0.58, 1.05, 0]} s={[0.1, 2.15, 0.1]} c="#e6e2d8" />
      </group>
      {/* right wall: green exit sign (v20: the old Gl s=0.9 [90,220,150] bloomed into a green blob in every classroom wide — an exit
          sign is a small dim panel, not a torch) */}
      <Bx p={[4.92, 2.95, -4.4]} s={[0.04, 0.2, 0.6]} c="#2fa062" unlit mul={0.7} /><Gl p={[4.8, 2.95, -4.4]} s={0.3} c={[60, 150, 105]} />
      {/* radiator under the windows */}
      {[-4.4, -1.4, 1.6].map((z) => <Bx key={z} p={[-4.82, 0.45, z]} s={[0.12, 0.62, 1.35]} c="#e8e6e0" />)}
      {/* desks + chairs facing the camera (students face the cattedra / lavagna behind the lens) */}
      {seats.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Desk p={[x, 0, z + 0.62]} w={1.0} />
          <Chair p={[x, 0, z - 0.28]} c={(x * 7 + z * 3) % 2 > 1 ? '#3d6f8c' : '#5c6e86'} />
        </group>
      ))}
      {/* props on Nico's desk: notebook + pencil case + bag on floor */}
      <Bx p={[-3.35, 0.77, -2.92]} s={[0.3, 0.012, 0.22]} c="#e8e4d6" rot={[0, 0.2, 0]} /><Bx p={[-3.0, 0.78, -2.95]} s={[0.2, 0.04, 0.07]} c="#c4443f" />
      <Bx p={[-3.75, 0.2, -3.2]} s={[0.34, 0.4, 0.14]} c="#3a4560" rot={[0, 0.3, 0]} />
      {/* v20 P1-8: soft pools of window light on the floor where each shaft lands (the cheap 'glossy floor' read) */}
      {[-4.4, -1.4, 1.6].map((z) => <GlowPlane key={`gp${z}`} pos={[-1.55, 0.014, z + 0.5]} size={[3.8, 2.8]} color="#cfe0ff" opacity={0.12} />)}
      {/* ceiling LED panels (visible in wides) */}
      {[-3.4, 0.4, 3.4].flatMap((x) => [-4, -1, 2].map((z) => <Pl key={`${x}${z}`} p={[x, 3.38, z]} s={[1.2, 0.3]} rot={CEIL} c="#f4f6ff" unlit mul={1.1} />))}
      <Dust box={[-4.6, 0, 0.2, 3.0, -6, 4]} count={70} size={0.02} vel={[0.004, 0.003, 0.002]} seed={31} color="#fff6e6" opacity={0.55} />
    </group>
  );
};

/* ===================================================================================================== CORRIDOIO */
const LiceoCorridoioBase: React.FC = () => {
  const floor = terrazzo('cor-floor', '#5b5a6e', 3, 12);
  const wall = wallTex('cor-wall', '#3b4a5c', '#6a6b82');
  const wallA = rep(wallTex('cor-wall-a', '#3b4a5c', '#6a6b82'), 6, 1);
  const wallB = rep(wallTex('cor-wall-b', '#3b4a5c', '#6a6b82'), 6, 1);
  const dR = canvasTex('cor-door', 128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7a748c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 18; i++) ctx.fillRect(0, i * 14, w, 1);
    ctx.fillStyle = '#c3d3e4'; ctx.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.36); // wired glass
    ctx.strokeStyle = 'rgba(70,80,100,0.8)'; ctx.lineWidth = 1;
    for (let k = 0; k <= 6; k++) { ctx.beginPath(); ctx.moveTo(w * 0.3 + k * w * 0.4 / 6, h * 0.12); ctx.lineTo(w * 0.3 + k * w * 0.4 / 6, h * 0.48); ctx.stroke(); ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.12 + k * h * 0.36 / 6); ctx.lineTo(w * 0.7, h * 0.12 + k * h * 0.36 / 6); ctx.stroke(); }
    ctx.fillStyle = '#ccd0d8'; ctx.fillRect(w * 0.82, h * 0.55, 6, 22);
    ctx.fillStyle = '#f2efe6'; ctx.fillRect(w * 0.38, h * 0.02, w * 0.24, h * 0.05); ctx.fillStyle = '#2a2f55'; ctx.fillRect(w * 0.42, h * 0.035, w * 0.16, 3); // class plate
  }, {srgb: true});
  const notice = canvasTex('cor-notice', 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#9a93b0'; ctx.fillRect(0, 0, w, h);
    ['#f2efe6', '#bcd5ee', '#f4d98a', '#f2efe6', '#e9b8b8'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(10 + i * 48, 14 + (i % 2) * 38, 40, 60); ctx.fillStyle = 'rgba(30,30,60,0.5)'; for (let l = 0; l < 5; l++) ctx.fillRect(14 + i * 48, 22 + (i % 2) * 38 + l * 9, 30, 2); });
  }, {srgb: true});
  const vend = (key: string, a: string, b: string) => canvasTex(key, 128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#20263a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = a; ctx.fillRect(8, 8, w - 16, 20);
    const cols = ['#d94f4f', '#e8b04a', '#4a8fd9', '#59b36a', '#f0f0f0', '#9a5ac8'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = cols[(r * 4 + c) % cols.length]; ctx.fillRect(12 + c * 26, 36 + r * 28, 20, 22); }
    ctx.fillStyle = b; ctx.fillRect(10, h - 56, 40, 30); ctx.fillStyle = '#11141f'; ctx.fillRect(w - 44, h - 50, 30, 36);
  }, {srgb: true});
  const zs = [1.2, -2.2, -5.6, -9.0];
  return (
    <group>
      <hemisphereLight args={['#f0e2d0', '#3a3a58', 0.9]} />
      {zs.map((z) => <pointLight key={z} position={[0, 3.0, z]} color="#eef1ff" intensity={9} distance={7.5} decay={2} />)}
      <pointLight position={[0, 1.8, -13]} color="#dfe9ff" intensity={14} distance={10} decay={2} />
      {/* big courtyard windows on the left wall = directional daylight key from camera-left */}
      {[-0.4, -4.6, -8.8].map((z) => <pointLight key={z} position={[-2.4, 2.1, z]} color="#e4ecff" intensity={9} distance={7} decay={2} />)}
      <Pl p={[0, 0, -4.5]} s={[5.4, 18]} rot={FLOOR} map={floor} />
      <Pl p={[0, 3.3, -4.5]} s={[5.4, 18]} rot={CEIL} c="#8a8aa0" />
      <Pl p={[-2.7, 1.65, -4.5]} s={[18, 3.3]} rot={[0, Math.PI / 2, 0]} map={wallA} />
      <Pl p={[2.7, 1.65, -4.5]} s={[18, 3.3]} rot={[0, -Math.PI / 2, 0]} map={wallB} />
      <Pl p={[0, 1.65, -13.4]} s={[5.4, 3.3]} c="#dfe8ff" unlit mul={1.15} /> {/* stairwell window glow at the far end */}
      <Pl p={[0, 1.65, 4.6]} s={[5.4, 3.3]} map={wall} />
      {/* left wall: banks of windows onto the courtyard */}
      {[-0.4, -4.6, -8.8].map((z) => (
        <group key={z} position={[-2.66, 2.05, z]}>
          <Pl p={[0, 0, 0]} s={[2.6, 1.5]} rot={[0, Math.PI / 2, 0]} c="#cfe0ff" unlit mul={1.15} />
          {[-0.65, 0.0, 0.65].map((o) => <Bx key={o} p={[0.04, 0, o]} s={[0.05, 1.5, 0.05]} c="#e6e2d8" />)}
          <Bx p={[0.04, 0.75, 0]} s={[0.05, 0.05, 2.7]} c="#e6e2d8" /><Bx p={[0.04, -0.75, 0]} s={[0.05, 0.05, 2.7]} c="#e6e2d8" /><Bx p={[0.04, 0, 0]} s={[0.05, 0.04, 2.6]} c="#e6e2d8" />
          <Shaft from={[-0.1, 0.2, 0]} to={[2.2, -1.9, 0.6]} r0={0.5} r1={1.3} opacity={0.085} color="#eaf1ff" />
          <Bx p={[0.16, -1.1, 0]} s={[0.2, 0.62, 1.6]} c="#e9e6df" />
        </group>
      ))}
      {/* right wall: classroom doors with wired glass, class plates, bacheca, extinguisher, vending machines */}
      {[-1.4, -6.6].map((z) => (
        <group key={z} position={[2.66, 0, z]}>
          <Pl p={[-0.03, 1.1, 0]} s={[1.05, 2.2]} rot={[0, -Math.PI / 2, 0]} map={dR} />
          <Bx p={[-0.03, 1.1, 0.58]} s={[0.1, 2.25, 0.1]} c="#e6e2d8" /><Bx p={[-0.03, 1.1, -0.58]} s={[0.1, 2.25, 0.1]} c="#e6e2d8" /><Bx p={[-0.03, 2.2, 0]} s={[0.1, 0.1, 1.25]} c="#e6e2d8" />
        </group>
      ))}
      <Pl p={[2.62, 1.75, -4.0]} s={[1.5, 0.95]} rot={[0, -Math.PI / 2, 0]} map={notice} />
      <Bx p={[2.55, 0.9, -3.05]} s={[0.14, 0.45, 0.14]} c="#c4443f" /><Cy p={[2.5, 1.18, -3.05]} r={[0.03, 0.05]} h={0.1} c="#222" seg={8} />
      {[-8.6, -9.6].map((z, i) => (
        <group key={z} position={[2.42, 0, z]}>
          <Bx p={[0, 0.95, 0]} s={[0.55, 1.9, 0.85]} c="#20263a" />
          <Pl p={[-0.29, 1.1, 0]} s={[0.78, 1.3]} rot={[0, -Math.PI / 2, 0]} map={vend(`vend${i}`, i ? '#59b36a' : '#4a8fd9', '#e8b04a')} unlit mul={0.9} />
          <Gl p={[-0.45, 1.2, 0]} s={1.5} c={i ? [110, 220, 140] : [110, 170, 255]} />
        </group>
      ))}
      <GlowPlane pos={[1.5, 0.03, -9.1]} size={[2.2, 2.6]} color="#bcd3ff" opacity={0.22} />
      {/* v20 P1-8: window light pools + stretched reflections on the corridor floor (glossy terrazzo) */}
      {[-0.4, -4.6, -8.8].map((z) => (
        <React.Fragment key={`cgp${z}`}>
          <GlowPlane pos={[-1.25, 0.016, z + 0.35]} size={[2.6, 3.2]} color="#cfe0ff" opacity={0.13} />
          <GlowPlane pos={[0.5, 0.018, z + 0.35]} size={[1.1, 3.2]} color="#bcd3ff" opacity={0.07} />
        </React.Fragment>
      ))}
      {/* radiators + exit sign + ceiling panels */}
      {[1.0, -3.4, -7.8].map((z) => <Bx key={z} p={[-2.55, 0.4, z]} s={[0.12, 0.62, 1.4]} c="#e8e6e0" />)}
      <Bx p={[0, 2.95, -8]} s={[0.7, 0.22, 0.05]} c="#2fa062" unlit mul={0.85} /><Gl p={[0, 2.95, -7.9]} s={1.1} c={[90, 220, 150]} />
      {zs.map((z) => <Pl key={z} p={[0, 3.28, z]} s={[1.4, 0.32]} rot={CEIL} c="#f4f6ff" unlit mul={1.1} />)}
      {/* backpacks parked against the wall */}
      <Bx p={[-2.2, 0.2, -2.8]} s={[0.3, 0.4, 0.14]} c="#3a4560" rot={[0, 0.5, 0]} /><Bx p={[-2.3, 0.18, -3.1]} s={[0.28, 0.36, 0.14]} c="#6b657a" rot={[0, 1.1, 0.1]} />
      <Dust box={[-2.4, 2.4, 0.2, 3.0, -12, 3]} count={60} size={0.018} vel={[0.004, 0.003, 0.002]} seed={32} color="#fff6e6" opacity={0.5} />
    </group>
  );
};

/* ===================================================================================================== CAMERA DI NICO */
const CameraNicoBase: React.FC = () => {
  const {t} = useStage();
  const floor = parquet('cam-floor', [150, 108, 70], 2, 2);
  const wall = wallTex('cam-wall', '#6c6f93', '#8b87a8', 0.0);
  const curtain = canvasTex('cam-curtain', 128, 256, (ctx, w, h) => { for (let x = 0; x < w; x++) { const l = 0.7 + 0.3 * Math.sin(x * 0.28); ctx.fillStyle = `rgb(${Math.round(58 * l)},${Math.round(60 * l)},${Math.round(98 * l)})`; ctx.fillRect(x, 0, 1, h); } }, {srgb: true});
  const night = canvasTex('cam-night', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16193f'); g.addColorStop(1, '#2d2f66'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 4 ? '#f0c36a' : '#9fb4ff'; ctx.globalAlpha = 0.8; ctx.fillRect((i * 53) % w, h * 0.55 + ((i * 29) % (h * 0.4)), 3, 4); }
    ctx.globalAlpha = 1;
  }, {srgb: true});
  // v22 CRIT-P6: circle/triangle/ring abstractions read as art-class placeholders. Three DESIGNED posters now:
  // a gig flyer, an Azzurri calcio print, a cinema manifesto — the walls of an actual 17-year-old.
  const poster = canvasTex('cam-poster', 128, 180, (ctx, w, h) => {
    ctx.fillStyle = '#141834'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8506a'; ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#f2efe6'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('VENERDÌ', w / 2, 19);
    ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('I RAGAZZI', w / 2, 52); ctx.fillText('DELLA NOTTE', w / 2, 72);
    ctx.fillStyle = '#8a6fd0'; ctx.beginPath(); ctx.ellipse(w / 2, 118, 26, 30, 0, 0, Math.PI * 2); ctx.fill(); // guitar body
    ctx.fillStyle = '#3a2f55'; ctx.fillRect(w / 2 - 3, 78, 6, 34); ctx.fillRect(w / 2 - 12, 112, 24, 5);
    ctx.fillStyle = '#f2efe6'; ctx.font = '11px sans-serif'; ctx.fillText('SALA COMUNALE · 21:30', w / 2, 168);
  }, {srgb: true});
  const poster2 = canvasTex('cam-poster2', 96, 96, (ctx, w, h) => {
    ctx.fillStyle = '#1d47a0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2efe6'; ctx.beginPath(); ctx.moveTo(48, 12); ctx.lineTo(78, 26); ctx.lineTo(78, 58); ctx.quadraticCurveTo(78, 76, 48, 86); ctx.quadraticCurveTo(18, 76, 18, 58); ctx.lineTo(18, 26); ctx.closePath(); ctx.fill(); // scudetto shield
    ctx.fillStyle = '#1d47a0'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ITALIA', 48, 52);
    ctx.fillStyle = '#c8323c'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * (Math.PI * 2 / 5); const r1 = 7, r2 = 3; ctx.lineTo(48 + Math.cos(a) * r1, 22 + Math.sin(a) * r1); const b = a + Math.PI / 5; ctx.lineTo(48 + Math.cos(b) * r2, 22 + Math.sin(b) * r2); } ctx.closePath(); ctx.fill(); // star
  }, {srgb: true});
  const poster3 = canvasTex('cam-poster3', 112, 160, (ctx, w, h) => {
    ctx.fillStyle = '#241c33'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(56, 52, 22, 0, Math.PI * 2); ctx.fill(); // projector glow
    ctx.fillStyle = '#241c33'; ctx.beginPath(); ctx.arc(65, 45, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e2d8'; for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 16, 88, 9, 13); // film strip
    ctx.fillStyle = '#e8506a'; ctx.font = 'bold 14px serif'; ctx.textAlign = 'center'; ctx.fillText('NUOVO', w / 2, 122); ctx.fillText('CINEMA', w / 2, 138);
  }, {srgb: true});
  const flick = 1 + Math.sin(t * 7) * 0.02;
  return (
    <group>
      <hemisphereLight args={['#7a7fb8', '#201c34', 0.55]} />
      {/* warm desk practical (secondary), warm hall spill from the ajar door, cool streetlight/moon through the curtains */}
      <pointLight position={[-1.45, 1.25, -1.3]} color="#ffb676" intensity={flick * 7} distance={5.5} decay={2} />
      <pointLight position={[1.9, 1.5, 1.0]} color="#ffc48a" intensity={2.4} distance={4.5} decay={2} />
      <pointLight position={[-2.0, 1.9, -2.4]} color="#8fa8ff" intensity={6} distance={6} decay={2} />
      <Pl p={[0, 0, 0]} s={[4.4, 8.6]} rot={FLOOR} map={floor} />
      <Pl p={[0, 2.7, 0]} s={[4.4, 8.6]} rot={CEIL} c="#bdb8cc" />
      <Pl p={[0, 1.35, -4.2]} s={[4.4, 2.7]} map={wall} />
      <Pl p={[-2.2, 1.35, 0]} s={[8.6, 2.7]} rot={[0, Math.PI / 2, 0]} map={wall} />
      <Pl p={[2.2, 1.35, 0]} s={[8.6, 2.7]} rot={[0, -Math.PI / 2, 0]} map={wall} />
      <Pl p={[0, 1.35, 4.3]} s={[4.4, 2.7]} map={wall} />
      {/* window + curtains + night sky (left wall) */}
      <group position={[-2.16, 1.55, -2.0]}>
        <Pl p={[0, 0, 0]} s={[1.5, 1.4]} rot={[0, Math.PI / 2, 0]} map={night} unlit mul={0.9} />
        <Bx p={[0.03, 0, 0]} s={[0.05, 1.45, 0.05]} c="#d9d6e6" /><Bx p={[0.03, 0, 0]} s={[0.05, 0.05, 1.55]} c="#d9d6e6" />
        <Pl p={[0.14, -0.05, -0.62]} s={[0.55, 1.9]} rot={[0, Math.PI / 2, 0]} map={curtain} /><Pl p={[0.14, -0.05, 0.62]} s={[0.55, 1.9]} rot={[0, Math.PI / 2, 0]} map={curtain} />
        <Gl p={[0.2, 0.3, 0]} s={2.2} c={[110, 140, 255]} />
      </group>
      {/* desk with lamp, laptop, chair + backpack */}
      <group position={[-1.5, 0, -1.3]}>
        <Bx p={[0, 0.74, 0]} s={[0.6, 0.04, 1.3]} c="#89829b" />
        {[-0.6, 0.6].map((z) => <Bx key={z} p={[0, 0.37, z]} s={[0.5, 0.72, 0.04]} c="#6b667a" />)}
        <Bx p={[0.05, 0.78, 0.2]} s={[0.28, 0.012, 0.2]} c="#3a3f55" /><Bx p={[-0.05, 0.9, 0.1]} s={[0.012, 0.22, 0.3]} c="#2a2e44" rot={[0, 0, -0.2]} />
        <Cy p={[-0.1, 0.79, -0.4]} r={[0.07, 0.08]} h={0.03} c="#2b2b35" seg={10} /><Cy p={[-0.1, 0.98, -0.4]} r={[0.012, 0.012]} h={0.4} c="#2b2b35" seg={6} rot={[0, 0, 0.3]} />
        <Bulb p={[-0.2, 1.12, -0.38]} s={0.04} glow={0.9} />
      </group>
      <Chair p={[-0.85, 0, -1.2]} c="#4a4f6a" /><Bx p={[-0.88, 0.62, -1.38]} s={[0.34, 0.42, 0.14]} c="#6b657a" />
      {/* bed: frame, mattress, duvet, pillows against the back wall */}
      <group position={[0.7, 0, -3.1]}>
        <Bx p={[0, 0.2, 0]} s={[1.5, 0.3, 2.1]} c="#615d6a" />
        <Bx p={[0, 0.42, 0.02]} s={[1.44, 0.16, 2.04]} c="#e4e0f0" />
        <Bx p={[0, 0.52, 0.3]} s={[1.46, 0.1, 1.4]} c="#6b70b4" />
        <Bx p={[-0.3, 0.55, -0.82]} s={[0.55, 0.14, 0.34]} c="#f0ece4" /><Bx p={[0.3, 0.55, -0.82]} s={[0.55, 0.14, 0.34]} c="#d9d4e6" />
        <Bx p={[0, 0.75, -1.07]} s={[1.52, 0.9, 0.06]} c="#615d6a" />
      </group>
      {/* v17: the wall behind the bed filled every bedroom close-up and was a bare purple rectangle. Posters, a shelf with props and warm fairy lights give the close-ups a lived-in, readable background. */}
      <Pl p={[-0.35, 1.6, -4.17]} s={[0.62, 0.86]} map={poster} /><Pl p={[0.55, 1.75, -4.17]} s={[0.5, 0.5]} map={poster2} /><Pl p={[1.45, 1.55, -4.17]} s={[0.56, 0.78]} map={poster3} />
      <Bx p={[-1.35, 1.55, -4.08]} s={[0.9, 0.04, 0.2]} c="#6b667a" />
      {[[-1.65, '#c4443f', 0.2], [-1.5, '#e8b04a', 0.26], [-1.38, '#4a8fd9', 0.18], [-1.18, '#59b36a', 0.24]].map(([x, c, h], i) => <Bx key={i} p={[x as number, 1.57 + (h as number) / 2, -4.08]} s={[0.1, h as number, 0.14]} c={c as string} />)}
      {[...Array(11)].map((_, i) => <Bulb key={i} p={[-1.95 + i * 0.39, 2.42 - Math.sin((i / 10) * Math.PI) * 0.22, -4.14]} s={0.026} glow={0.5} />)}
      <Bx p={[1.8, 0.28, -3.2]} s={[0.4, 0.56, 0.4]} c="#78728a" /><Bulb p={[1.8, 0.7, -3.2]} s={0.035} glow={0.5} />
      {/* right wall: bookshelf, poster, wardrobe, ajar door with warm hall spill */}
      <Bx p={[2.0, 1.1, -2.0]} s={[0.3, 2.0, 1.1]} c="#78728a" />
      {[0.35, 0.8, 1.25, 1.7].map((y, i) => <Bx key={y} p={[1.84, y, -2.0]} s={[0.12, 0.3, 0.95 - (i % 2) * 0.2]} c={['#c4443f', '#4a8fd9', '#e8b04a', '#59b36a'][i]} />)}
      <Pl p={[2.17, 1.75, -0.6]} s={[0.7, 1.0]} rot={[0, -Math.PI / 2, 0]} map={poster} />
      <group position={[2.12, 0, 1.6]}>
        <Bx p={[0, 1.05, 0]} s={[0.1, 2.1, 0.95]} c="#403c4b" />
        <Pl p={[-0.04, 1.3, 0]} s={[0.8, 2.4]} rot={[0, -Math.PI / 2, 0]} c="#ffcf96" unlit mul={0.32} /> {/* v18: door spill 0.9 -> 0.5 and glow 1.9 -> 0.9: the milky white-out over the right third of every bedroom wide */}
        <Gl p={[-0.3, 1.2, 0]} s={0.45} c={[255, 190, 120]} />
      </group>
      <Bx p={[1.55, 0.9, 2.9]} s={[0.1, 1.8, 0.9]} c="#5a4a68" />
      <Bx p={[0.1, 0.03, -1.5]} s={[0.45, 0.05, 0.35]} c="#5a6a8a" rot={[0, 0.7, 0]} />
      <Dust box={[-2, 2, 0.4, 2.4, -4, 4]} count={36} size={0.014} vel={[0.002, 0.002, 0.001]} seed={33} color="#cfd8ff" opacity={0.35} />
    </group>
  );
};

/* ===================================================================================================== BAGNO */
const tileTex = (key: string, a: string, b: string, n = 8) =>
  canvasTex(key, 256, 256, (ctx, w, h) => {
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { ctx.fillStyle = (x + y) % 7 === 0 ? b : a; ctx.fillRect(x * s, y * s, s, s); }
    ctx.strokeStyle = 'rgba(40,50,80,0.45)'; ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, {srgb: true});

/**
 * Bathroom. z = -3.1 is the mirror wall with a real APERTURE; behind it a mirrored copy of the room (z < -3.1) is built as geometry so a
 * *reflection sprite* (posed identically, mirrored depth) can stand in it. The glass is a faint transparent pane with streak highlights.
 */
const BagnoNicoBase: React.FC = () => {
  const wall = tileTex('bag-wall', '#8fc0d6', '#74aac4');
  const wallA = rep(tileTex('bag-wall-a', '#8fc0d6', '#74aac4'), 3, 1);
  const wallB = rep(tileTex('bag-wall-b', '#8fc0d6', '#74aac4'), 3, 1);
  const wallC = rep(tileTex('bag-wall-c', '#8fc0d6', '#74aac4'), 3, 1);
  const wallD = rep(tileTex('bag-wall-d', '#8fc0d6', '#74aac4'), 3, 1);
  const floor = rep(tileTex('bag-floor', '#7a8fb4', '#6a7fa6', 4), 3, 4);
  const floor2 = rep(tileTex('bag-floor2', '#7a8fb4', '#6a7fa6', 4), 3, 4);
  const glass = canvasTex('bag-glass', 256, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(210,225,255,0.20)'); g.addColorStop(0.5, 'rgba(210,225,255,0.04)'); g.addColorStop(1, 'rgba(210,225,255,0.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(70, 0); ctx.lineTo(10, h); ctx.lineTo(-20, h); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(90, 0); ctx.lineTo(104, 0); ctx.lineTo(44, h); ctx.lineTo(30, h); ctx.fill();
  });
  const room = (zc: number, key: string, fl: THREE.Texture, wl: THREE.Texture, wr: THREE.Texture) => (
    <group key={key}>
      <Pl p={[0, 0, zc]} s={[3.4, 7.0]} rot={FLOOR} map={fl} />
      <Pl p={[0, 2.6, zc]} s={[3.4, 7.0]} rot={CEIL} c="#8a91a4" /> {/* v17: was #d9dde6 -> white-out hot-spot across the top of every mirror shot */}
      <Pl p={[-1.7, 1.3, zc]} s={[7.0, 2.6]} rot={[0, Math.PI / 2, 0]} map={wl} />
      <Pl p={[1.7, 1.3, zc]} s={[7.0, 2.6]} rot={[0, -Math.PI / 2, 0]} map={wr} />
    </group>
  );
  return (
    <group>
      <hemisphereLight args={['#cfdcf0', '#40485e', 0.8]} />
      {/* key: overhead practical (cool-neutral); fill: tile bounce; door spill warm; mirrored light in the reflected room */}
      <pointLight position={[0, 1.95, -0.6]} color="#e8f0ff" intensity={11} distance={8} decay={2} />
      <pointLight position={[0, 1.95, -5.4]} color="#e8f0ff" intensity={9} distance={8} decay={2} />
      <pointLight position={[1.2, 1.3, 2.9]} color="#ffc58f" intensity={3.5} distance={5} decay={2} />
      {room(0.4, 'real', floor, wallA, wallB)}
      {room(-6.6, 'virt', floor2, wallC, wallD)}
      {/* mirror wall: wall pieces around a 1.3 x 1.25 aperture at y 0.95-2.2 — v20: the old aperture bottom (y 1.2) crossed the chibi reflection's
          chin (sprite head spans 1.07-1.78 m) = the "floating severed head" the audit called out; the taller mirror shows head + chest */}
      <Pl p={[0, 0.475, -3.1]} s={[3.4, 0.95]} map={wall} />
      <Pl p={[0, 2.4, -3.1]} s={[3.4, 0.4]} map={wall} />
      <Pl p={[-1.15, 1.575, -3.1]} s={[1.1, 1.25]} map={wall} /><Pl p={[1.15, 1.575, -3.1]} s={[1.1, 1.25]} map={wall} />
      <Bx p={[0, 2.22, -3.07]} s={[1.38, 0.05, 0.05]} c="#cfd3dc" /><Bx p={[0, 0.93, -3.07]} s={[1.38, 0.05, 0.05]} c="#cfd3dc" />
      <Bx p={[-0.67, 1.575, -3.07]} s={[0.05, 1.3, 0.05]} c="#cfd3dc" /><Bx p={[0.67, 1.575, -3.07]} s={[0.05, 1.3, 0.05]} c="#cfd3dc" />
      <mesh position={[0, 1.575, -3.06]}><planeGeometry args={[1.3, 1.25]} /><meshBasicMaterial map={glass} transparent depthWrite={false} toneMapped={false} /></mesh>
      {/* sink (pedestal), tap, toothbrush glass, cabinet, towel rail */}
      <group position={[0, 0, -2.85]}>
        <Cy p={[0, 0.4, 0]} r={[0.12, 0.16]} h={0.8} c="#eef0f4" seg={14} /><Bx p={[0, 0.86, 0.02]} s={[0.62, 0.1, 0.42]} c="#f2f4f8" />
        <Cy p={[0, 1.0, -0.12]} r={[0.018, 0.018]} h={0.16} c="#c9ced8" seg={8} /><Cy p={[0, 1.07, -0.05]} r={[0.014, 0.014]} h={0.14} c="#c9ced8" seg={8} rot={[Math.PI / 2, 0, 0]} />
        <Cy p={[-0.32, 0.97, 0.0]} r={[0.035, 0.03]} h={0.1} c="#bcd2e6" seg={10} /><Bx p={[-0.32, 1.05, 0.0]} s={[0.012, 0.12, 0.012]} c="#3f78c4" />
      </group>
      <Bx p={[-1.45, 1.4, -1.2]} s={[0.25, 0.8, 0.5]} c="#e5e8ee" /><Bx p={[1.62, 1.35, -1.6]} s={[0.05, 0.05, 0.7]} c="#cfd3dc" />
      <Bx p={[1.6, 1.15, -1.6]} s={[0.04, 0.55, 0.55]} c="#e9e6df" />
      {/* door + warm spill on the +z side */}
      <group position={[0, 0, 3.55]}><Bx p={[0.35, 1.05, 0]} s={[0.9, 2.1, 0.05]} c="#cfc6b4" /><Pl p={[-0.5, 1.05, -0.04]} s={[0.35, 2.1]} c="#ffcf96" unlit mul={0.9} /></group>
      <Bulb p={[0, 2.5, -0.6]} s={0.07} glow={0.45} />
      <Steam pos={[0.0, 0.95, -2.8]} count={3} height={0.3} size={0.12} seed={9} opacity={0.12} />
    </group>
  );
};

/* ===================================================================================================== CASA DI MATTEO */
const CasaMatteoBase: React.FC = () => {
  const {t} = useStage();
  const floor = parquet('casa-floor', [138, 98, 64], 3, 4);
  const wall = paintTex('casa-wall', '#8c7f98', 0.1);
  const night = canvasTex('casa-night', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#171a40'); g.addColorStop(1, '#3a3470'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = i % 3 ? '#f0c36a' : '#a9b8ff'; ctx.globalAlpha = 0.85; ctx.fillRect((i * 47) % w, h * 0.5 + ((i * 31) % (h * 0.48)), 3, 4); }
    ctx.globalAlpha = 1;
  }, {srgb: true});
  const frame = (k: string, c1: string, c2: string) => canvasTex(k, 96, 120, (ctx, w, h) => { ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h); ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(48, 52, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(0, h - 28, w, 28); }, {srgb: true});
  const sweepX = Math.sin(t * 0.5) * 3.2;
  const lamp = 1 + Math.sin(t * 3.1) * 0.015;
  const strings: number[] = [...Array(14)].map((_, i) => -4.6 + i * 0.7);
  return (
    <group>
      {/* L4: warm amber practicals as keys, violet-blue room ambient as fill, small cyan bounce from the speaker */}
      <hemisphereLight args={['#7a6fc0', '#241a3a', 0.62]} />
      <pointLight position={[-2.6, 2.3, -3.2]} color="#ffb067" intensity={lamp * 24} distance={9} decay={2} />
      <pointLight position={[1.6, 2.3, -1.4]} color="#ffb572" intensity={lamp * 18} distance={9} decay={2} />
      <pointLight position={[3.2, 2.4, -5.0]} color="#ffc27d" intensity={10} distance={7} decay={2} />
      <pointLight position={[-4.6, 1.6, -1.2]} color="#86a4ff" intensity={8} distance={8} decay={2} />
      <pointLight position={[sweepX, 2.6, -2.0]} color="#9a6cff" intensity={6} distance={7} decay={2} />
      <pointLight position={[3.9, 0.9, -5.4]} color="#5fe0ff" intensity={3.5} distance={4} decay={2} />
      <Pl p={[0, 0, -0.4]} s={[10.8, 12.0]} rot={FLOOR} map={floor} />
      {/* v17: ceiling was #cbc2d6 with 4 point lights 0.6 m below it => blown-out pink/white hot-spot streaks (+bloom) across the top of every party wide. Darker ceiling: lamps still glow, plaster no longer burns. */}
      <Pl p={[0, 2.9, -0.4]} s={[10.8, 12.0]} rot={CEIL} c="#7b6e88" />
      <Pl p={[0, 1.45, -6.4]} s={[10.8, 2.9]} map={wall} />
      <Pl p={[-5.4, 1.45, -0.4]} s={[12, 2.9]} rot={[0, Math.PI / 2, 0]} map={wall} />
      <Pl p={[5.4, 1.45, -0.4]} s={[12, 2.9]} rot={[0, -Math.PI / 2, 0]} map={wall} />
      <Pl p={[0, 1.45, 5.6]} s={[10.8, 2.9]} map={wall} />
      {/* balcony door + curtains + night skyline (left wall) */}
      <group position={[-5.36, 1.2, -1.4]}>
        <Pl p={[0, 0, 0]} s={[2.4, 2.4]} rot={[0, Math.PI / 2, 0]} map={night} unlit mul={0.85} />
        <Bx p={[0.03, 0, 0]} s={[0.05, 2.45, 0.05]} c="#d9d6e6" /><Bx p={[0.03, 1.2, 0]} s={[0.05, 0.05, 2.5]} c="#d9d6e6" /><Bx p={[0.03, 0, -1.2]} s={[0.05, 2.45, 0.05]} c="#d9d6e6" /><Bx p={[0.03, 0, 1.2]} s={[0.05, 2.45, 0.05]} c="#d9d6e6" />
        <Bx p={[0.15, 0.1, -1.45]} s={[0.1, 2.6, 0.5]} c="#5a4e7a" /><Bx p={[0.15, 0.1, 1.45]} s={[0.1, 2.6, 0.5]} c="#5a4e7a" />
        <Gl p={[0.3, 0.4, 0]} s={3.2} c={[120, 150, 255]} />
      </group>
      {/* sofa (L), coffee table with cups, rug, floor lamp, pendant */}
      <group position={[-2.8, 0, -4.9]}>
        <Bx p={[0, 0.25, 0]} s={[3.0, 0.5, 0.95]} c="#4b5a78" /><Bx p={[0, 0.72, -0.4]} s={[3.0, 0.5, 0.2]} c="#43516e" />
        <Bx p={[-1.6, 0.4, 0.2]} s={[0.22, 0.7, 1.4]} c="#43516e" /><Bx p={[1.6, 0.4, 0.2]} s={[0.22, 0.7, 1.4]} c="#43516e" />
        {[-0.9, 0, 0.9].map((x, i) => <Bx key={x} p={[x, 0.58, 0.02]} s={[0.9, 0.12, 0.8]} c={['#4b5a78', '#51608a', '#4b5a78'][i]} />)}
        <Bx p={[-1.0, 0.62, -0.1]} s={[0.4, 0.4, 0.14]} c="#b1a6d4" rot={[0, 0.3, 0.2]} />
      </group>
      <Bx p={[-2.7, 0.01, -2.9]} s={[3.2, 0.02, 2.0]} c="#6a4a7a" />
      <group position={[-2.7, 0, -3.0]}>
        <Bx p={[0, 0.38, 0]} s={[1.3, 0.05, 0.7]} c="#2c2a36" />
        {[-0.55, 0.55].flatMap((x) => [-0.28, 0.28].map((z) => <Cy key={`${x}${z}`} p={[x, 0.18, z]} r={[0.02, 0.02]} h={0.36} c="#1f1d28" seg={6} />))}
        {[[-0.3, 0.1], [0.25, -0.1], [0.5, 0.15]].map(([x, z], i) => <Cy key={i} p={[x, 0.46, z]} r={[0.045, 0.035]} h={0.1} c={i === 1 ? '#c4443f' : '#e8e6f0'} seg={10} />)}
        <Bx p={[0.0, 0.42, -0.1]} s={[0.22, 0.02, 0.22]} c="#f2d98a" />
      </group>
      <group position={[-4.7, 0, -4.7]}><Cy p={[0, 0.8, 0]} r={[0.02, 0.03]} h={1.6} c="#1a1620" seg={6} /><Cy p={[0, 0.02, 0]} r={[0.18, 0.18]} h={0.04} c="#1a1620" seg={12} /><Cy p={[0, 1.75, 0]} r={[0.12, 0.22]} h={0.3} c="#f1d6a0" seg={12} /><Bulb p={[0, 1.7, 0]} s={0.04} glow={1.2} /></group>
      {/* v23 C2: the pendant at [-2.6,-3.1] hung across the phone-video window top (f0830) and over the hero's head (f0249) —
          moved to the room corner where it stays a practical, never a foreground occluder */}
      <group position={[-3.9, 0, -4.3]}><Cy p={[0, 2.45, 0]} r={[0.008, 0.008]} h={0.9} c="#1a1620" seg={4} /><Cy p={[0, 1.95, 0]} r={[0.07, 0.3]} h={0.25} c="#2a2230" seg={14} /><Bulb p={[0, 1.88, 0]} s={0.06} glow={1.1} /></group>
      {/* back wall left: TV unit + framed photos */}
      <Bx p={[-4.2, 0.3, -6.1]} s={[2.4, 0.6, 0.5]} c="#3a2f3e" /><Bx p={[-4.2, 1.2, -6.35]} s={[1.4, 0.8, 0.06]} c="#0e0f18" />
      <Pl p={[-4.2, 1.2, -6.3]} s={[1.3, 0.7]} c="#1b2036" unlit mul={0.5} />
      <Pl p={[-3.0, 1.9, -6.36]} s={[0.4, 0.5]} map={frame('fr1', '#b1a6d4', '#4a3a6a')} /><Pl p={[-2.4, 2.0, -6.36]} s={[0.35, 0.45]} map={frame('fr2', '#6a8ac4', '#d9d4e6')} />
      {/* kitchen opening (back right): counter island, stools, bottles, cups, fridge, under-cabinet glow */}
      <group position={[2.6, 0, -4.9]}>
        <Bx p={[0, 0.48, 0]} s={[3.2, 0.96, 0.8]} c="#d9d4e6" /><Bx p={[0, 0.98, 0]} s={[3.3, 0.05, 0.9]} c="#554a66" />
        {[[-1.2, 0.2], [-0.5, 0.0], [0.4, 0.15], [0.9, -0.1], [1.3, 0.2]].map(([x, z], i) => <Cy key={i} p={[x, 1.12, z]} r={[i % 2 ? 0.035 : 0.05, i % 2 ? 0.035 : 0.04]} h={i % 2 ? 0.26 : 0.12} c={['#3f7a4a', '#e8e6f0', '#c4443f', '#e8e6f0', '#4a8fd9'][i]} seg={10} />)}
        {[-1.1, 0.0, 1.1].map((x) => <group key={x}><Cy p={[x, 0.45, 0.85]} r={[0.017, 0.017]} h={0.9} c="#2a2a34" seg={6} /><Cy p={[x, 0.78, 0.85]} r={[0.17, 0.17]} h={0.06} c="#6b657a" seg={12} /></group>)}
      </group>
      <Bx p={[4.9, 1.0, -5.9]} s={[0.9, 2.0, 0.7]} c="#cfd3dc" /><Bx p={[1.2, 1.9, -6.2]} s={[3.2, 0.9, 0.4]} c="#a69cb4" />
      <Pl p={[2.6, 1.55, -5.98]} s={[3.2, 0.06]} c="#ffe6b8" unlit mul={1.3} /><Gl p={[2.6, 1.5, -5.7]} s={3.0} c={[255, 210, 140]} />
      {/* speaker + LED, string lights, coat rack with coats by the entrance (right wall) */}
      <Bx p={[3.9, 0.55, -5.9]} s={[0.5, 1.1, 0.4]} c="#17151e" /><Cy p={[3.9, 0.35, -5.68]} r={[0.14, 0.14]} h={0.04} c="#2a2833" seg={14} rot={[Math.PI / 2, 0, 0]} /><Bulb p={[3.9, 1.0, -5.66]} s={0.015} glow={0.5} />
      {strings.map((x, i) => <Bulb key={x} p={[x, 2.45 - Math.sin((i / 13) * Math.PI) * 0.18, -6.3]} s={0.03} glow={0.42} />)}
      <group position={[5.2, 0, 0.8]}>
        <Bx p={[0, 1.7, 0]} s={[0.08, 0.06, 1.2]} c="#35333a" />
        {[-0.45, -0.15, 0.15, 0.45].map((z, i) => <Bx key={z} p={[-0.08, 1.2, z]} s={[0.12, 1.0, 0.22]} c={['#2a2f55', '#6b657a', '#3a4a3a', '#5a4a68'][i]} />)}
      </group>
      <Dust box={[-4.8, 4.8, 0.4, 2.6, -5.8, 4]} count={90} size={0.017} vel={[0.004, 0.002, 0.002]} seed={34} color="#ffe2b8" opacity={0.5} />
      <GlowPlane pos={[sweepX * 0.8, 0.03, -2.4]} size={[3.2, 2.2]} color="#9a7cff" opacity={0.09} />
      <Sp p={[sweepX, 2.78, -2.0]} s={[0.05, 0.05, 0.05]} c="#b9a2ff" unlit />
    </group>
  );
};

/* v18: every set = the v17 architecture + the Italian set dressing from italianDecor.tsx */
export const LiceoAula: React.FC = () => <><LiceoAulaBase /><AulaDecor /></>;
export const LiceoCorridoio: React.FC = () => <><LiceoCorridoioBase /><CorridoioDecor /></>;
export const CameraNico: React.FC = () => <><CameraNicoBase /><CameraDecor /></>;
export const BagnoNico: React.FC = () => <><BagnoNicoBase /><BagnoDecor /></>;
export const CasaMatteo: React.FC = () => <><CasaMatteoBase /><FestaDecor /></>;
