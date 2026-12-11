/**
 * v7 Italian sets + living props.
 *   Trattoria (warm interior) · Mercato (evening street market) · Stazione (platform + lit train)
 *   Pigeon / Cat / Vespa / Bicycle: small animated or recognisable props that make a set feel inhabited.
 * Same rules as envs/index.tsx: metres, floor y=0, camera at +z looking toward -z, painted canvas textures, low-poly volumes.
 * (Local mini-primitives instead of importing from ./index: index imports this file and a cycle would break the registry.)
 */
import React from 'react';
import * as THREE from 'three';
import {Dust, Steam, GlowPlane} from '../fx';
import {canvasTex, checkerTex, chalkTex, cobbleTex, facadeTex, radialTex, vGradTex, windowTex} from '../textures';
import {useStage} from '../stageCtx';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];

export const Bx: React.FC<{p: V; s: V; c: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c, rot, map, unlit, mul = 1}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={map} toneMapped={false} /> : <meshLambertMaterial color={c} map={map} />}
  </mesh>
);
/** v16: a texture tagged `userData.tileM` (metres per repeat) is cloned + tiled to the plane size instead of being stretched over it. */
const useTiled = (map: THREE.Texture | undefined, w: number, h: number) =>
  React.useMemo(() => {
    const m = map?.userData?.tileM as number | undefined;
    const asp = !!map?.userData?.tileAspect;
    if (!map || (!m && !asp)) return map;
    const c = map.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    if (m) c.repeat.set(Math.max(1, w / m), Math.max(1, h / m));
    else c.repeat.set(Math.max(1, w / h), 1); // tileAspect: repeat along the width only (vertical bands like a dado must not tile), square texels
    c.needsUpdate = true;
    return c;
  }, [map, w, h]);
export const Pl: React.FC<{p: V; s: [number, number]; c?: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c = '#ffffff', rot, map, unlit, mul = 1}) => {
  const tm = useTiled(map, s[0], s[1]);
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={tm} toneMapped={false} side={THREE.DoubleSide} /> : <meshLambertMaterial color={c} map={tm} side={THREE.DoubleSide} />}
    </mesh>
  );
};
export const Cy: React.FC<{p: V; r: [number, number]; h: number; c: string; rot?: V; seg?: number}> = ({p, r, h, c, rot, seg = 16}) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r[0], r[1], h, seg]} /><meshLambertMaterial color={c} /></mesh>
);
export const Sp: React.FC<{p: V; s: V; c: string; unlit?: boolean}> = ({p, s, c, unlit}) => (
  <mesh position={p} scale={s}><sphereGeometry args={[1, 14, 12]} />{unlit ? <meshBasicMaterial color={c} toneMapped={false} /> : <meshLambertMaterial color={c} />}</mesh>
);
export const Gl: React.FC<{p: V; s: number; c?: [number, number, number]}> = ({p, s, c = [255, 205, 130]}) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial map={radialTex(`it-glow-${c.join('-')}`, [[0, `rgba(${c.join(',')},1)`], [0.28, `rgba(${c.join(',')},0.5)`], [1, `rgba(${c.join(',')},0)`]])} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);
export const Bulb: React.FC<{p: V; s?: number; glow?: number}> = ({p, s = 0.1, glow = 1.4}) => (
  <group position={p}>
    <mesh><sphereGeometry args={[s, 10, 8]} /><meshBasicMaterial color={new THREE.Color('#ffd89a').multiplyScalar(2.3)} toneMapped={false} /></mesh>
    <Gl p={[0, 0, 0]} s={glow} />
  </group>
);

/* ===================== living props ===================== */

/** a pigeon that pecks (head bob) and shuffles; deterministic per seed */
export const Pigeon: React.FC<{p: V; seed?: number; rotY?: number; c?: string}> = ({p, seed = 1, rotY = 0, c = '#6f6b8c'}) => {
  const {t} = useStage();
  const ph = seed * 1.9;
  const peck = Math.max(0, Math.sin(t * 5.2 + ph)) ** 6; // quick dips, long pauses
  const hop = Math.max(0, Math.sin(t * 0.9 + ph * 2)) ** 24 * 0.05;
  return (
    <group position={[p[0], p[1] + hop, p[2]]} rotation={[0, rotY + Math.sin(t * 0.4 + ph) * 0.4, 0]}>
      {/* v22 CRIT-P9: round body + round head read as a POTATO at wide scale — slimmer body, raised neck, darker plumage for contrast */}
      <Sp p={[-0.01, 0.135, 0]} s={[0.19, 0.085, 0.085]} c={c} />
      <Bx p={[0.13, 0.21, 0]} s={[0.045, 0.12, 0.045]} c={c} rot={[0, 0, -0.3]} />
      <group position={[0.16, 0.28, 0]} rotation={[0, 0, -peck * 0.9]}>
        <Sp p={[0.03, 0.03, 0]} s={[0.05, 0.05, 0.05]} c="#4d4968" />
        <Bx p={[0.1, 0.02, 0]} s={[0.05, 0.015, 0.02]} c="#e0a060" />
      </group>
      <Bx p={[-0.21, 0.15, 0]} s={[0.16, 0.018, 0.06]} c="#565272" rot={[0, 0, 0.32]} />
      <Bx p={[0.02, 0.03, 0.03]} s={[0.012, 0.06, 0.012]} c="#c47a6a" />
      <Bx p={[0.02, 0.03, -0.03]} s={[0.012, 0.06, 0.012]} c="#c47a6a" />
    </group>
  );
};

/** a cat on a ledge: slow tail sway, ear flick */
export const Cat: React.FC<{p: V; rotY?: number; c?: string}> = ({p, rotY = 0, c = '#3a3550'}) => {
  const {t} = useStage();
  const tail = Math.sin(t * 1.6) * 0.5;
  const ear = Math.max(0, Math.sin(t * 0.7)) ** 30 * 0.4;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Sp p={[0, 0.14, 0]} s={[0.2, 0.14, 0.12]} c={c} />
      <Sp p={[0.17, 0.27, 0]} s={[0.085, 0.08, 0.08]} c={c} />
      <mesh position={[0.2, 0.36, 0.04]} rotation={[0, 0, -ear]}><coneGeometry args={[0.03, 0.07, 4]} /><meshLambertMaterial color={c} /></mesh>
      <mesh position={[0.2, 0.36, -0.04]}><coneGeometry args={[0.03, 0.07, 4]} /><meshLambertMaterial color={c} /></mesh>
      <group position={[-0.2, 0.12, 0]} rotation={[0, 0, 0.9 + tail * 0.5]}>
        <Bx p={[-0.12, 0, 0]} s={[0.26, 0.04, 0.04]} c={c} />
      </group>
      <Sp p={[0.235, 0.275, 0.05]} s={[0.012, 0.016, 0.012]} c="#ffe08a" unlit />
      <Sp p={[0.235, 0.275, -0.05]} s={[0.012, 0.016, 0.012]} c="#ffe08a" unlit />
    </group>
  );
};

/** a recognisable Vespa (v6's was a blue box on wheels that read as a cart) */
export const Vespa: React.FC<{p: V; rotY?: number; c?: string}> = ({p, rotY = 0, c = '#86c6b4'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Sp p={[0.32, 0.56, 0]} s={[0.46, 0.34, 0.27]} c={c} />
    <Bx p={[-0.12, 0.3, 0]} s={[0.62, 0.07, 0.34]} c={c} />
    <Bx p={[-0.46, 0.78, 0]} s={[0.1, 0.9, 0.36]} c={c} rot={[0, 0, 0.22]} />
    <Bx p={[0.3, 0.9, 0]} s={[0.62, 0.12, 0.3]} c="#5a3a34" />
    <Bx p={[-0.66, 0.46, 0]} s={[0.05, 0.56, 0.05]} c="#8d889e" rot={[0, 0, -0.28]} />
    <Sp p={[-0.72, 0.42, 0]} s={[0.3, 0.1, 0.14]} c={c} />
    <Bx p={[-0.56, 1.22, 0]} s={[0.05, 0.05, 0.6]} c="#2a2636" />
    <Bx p={[-0.56, 1.1, 0]} s={[0.04, 0.2, 0.04]} c="#8d889e" />
    <Sp p={[-0.6, 1.04, 0]} s={[0.1, 0.1, 0.1]} c="#fff2cc" unlit />
    <Gl p={[-0.64, 1.04, 0]} s={0.9} />
    <Sp p={[0.62, 0.74, 0]} s={[0.16, 0.1, 0.1]} c="#c4443f" unlit />
    {[-0.66, 0.6].map((x) => (
      <group key={x} position={[x, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh><cylinderGeometry args={[0.22, 0.22, 0.13, 18]} /><meshLambertMaterial color="#1f1d2c" /></mesh>
        <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.1, 0.1, 0.02, 12]} /><meshLambertMaterial color="#b8b4cc" /></mesh>
      </group>
    ))}
  </group>
);

/** bicycle with a front basket */
export const Bicycle: React.FC<{p: V; rotY?: number; c?: string}> = ({p, rotY = 0, c = '#c4443f'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.34, 0]}><torusGeometry args={[0.33, 0.026, 8, 24]} /><meshLambertMaterial color="#26242e" /></mesh>)}
    <Bx p={[0, 0.5, 0]} s={[0.9, 0.035, 0.035]} c={c} rot={[0, 0, 0.18]} />
    <Bx p={[-0.12, 0.42, 0]} s={[0.035, 0.5, 0.035]} c={c} rot={[0, 0, 0.1]} />
    <Bx p={[0.5, 0.58, 0]} s={[0.035, 0.5, 0.035]} c={c} rot={[0, 0, -0.2]} />
    <Bx p={[0.58, 0.84, 0]} s={[0.04, 0.04, 0.42]} c="#26242e" />
    <Bx p={[-0.22, 0.8, 0]} s={[0.22, 0.05, 0.12]} c="#4a3a34" />
    <Bx p={[0.7, 0.66, 0]} s={[0.24, 0.17, 0.3]} c="#9a7a4a" />
    <Sp p={[0.7, 0.78, 0.04]} s={[0.07, 0.05, 0.07]} c="#d9534a" />
  </group>
);

/* ===================== TRATTORIA ===================== */
export const Trattoria: React.FC = () => {
  const {t} = useStage();
  const tile = checkerTex('tratt-floor', '#8a5a4e', '#74483f', 10); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(12, 12);
  const cloth = checkerTex('tratt-cloth', '#d9534a', '#f1eef8', 6);
  const menu = chalkTex('tratt', ['MENÙ', 'SPAGHETTI  9', 'TIRAMISÙ  5', 'VINO DELLA CASA']);
  const win = windowTex('tratt', 3, 2, '#3a3f86', '#c48a88');
  const wine = ['#6b2f3a', '#3a6a4a', '#6b2f3a', '#8a6a3a', '#3a6a4a', '#6b2f3a', '#8a6a3a', '#6b2f3a'];
  const tables: Array<[number, number]> = [[-3.5, -3.2], [3.4, -3.8], [-2.4, -6.4], [2.6, -7.2], [0.2, -9.3]];
  return (
    <group>
      <hemisphereLight args={['#d4b8c8', '#4a3040', 1.8]} />
      <directionalLight position={[2, 5, 6]} intensity={0.45} color="#ffe0c0" />
      <pointLight position={[0, 2.8, -2]} color="#ffc890" intensity={30} distance={12} decay={2} />
      <pointLight position={[0, 2.8, -7]} color="#ffb878" intensity={24} distance={12} decay={2} />
      <Pl p={[0, 0, -4]} s={[12, 16]} rot={FLOOR} map={tile} />
      <Pl p={[0, 3.6, -4]} s={[12, 16]} c="#3a2a30" rot={[Math.PI / 2, 0, 0]} />
      <Pl p={[0, 1.8, -12]} s={[12, 3.6]} c="#a8785a" />
      <Pl p={[-6, 1.8, -4]} s={[16, 3.6]} c="#9a6a52" rot={[0, Math.PI / 2, 0]} />
      <Pl p={[6, 1.8, -4]} s={[16, 3.6]} c="#9a6a52" rot={[0, -Math.PI / 2, 0]} />
      <Bx p={[0, 0.45, -11.9]} s={[12, 0.9, 0.1]} c="#5a3a34" />
      {[-2, -5, -8, -11].map((z) => <Bx key={z} p={[0, 3.45, z]} s={[12, 0.2, 0.28]} c="#4a3030" />)}
      {/* window to the dusk */}
      <Pl p={[3.4, 2.0, -11.85]} s={[3.2, 1.7]} map={win} unlit mul={0.95} />
      <Bx p={[3.4, 1.12, -11.8]} s={[3.5, 0.12, 0.22]} c="#4a3030" />
      {/* arch door with warm glow */}
      <Bx p={[-3.2, 1.2, -11.84]} s={[1.5, 2.4, 0.08]} c="#2a1c24" />
      <Pl p={[-3.2, 1.2, -11.78]} s={[1.2, 2.1]} c="#ffb878" unlit mul={0.5} />
      <mesh position={[-3.2, 2.4, -11.8]}><circleGeometry args={[0.75, 20, 0, Math.PI]} /><meshBasicMaterial color="#2a1c24" /></mesh>
      {/* bottle shelf */}
      <Bx p={[0, 1.7, -11.7]} s={[3, 0.07, 0.3]} c="#4a3030" />
      <Bx p={[0, 2.3, -11.7]} s={[3, 0.07, 0.3]} c="#4a3030" />
      {wine.map((c, i) => <Cy key={i} p={[-1.25 + i * 0.36, 1.92, -11.68]} r={[0.07, 0.07]} h={0.4} c={c} />)}
      {wine.map((c, i) => <Cy key={'b' + i} p={[-1.25 + i * 0.36, 2.52, -11.68]} r={[0.07, 0.07]} h={0.4} c={wine[(i + 3) % 8]} />)}
      {/* chalkboard menu */}
      <Pl p={[-5.9, 2.0, -5.5]} s={[1.7, 1.28]} rot={[0, Math.PI / 2, 0]} map={menu} unlit mul={0.85} />
      {/* hanging salami + fiaschi */}
      {[-4.6, -3.9, -3.2].map((x, i) => (
        <group key={i} position={[x, 3.4, -8.4]}>
          <Bx p={[0, -0.18, 0]} s={[0.01, 0.34, 0.01]} c="#d6cfe6" />
          <Cy p={[0, -0.55, 0]} r={[0.07, 0.06]} h={0.42} c={i % 2 ? '#8a3a34' : '#7a3030'} />
        </group>
      ))}
      {[2.2, 3.0].map((x, i) => (
        <group key={i} position={[x, 3.4, -5.6]}>
          <Bx p={[0, -0.2, 0]} s={[0.01, 0.4, 0.01]} c="#d6cfe6" />
          <Sp p={[0, -0.6, 0]} s={[0.15, 0.2, 0.15]} c="#8a3a3a" />
          <Cy p={[0, -0.38, 0]} r={[0.03, 0.05]} h={0.12} c="#8a3a3a" />
        </group>
      ))}
      {/* pendant lamps */}
      {[[-2.8, -2.6], [0.2, -4.6], [2.8, -2.6], [-1.2, -8.4]].map(([x, z], i) => (
        <group key={i} position={[x, 2.9, z]}>
          <Bx p={[0, 0.35, 0]} s={[0.012, 0.7, 0.012]} c="#15151f" />
          <mesh><coneGeometry args={[0.28, 0.24, 18, 1, true]} /><meshLambertMaterial color="#8a3a34" side={THREE.DoubleSide} /></mesh>
          <Bulb p={[0, -0.06, 0]} s={0.07} glow={2.0 + Math.sin(t * 2 + i) * 0.05} />
        </group>
      ))}
      {/* tables with checkered cloth, candles (flicker), chairs */}
      {tables.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cy p={[0, 0.74, 0]} r={[0.58, 0.58]} h={0.05} c="#ffffff" seg={22} />
          <mesh position={[0, 0.77, 0]} rotation={FLOOR}><circleGeometry args={[0.58, 22]} /><meshLambertMaterial map={cloth} /></mesh>
          <Cy p={[0, 0.37, 0]} r={[0.05, 0.07]} h={0.74} c="#3a2a2a" />
          <Cy p={[0, 0.84, 0]} r={[0.03, 0.03]} h={0.1} c="#f1eef8" />
          <Bulb p={[0, 0.93, 0]} s={0.022} glow={0.55 + Math.sin(t * 9 + i * 2) * 0.06} />
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.82, 0, 0.1 * sd]} rotation={[0, sd * 1.2, 0]}>
              <Bx p={[0, 0.45, 0]} s={[0.4, 0.05, 0.4]} c="#5a3a34" />
              <Bx p={[0, 0.78, -0.18]} s={[0.4, 0.6, 0.04]} c="#5a3a34" />
              {[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([a, b], k) => <Bx key={k} p={[a, 0.22, b]} s={[0.035, 0.44, 0.035]} c="#3a2626" />)}
            </group>
          ))}
        </group>
      ))}
      {/* bancone along the right wall */}
      <Bx p={[5.0, 0.52, -7.2]} s={[1.0, 1.04, 5.2]} c="#6a4640" />
      <Bx p={[5.0, 1.07, -7.2]} s={[1.2, 0.08, 5.4]} c="#c8b49a" />
      {[-9, -7.6, -6.2, -4.8].map((z, i) => <Cy key={i} p={[4.9, 1.26, z]} r={[0.05, 0.05]} h={0.3} c={wine[i]} />)}
      <Steam pos={[4.9, 1.2, -5.6]} count={6} height={0.5} size={0.14} seed={77} opacity={0.3} />
      <GlowPlane pos={[0, 0.03, -4]} size={[8, 8]} color="#ffc890" opacity={0.16} />
      <Dust box={[-5, 5, 0.3, 3, -11, 3]} count={90} size={0.04} vel={[0.01, 0.02, 0.01]} seed={52} />
    </group>
  );
};

/* ===================== MERCATO ===================== */
const stripeTex = (key: string, a: string, b: string, n = 8) =>
  canvasTex('stripe:' + key, 256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect((i * w) / n, 0, w / n + 1, h); } });

export const Mercato: React.FC = () => {
  const stones = cobbleTex('mercato', '#6c6892', 10); stones.wrapS = stones.wrapT = THREE.RepeatWrapping; stones.repeat.set(5, 12);
  const wl = facadeTex('mer-l', '#b0866a', '#46605a'); wl.wrapS = THREE.RepeatWrapping; wl.repeat.set(3, 1);
  const wr = facadeTex('mer-r', '#bfa07a', '#5c4458'); wr.wrapS = THREE.RepeatWrapping; wr.repeat.set(3, 1);
  const sky = vGradTex('mercato-sky', [[0, '#2a2f66'], [0.5, '#66508c'], [1, '#f0a888']]);
  const awnings = [stripeTex('red', '#d9534a', '#f1eef8'), stripeTex('green', '#4f8a54', '#f1eef8'), stripeTex('yellow', '#e0b43c', '#f1eef8'), stripeTex('blue', '#4a78b8', '#f1eef8')];
  const produce = [['#d9534a', '#e8a03a', '#d9534a', '#a8c04a', '#d9534a'], ['#7a4aa0', '#e0c23c', '#7a4aa0', '#e0c23c', '#6aa05a'], ['#e8803a', '#e8803a', '#a8c04a', '#e8803a', '#d9534a']];
  const stalls: Array<[number, number, number]> = [[-3.7, -2.2, 0], [3.7, -3.6, 1], [-3.7, -6.2, 2], [3.7, -8.2, 3], [-3.7, -10.6, 1], [3.7, -12.6, 0]];
  return (
    <group>
      <hemisphereLight args={['#b8b4e8', '#3a3258', 1.8]} />
      <directionalLight position={[-3, 8, 5]} intensity={0.5} color="#ffd9b8" />
      <pointLight position={[0, 3.4, -3]} color="#ffc890" intensity={22} distance={13} decay={2} />
      <pointLight position={[0, 3.4, -9]} color="#ffbf80" intensity={18} distance={13} decay={2} />
      <Pl p={[0, 0, -10]} s={[15, 40]} rot={FLOOR} map={stones} />
      <Pl p={[-7.5, 3.5, -10]} s={[40, 7]} rot={[0, Math.PI / 2, 0]} map={wl} />
      <Pl p={[7.5, 3.5, -10]} s={[40, 7]} rot={[0, -Math.PI / 2, 0]} map={wr} />
      <Pl p={[0, 12, -28]} s={[70, 30]} map={sky} unlit mul={1.0} />
      {stalls.map(([x, z, k], i) => {
        const sd = Math.sign(x);
        return (
          <group key={i} position={[x, 0, z]}>
            <Bx p={[0, 0.45, 0]} s={[2.0, 0.9, 1.0]} c="#7a5a44" />
            <Bx p={[0, 0.92, 0]} s={[2.1, 0.06, 1.1]} c="#c8b49a" />
            {[[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]].map(([a, b], j) => <Bx key={j} p={[a * 1.05, 1.2, b]} s={[0.06, 2.4, 0.06]} c="#4a3a34" />)}
            <mesh position={[0, 2.46, 0.1]} rotation={[0.28, 0, 0]}>
              <boxGeometry args={[2.5, 0.05, 1.6]} />
              <meshLambertMaterial map={awnings[k]} />
            </mesh>
            {produce[i % 3].map((c, j) => (
              <Sp key={j} p={[-0.8 + j * 0.4, 1.06, 0.1 + (j % 2) * 0.18]} s={[0.14, 0.12, 0.14]} c={c} />
            ))}
            {produce[(i + 1) % 3].map((c, j) => <Sp key={'b' + j} p={[-0.7 + j * 0.4, 1.06, -0.25 + (j % 2) * 0.12]} s={[0.12, 0.1, 0.12]} c={c} />)}
            <Bulb p={[0, 2.22, 0.4]} s={0.06} glow={1.7} />
            <Bx p={[sd * -1.5, 0.22, 0.3]} s={[0.6, 0.44, 0.5]} c="#9a7a54" />
            <Bx p={[sd * -1.5, 0.64, 0.3]} s={[0.55, 0.4, 0.45]} c="#8a6a4a" />
            <GlowPlane pos={[0, 0.03, 1.4]} size={[3, 2.6]} color="#ffd9a8" opacity={0.18} />
          </group>
        );
      })}
      {/* bunting of lights across the street */}
      {[-4.5, -8.5, -12.5].map((z, k) => Array.from({length: 15}, (_, i) => {
        const u = i / 14;
        return <Gl key={`${k}-${i}`} p={[-7 + u * 14, 4.9 - Math.sin(u * Math.PI) * 0.7, z]} s={0.55} c={i % 3 ? [255, 214, 140] : [255, 150, 120]} />;
      }))}
      <Bicycle p={[-5.6, 0, 0.2]} rotY={0.5} />
      <Vespa p={[2.6, 0, 0.2]} rotY={-0.7} c="#d9a35a" />
      <Pigeon p={[1.3, 0, -1.6]} seed={1} rotY={0.6} />
      <Pigeon p={[1.7, 0, -1.9]} seed={2} rotY={2.4} />
      <Pigeon p={[-0.9, 0, -3.4]} seed={3} rotY={-0.8} c="#a49cb8" />
      <Dust box={[-5, 5, 0.3, 5, -14, 4]} count={140} size={0.045} vel={[0.01, 0.025, 0.01]} seed={63} />
    </group>
  );
};

/* ===================== STAZIONE ===================== */
const StationClock: React.FC<{p: V; r?: number}> = ({p, r = 0.5}) => {
  const {t} = useStage();
  const tick = Math.floor(t);
  return (
    <group position={p}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.1, 30]} /><meshBasicMaterial color="#a8a4bc" toneMapped={false} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}><cylinderGeometry args={[r * 1.12, r * 1.12, 0.08, 30]} /><meshBasicMaterial color="#23202e" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.06]} rotation={[0, 0, -(tick / 60) * Math.PI * 2]}><boxGeometry args={[0.02, r * 0.85, 0.01]} /><meshBasicMaterial color="#c4443f" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.055]} rotation={[0, 0, -0.9]}><boxGeometry args={[0.04, r * 0.7, 0.01]} /><meshBasicMaterial color="#1c1727" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.05]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.05, r * 0.48, 0.01]} /><meshBasicMaterial color="#1c1727" toneMapped={false} /></mesh>
    </group>
  );
};

export const Stazione: React.FC = () => {
  const {t} = useStage();
  const tile = checkerTex('staz-floor', '#6e6e8c', '#62627f', 8); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(5, 14);
  const wall = facadeTex('staz', '#b69a76', '#3f5a52'); wall.wrapS = THREE.RepeatWrapping; wall.repeat.set(3, 1);
  const sky = vGradTex('staz-sky', [[0, '#2a2f66'], [0.5, '#5d4d86'], [1, '#f2b890']]);
  const board = chalkTex('staz', ['PARTENZE', 'ROMA   18:42', 'NAPOLI 19:05', 'BINARIO  2']);
  const trainWin = canvasTex('train-win', 2048, 128, (g, w, h) => {
    g.fillStyle = '#b4bad4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a5aa8'; g.fillRect(0, h * 0.78, w, h * 0.12);
    for (let i = 0; i < 24; i++) { g.fillStyle = i % 5 === 3 ? '#3a3f66' : '#ffd89a'; g.beginPath(); g.roundRect(18 + i * 84, 20, 62, 46, 6); g.fill(); }
  });
  const cols = [-1, -5, -9, -13, -17, -21];
  return (
    <group>
      <hemisphereLight args={['#aeb0e6', '#3a3258', 1.9]} />
      <directionalLight position={[-4, 7, 5]} intensity={0.6} color="#ffd9b8" />
      <pointLight position={[-0.4, 3.2, -2]} color="#ffd098" intensity={22} distance={12} decay={2} />
      <pointLight position={[-0.4, 3.2, -9]} color="#ffc088" intensity={18} distance={12} decay={2} />
      {/* platform + track bed */}
      <Pl p={[-0.5, 0, -12]} s={[7, 44]} rot={FLOOR} map={tile} />
      <Pl p={[5.5, -0.9, -12]} s={[6, 44]} rot={FLOOR} c="#3a3652" />
      <Bx p={[3.55, -0.45, -12]} s={[0.1, 0.9, 44]} c="#7a7690" />
      <Pl p={[2.45, 0.012, -12]} s={[0.14, 44]} rot={FLOOR} c="#e8c25a" unlit mul={0.8} />
      {[4.2, 5.7].map((x) => <Bx key={x} p={[x, -0.82, -12]} s={[0.07, 0.07, 44]} c="#8d889e" />)}
      {Array.from({length: 22}, (_, i) => <Bx key={i} p={[4.95, -0.88, 3 - i * 2]} s={[1.9, 0.05, 0.22]} c="#4a3a34" />)}
      {/* the train */}
      <Bx p={[5.0, 1.3, -14]} s={[3.0, 3.4, 40]} c="#b4bad4" />
      <Pl p={[3.49, 1.8, -14]} s={[40, 1.0]} rot={[0, -Math.PI / 2, 0]} map={trainWin} unlit mul={1.0} />
      <Bx p={[3.47, 0.55, -14]} s={[0.04, 0.34, 40]} c="#2a5aa8" />
      <Bx p={[3.47, 0.5, -8]} s={[0.04, 2.1, 1.1]} c="#2a2f44" />
      <Bx p={[3.47, 0.5, -16.8]} s={[0.04, 2.1, 1.1]} c="#2a2f44" />
      <Steam pos={[3.3, -0.2, -6]} count={8} height={0.9} size={0.35} seed={91} opacity={0.22} />
      {/* canopy */}
      <Pl p={[-0.5, 4.1, -12]} s={[7.6, 44]} rot={[Math.PI / 2, 0, 0]} c="#2f3050" />
      {cols.map((z, i) => (
        <group key={z}>
          <Bx p={[2.7, 2.05, z]} s={[0.22, 4.1, 0.22]} c="#2f4a44" />
          <Bx p={[-3.5, 2.05, z]} s={[0.22, 4.1, 0.22]} c="#2f4a44" />
          <Bx p={[-0.4, 4.0, z]} s={[6.5, 0.18, 0.2]} c="#2f4a44" />
          <group position={[-0.4, 3.4, z + 2]}>
            <Bx p={[0, 0.25, 0]} s={[0.01, 0.5, 0.01]} c="#15151f" />
            <Bulb p={[0, -0.02, 0]} s={0.09} glow={2.0 + Math.sin(t * 7 + i * 3) * 0.04 * (i % 3 === 0 ? 3 : 0)} />
          </group>
        </group>
      ))}
      {/* station building, benches, board, clock */}
      <Pl p={[-4.0, 3.5, -12]} s={[44, 7]} rot={[0, Math.PI / 2, 0]} map={wall} />
      {[-3, -8, -13.5].map((z) => (
        <group key={z} position={[-3.6, 0, z]}>
          <Bx p={[0, 0.45, 0]} s={[0.5, 0.06, 1.6]} c="#5a3a34" />
          <Bx p={[-0.22, 0.8, 0]} s={[0.05, 0.7, 1.6]} c="#5a3a34" />
          <Bx p={[0, 0.22, 0.7]} s={[0.4, 0.44, 0.06]} c="#2f3040" />
          <Bx p={[0, 0.22, -0.7]} s={[0.4, 0.44, 0.06]} c="#2f3040" />
        </group>
      ))}
      <Pl p={[-3.85, 2.6, -6]} s={[1.9, 1.4]} rot={[0, Math.PI / 2, 0]} map={board} unlit mul={0.9} />
      <StationClock p={[-0.4, 3.45, -11]} r={0.55} />
      <Bx p={[-0.4, 3.85, -11]} s={[0.04, 0.4, 0.04]} c="#15151f" />
      {/* a luggage trolley + pigeons + cat on the bench */}
      <Bx p={[1.6, 0.35, -3.2]} s={[0.8, 0.06, 0.5]} c="#7a7690" />
      <Bx p={[1.6, 0.7, -3.4]} s={[0.8, 0.7, 0.05]} c="#7a7690" />
      <Bx p={[1.6, 0.55, -3.2]} s={[0.56, 0.36, 0.38]} c="#a8573a" />
      <Pigeon p={[0.8, 0, -4.6]} seed={4} rotY={1.2} />
      <Pigeon p={[1.1, 0, -4.9]} seed={5} rotY={-1.3} c="#a49cb8" />
      <Cat p={[-3.6, 0.48, -8]} rotY={-0.4} c="#4a4560" />
      <Pl p={[0, 12, -36]} s={[70, 30]} map={sky} unlit mul={1.0} />
      <GlowPlane pos={[-0.4, 0.03, -3]} size={[4, 5]} color="#ffd9a8" opacity={0.2} />
      <GlowPlane pos={[-0.4, 0.03, -10]} size={[4, 5]} color="#ffd9a8" opacity={0.2} />
      <Dust box={[-3.5, 3, 0.3, 3.8, -18, 4]} count={110} size={0.045} vel={[0.01, 0.02, 0.01]} seed={71} />
    </group>
  );
};
