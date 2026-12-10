/**
 * Real 3D sets (low-poly volumes + painted canvas textures + light pools).
 * Units = metres, floor at y=0, camera normally sits at +z looking toward -z.
 */
import React from 'react';
import * as THREE from 'three';
import {Grade, DEFAULT_GRADE} from '../Post';
import {LightFx} from '../characterCanvas';
import {GlowPlane, Shaft, Dust, Steam} from '../fx';
import {checkerTex, chalkTex, cobbleTex, facadeTex, lockerTex, radialTex, vGradTex, windowTex} from '../textures';
import {useStage} from '../stageCtx';
import {Trattoria, Mercato, Stazione, Vespa, Cat, Pigeon, Bicycle} from './italy2';
import {Canale, Gelateria, Pizzeria} from './italy3';
import {Terrazza} from './italy4';
import {Lungomare} from './italy5';
import {Enoteca} from './italy6';
import {Cucina} from './italy7';
import {Palcoscenico} from './italy8';
import {InsertDesk, StadioSet} from './inserts';
import {LiceoAula, LiceoCorridoio, CameraNico, BagnoNico, CasaMatteo} from './liceo';

type V = [number, number, number];

export const Box: React.FC<{p: V; s: V; c: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c, rot, map, unlit, mul = 1}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={map} toneMapped={false} /> : <meshLambertMaterial color={c} map={map} />}
  </mesh>
);
const Plane: React.FC<{p: V; s: [number, number]; c?: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c = '#ffffff', rot, map, unlit, mul = 1}) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={map} toneMapped={false} side={THREE.DoubleSide} /> : <meshLambertMaterial color={c} map={map} side={THREE.DoubleSide} />}
  </mesh>
);
const FLOOR: V = [-Math.PI / 2, 0, 0];

const Lamp: React.FC<{p: V; r?: number}> = ({p, r = 0.42}) => (
  <group position={p}>
    <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.012, 0.012, 4, 6]} /><meshBasicMaterial color="#15151f" /></mesh>
    <mesh><cylinderGeometry args={[r * 0.35, r, 0.3, 24, 1, true]} /><meshLambertMaterial color="#1f1f30" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[r * 0.8, 24]} /><meshBasicMaterial color={new THREE.Color('#ffd89a').multiplyScalar(2.2)} toneMapped={false} /></mesh>
  </group>
);

/* ===================== CAFETERIA ===================== */
const Cafeteria: React.FC = () => {
  const win = windowTex('cafe', 9, 3, '#e4e9ff', '#aeb8ea');
  const floor = checkerTex('cafe-floor', '#7a7ea6', '#6d7199', 12);
  floor.repeat.set(14, 14); floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  const cols = [-4.4, -1.45, 1.45, 4.4];
  return (
    <group>
      <hemisphereLight args={['#c4c9ee', '#3e4068', 2.1]} />
      <directionalLight position={[-4, 6, 6]} intensity={0.9} color="#fff0d8" />
      <pointLight position={[0, 4, -3]} color="#ffd9a0" intensity={30} distance={16} decay={2} />
      <Plane p={[0, 0, -4]} s={[44, 44]} rot={FLOOR} map={floor} />
      <Plane p={[0, 3.2, -13]} s={[40, 6.4]} map={win} unlit mul={1.18} />
      <Box p={[0, 0.25, -12.95]} s={[40, 0.5, 0.1]} c="#4d5073" />
      <Plane p={[0, 8.8, -3]} s={[44, 44]} c="#2e3048" rot={[Math.PI / 2, 0, 0]} />
      <Box p={[0, 7.7, -12.95]} s={[40, 2.7, 0.1]} c="#2f3150" />
      <Plane p={[-14, 4.4, -3]} s={[40, 9]} c="#3a3d5d" rot={[0, Math.PI / 2, 0]} />
      <Plane p={[14, 4.4, -3]} s={[40, 9]} c="#3a3d5d" rot={[0, -Math.PI / 2, 0]} />
      <Box p={[7.2, 1.1, -12.85]} s={[1.5, 2.2, 0.12]} c="#6b4a42" />
      <Box p={[7.2, 1.1, -12.78]} s={[1.3, 2.0, 0.05]} c="#7d5a50" />
      {[0, 1, 2].map((i) => (
        <Box key={i} p={[3.6 + i * 1.5, 3.7, -12.85]} s={[1.35, 0.7, 0.08]} c="#14141f" />
      ))}
      {cols.map((x) => (
        <group key={x}>
          <Box p={[x, 0.74, -5.5]} s={[1.25, 0.07, 15]} c="#efedfb" />
          <Box p={[x, 0.38, -5.5]} s={[0.5, 0.7, 15]} c="#8d8fb4" />
          {Array.from({length: 11}, (_, i) => (
            <React.Fragment key={i}>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[x + sd * 0.95, 0.22, 1.5 - i * 1.4]}>
                  <cylinderGeometry args={[0.2, 0.17, 0.44, 14]} />
                  <meshLambertMaterial color="#7a56a6" />
                </mesh>
              ))}
            </React.Fragment>
          ))}
        </group>
      ))}
      {[[-3, -2], [3, -2], [-3, -7], [3, -7], [0, -10]].map(([x, z], i) => (
        <Lamp key={i} p={[x, 4.5, z]} />
      ))}
      <GlowPlane pos={[0, 0.02, -4]} size={[14, 14]} color="#ffe2b0" opacity={0.18} />
      <Dust box={[-8, 8, 0.5, 4.8, -10, 4]} count={90} size={0.045} vel={[0.01, 0.025, 0]} seed={3} />
    </group>
  );
};

/* ===================== HALLWAY (lockers + window wall) ===================== */
const Hallway: React.FC = () => {
  const lock = lockerTex('hall', '#4a5882');
  lock.wrapS = THREE.RepeatWrapping; lock.repeat.set(4, 1);
  const win = windowTex('hall', 6, 2, '#f1d6ea', '#bfa6dc', 1);
  win.wrapS = THREE.RepeatWrapping; win.repeat.set(3, 1);
  const floor = checkerTex('hall-floor', '#60648a', '#575b80', 4);
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(2, 14);
  return (
    <group>
      <hemisphereLight args={['#b9bfe6', '#34365a', 1.7]} />
      <pointLight position={[0, 2.8, -2]} color="#ffeccc" intensity={14} distance={12} decay={2} />
      <pointLight position={[0, 2.8, -9]} color="#ffeccc" intensity={14} distance={12} decay={2} />
      <Plane p={[0, 0, -8]} s={[4.4, 40]} rot={FLOOR} map={floor} />
      <Plane p={[0, 3.2, -8]} s={[4.4, 40]} c="#3a3c58" rot={[Math.PI / 2, 0, 0]} />
      <Plane p={[-2.2, 1.6, -8]} s={[40, 3.2]} rot={[0, Math.PI / 2, 0]} map={lock} />
      <Plane p={[2.2, 1.6, -8]} s={[40, 3.2]} rot={[0, -Math.PI / 2, 0]} map={win} unlit mul={1.1} />
      <Plane p={[0, 1.6, -25]} s={[4.4, 3.2]} c="#8b92c4" unlit mul={1.1} />
      {Array.from({length: 7}, (_, i) => (
        <Plane key={i} p={[0, 3.18, -1 - i * 3]} s={[0.7, 1.7]} rot={[Math.PI / 2, 0, 0]} c="#fff4dc" unlit mul={1.5} />
      ))}
      {Array.from({length: 6}, (_, i) => (
        <GlowPlane key={i} pos={[-0.6, 0.02, -2 - i * 4.2]} size={[2.6, 4]} color="#e8b8e8" opacity={0.28} />
      ))}
      <Dust box={[-2, 2, 0.3, 3, -14, 4]} count={70} size={0.04} vel={[0.01, 0.02, 0.05]} seed={5} />
    </group>
  );
};

/* ===================== BUS INTERIOR (night / snow) ===================== */
const Bus: React.FC = () => {
  const {t} = useStage();
  const night = vGradTex('bus-night', [[0, '#232a57'], [1, '#3c3560']]);
  const seatC = '#3f8056';
  return (
    <group>
      <hemisphereLight args={['#aab6e6', '#2c3452', 1.5]} />
      <pointLight position={[0, 2.1, 1]} color="#ffe9c4" intensity={9} distance={9} decay={2} />
      <pointLight position={[0, 2.1, -3]} color="#ffe9c4" intensity={9} distance={9} decay={2} />
      <Plane p={[0, 0, -8]} s={[2.9, 30]} rot={FLOOR} c="#4b4f6e" />
      <Plane p={[0, 2.5, -8]} s={[2.9, 30]} rot={[Math.PI / 2, 0, 0]} c="#aab0cf" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Plane p={[s * 1.45, 1.25, -8]} s={[30, 2.5]} rot={[0, -s * Math.PI / 2, 0]} c="#454a6c" />
          {/* window glass showing the night outside */}
          <Plane p={[s * 1.44, 1.5, -8]} s={[30, 1.15]} rot={[0, -s * Math.PI / 2, 0]} map={night} unlit mul={0.95} />
          {/* window frames */}
          {Array.from({length: 10}, (_, i) => (
            <Box key={i} p={[s * 1.43, 1.5, 3 - i * 1.55]} s={[0.07, 1.25, 0.08]} c="#262a40" />
          ))}
          <Box p={[s * 1.43, 2.1, -8]} s={[0.07, 0.07, 30]} c="#262a40" />
          <Box p={[s * 1.43, 0.9, -8]} s={[0.07, 0.07, 30]} c="#262a40" />
          {/* seat rows */}
          {Array.from({length: 9}, (_, i) => (
            <group key={i} position={[s * 0.85, 0, 2.2 - i * 1.55]}>
              <Box p={[0, 0.42, 0]} s={[0.78, 0.14, 0.72]} c={seatC} />
              <Box p={[0, 0.88, s * 0.36 + 0.18]} s={[0.78, 0.9, 0.13]} c="#356f4a" />
              <Box p={[0, 0.2, 0]} s={[0.1, 0.4, 0.1]} c="#2b2f48" />
            </group>
          ))}
          <mesh position={[s * 0.5, 2.15, -8]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 30, 8]} /><meshLambertMaterial color="#c8cde6" /></mesh>
        </group>
      ))}
      {Array.from({length: 7}, (_, i) => (
        <Plane key={i} p={[0, 2.49, 1 - i * 2.6]} s={[0.35, 1.6]} rot={[Math.PI / 2, 0, 0]} c="#fff1cf" unlit mul={1.6} />
      ))}
      {/* passing street lamps outside (motion cue) */}
      {[-1, 1].map((s) =>
        Array.from({length: 6}, (_, i) => {
          const z = ((((3 - i * 5 + t * (s > 0 ? 7 : 6)) % 30) + 30) % 30) - 22;
          return (
            <sprite key={i + '_' + s} position={[s * 4, 1.8 + (i % 3) * 0.2, z]} scale={[0.9, 0.9, 1]}>
              <spriteMaterial map={radialTex('lampg', [[0, 'rgba(255,214,150,1)'], [0.3, 'rgba(255,190,100,0.45)'], [1, 'rgba(255,170,80,0)']])} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
          );
        }),
      )}
      <Dust box={[1.55, 5.5, 0, 4, -14, 4]} count={90} size={0.05} color="#ffffff" vel={[-0.2, -0.5, 1.8]} seed={8} opacity={0.85} />
      <Dust box={[-5.5, -1.55, 0, 4, -14, 4]} count={90} size={0.05} color="#ffffff" vel={[0.2, -0.5, 1.8]} seed={9} opacity={0.85} />
    </group>
  );
};

/* ===================== STAGE VOID (single spotlight) ===================== */
const StageVoid: React.FC = () => (
  <group>
    <hemisphereLight args={['#6c6270', '#241c24', 0.9]} />
    <spotLight position={[0, 7, -1.5]} angle={0.5} penumbra={0.9} intensity={150} distance={20} decay={2} color="#ffeccf" target-position={[0, 0, -2]} />
    <Plane p={[0, 0, -4]} s={[40, 40]} rot={FLOOR} c="#2c2330" />
    <Plane p={[0, 4, -12]} s={[50, 20]} c="#1d1722" />
    <GlowPlane pos={[0, 0.01, -2]} size={[8, 5]} color="#e8c89c" opacity={0.7} />
    <GlowPlane pos={[0, 1.7, -5.2]} rot={[0, 0, 0]} size={[5.6, 5.6]} color="#c9bcc6" opacity={0.55} />
    <Shaft from={[0, 7, -1.5]} to={[0, 0, -2]} r0={0.2} r1={2.3} opacity={0.2} />
    <Dust box={[-4, 4, 0, 5, -8, 3]} count={150} size={0.035} color="#fff0d0" vel={[0.015, 0.03, 0]} seed={11} opacity={0.8} />
  </group>
);


/* ===================== PIAZZA (ora blu: dusk square, ochre facades, festoni, bell tower) ===================== */
const Cyl: React.FC<{p: V; r: [number, number]; h: number; c: string; seg?: number; unlit?: boolean}> = ({p, r, h, c, seg = 20, unlit}) => (
  <mesh position={p}><cylinderGeometry args={[r[0], r[1], h, seg]} />{unlit ? <meshBasicMaterial color={c} toneMapped={false} /> : <meshLambertMaterial color={c} />}</mesh>
);
const Glow: React.FC<{p: V; s: number; c?: [number, number, number]; key2?: string}> = ({p, s, c = [255, 205, 130]}) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial map={radialTex(`it-glow-${c.join('-')}`, [[0, `rgba(${c.join(',')},1)`], [0.28, `rgba(${c.join(',')},0.5)`], [1, `rgba(${c.join(',')},0)`]])} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);
const Piazza: React.FC = () => {
  const stones = cobbleTex('piazza', '#6f6a94', 10); stones.wrapS = stones.wrapT = THREE.RepeatWrapping; stones.repeat.set(10, 10);
  const sky = vGradTex('piazza-sky', [[0, '#2a2f66'], [0.55, '#5d4d86'], [0.85, '#c98a7c'], [1, '#f2b890']]);
  const fOcher = facadeTex('ocher', '#b98f62', '#4c6a5a'), fRose = facadeTex('rose', '#b5736a', '#3f5a73'), fCream = facadeTex('cream', '#c9b48e', '#6a4a3e');
  const strings = [[-5.5, -12], [-1.5, -12], [2.5, -12]];
  return (
    <group>
      <hemisphereLight args={['#aeb0e6', '#3a3258', 1.9]} />
      <directionalLight position={[-5, 7, 5]} intensity={0.7} color="#ffd9b8" />
      <pointLight position={[0, 3.2, -4]} color="#ffcf9a" intensity={22} distance={14} decay={2} />
      <Plane p={[0, 0, -8]} s={[60, 60]} rot={FLOOR} map={stones} />
      <Plane p={[0, 12, -34]} s={[120, 44]} map={sky} unlit mul={1.0} />
      {/* back row of palazzi */}
      <Plane p={[-8, 3.3, -16]} s={[11, 6.6]} map={fOcher} />
      <Plane p={[2.4, 3.9, -16.3]} s={[11, 7.8]} map={fRose} />
      <Plane p={[12.6, 3.0, -16]} s={[11, 6]} map={fCream} />
      {/* bell tower */}
      <Box p={[6.5, 6, -19]} s={[2.6, 12, 2.6]} c="#a07a58" />
      <Box p={[6.5, 11.4, -19]} s={[2.0, 1.4, 2.0]} c="#2a2540" />
      <mesh position={[6.5, 13.4, -19]}><coneGeometry args={[1.7, 2.8, 4]} /><meshLambertMaterial color="#7a4a46" /></mesh>
      {/* side buildings (receding) */}
      <Plane p={[-9.5, 3.3, -6]} s={[24, 6.6]} rot={[0, Math.PI / 2, 0]} map={fCream} />
      <Plane p={[9.5, 3.3, -6]} s={[24, 6.6]} rot={[0, -Math.PI / 2, 0]} map={fOcher} />
      {/* fountain */}
      <Cyl p={[0, 0.3, -11]} r={[1.7, 1.8]} h={0.6} c="#8d8aa8" />
      <Cyl p={[0, 0.65, -11]} r={[1.5, 1.5]} h={0.12} c="#6d79b8" unlit />
      <Cyl p={[0, 1.2, -11]} r={[0.16, 0.24]} h={1.2} c="#a8a4c0" />
      <Cyl p={[0, 1.9, -11]} r={[0.7, 0.3]} h={0.14} c="#a8a4c0" />
      {/* lampposts with gold bokeh */}
      {[[-3.4, -5], [3.6, -7.5], [-3.6, -11], [3.2, -14]].map(([x, z], i) => (
        <group key={i}>
          <Cyl p={[x, 1.6, z]} r={[0.04, 0.06]} h={3.2} c="#1b1a2a" seg={8} />
          <mesh position={[x, 3.3, z]}><sphereGeometry args={[0.2, 14, 14]} /><meshBasicMaterial color={new THREE.Color('#ffd89a').multiplyScalar(2.4)} toneMapped={false} /></mesh>
          <Glow p={[x, 3.3, z]} s={1.6} />
          <GlowPlane pos={[x, 0.03, z]} size={[4.5, 4.5]} color="#ffd9a8" opacity={0.2} />
        </group>
      ))}
      {/* festoni: bulbs along a sagging line between the facades */}
      {strings.map(([x0], k) => Array.from({length: 14}, (_, i) => {
        const u = i / 13, x = -9 + k * 6.2 + u * 6.2 - 0.0, y = 4.9 - Math.sin(u * Math.PI) * 0.7 + k * 0.1;
        return <group key={`${k}-${i}`} position={[x, y, -7.5 - k * 1.6]}><Glow p={[0, 0, 0]} s={0.55} c={i % 3 ? [255, 214, 140] : [255, 170, 120]} /></group>;
      }))}
      {/* café tables + parasols at the edges */}
      {[[-4.6, -2.5], [4.7, -3.5], [-4.9, -7]].map(([x, z], i) => (
        <group key={i}>
          <Cyl p={[x, 0.72, z]} r={[0.42, 0.42]} h={0.05} c="#e6e0ef" />
          <Cyl p={[x, 0.36, z]} r={[0.05, 0.05]} h={0.72} c="#26233a" seg={8} />
          {[-0.65, 0.65].map((o) => <Box key={o} p={[x + o, 0.24, z]} s={[0.4, 0.48, 0.4]} c="#7b4a3a" />)}
          <mesh position={[x, 2.4, z]}><coneGeometry args={[1.5, 0.5, 14]} /><meshLambertMaterial color={i % 2 ? '#a24b4b' : '#4b6aa2'} /></mesh>
        </group>
      ))}
      {/* v7: foreground life (the orbs shot had 40 % empty cobbles): pigeons, a parked bicycle and Vespa give the lens something soft to look past */}
      <Pigeon p={[-0.8, 0, -0.6]} seed={6} rotY={0.7} />
      <Pigeon p={[-0.4, 0, -0.9]} seed={7} rotY={2.2} c="#a49cb8" />
      <Pigeon p={[1.4, 0, -1.4]} seed={8} rotY={-1.0} />
      <Bicycle p={[-3.4, 0, -0.8]} rotY={0.4} c="#4f8a54" />
      <Vespa p={[4.3, 0, -1.6]} rotY={-0.5} c="#d9a35a" />
      <Dust box={[-8, 8, 0.4, 5, -14, 4]} count={110} size={0.045} vel={[0.012, 0.02, 0]} seed={21} />
    </group>
  );
};

/* ===================== CAFFÈ (bancone, espresso machine, bottle shelves, window onto the dusk piazza) ===================== */
const Caffe: React.FC = () => {
  const tile = checkerTex('caffe-floor', '#6a6585', '#4d4968', 8);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(9, 9);
  const dusk = vGradTex('caffe-dusk', [[0, '#2b3070'], [0.6, '#5a4a88'], [1, '#d09a82']]);
  const menu = chalkTex('caffe', ['CAFFÈ  1,20', 'CORNETTO  1,50', 'SPRITZ  4,00', 'GELATO']);
  const bottles = ['#6aa05e', '#b0603a', '#d0b04a', '#7a5aa8', '#3a7a8a', '#b04a5a'];
  return (
    <group>
      <hemisphereLight args={['#c4b8e0', '#41355a', 1.9]} />
      <directionalLight position={[3, 5, 6]} intensity={0.55} color="#ffe2c4" />
      <pointLight position={[0, 2.6, -1]} color="#ffcf98" intensity={26} distance={12} decay={2} />
      <pointLight position={[-3, 2.4, -4]} color="#ffbf80" intensity={14} distance={9} decay={2} />
      <Plane p={[0, 0, -4]} s={[16, 16]} rot={FLOOR} map={tile} />
      <Plane p={[0, 3.5, -4]} s={[16, 16]} c="#3a2f4a" rot={[Math.PI / 2, 0, 0]} />
      <Plane p={[0, 1.75, -8.4]} s={[16, 3.5]} c="#6a4a58" />
      <Plane p={[-6, 1.75, -4]} s={[16, 3.5]} c="#5a4a68" rot={[0, Math.PI / 2, 0]} />
      <Plane p={[6, 1.75, -4]} s={[16, 3.5]} c="#5a4a68" rot={[0, -Math.PI / 2, 0]} />
      <Plane p={[0, 1.75, 4.2]} s={[16, 3.5]} c="#4a3c5a" />
      {/* tiled wainscot */}
      <Box p={[0, 0.55, -8.32]} s={[16, 1.1, 0.12]} c="#4f7a6a" />
      {/* back bar: shelves of bottles + mirror glow */}
      {[1.45, 1.95, 2.45].map((y, r) => (
        <group key={y}>
          <Box p={[0, y, -8.1]} s={[7, 0.06, 0.4]} c="#7a5236" />
          {Array.from({length: 22}, (_, i) => <Box key={i} p={[-3.3 + i * 0.31, y + 0.21, -8.1]} s={[0.12, 0.34 + ((i * 7 + r) % 3) * 0.06, 0.12]} c={bottles[(i + r * 2) % bottles.length]} unlit mul={0.85} />)}
        </group>
      ))}
      <Plane p={[0, 2.0, -8.3]} s={[7.4, 1.8]} c="#e8c898" unlit mul={0.28} />
      <Plane p={[3.0, 2.3, -8.28]} s={[1.6, 1.2]} map={menu} unlit mul={0.8} />
      {/* bancone */}
      <Box p={[0, 0.5, -3.4]} s={[7.4, 1.0, 0.9]} c="#6a3f34" />
      <Box p={[0, 1.03, -3.4]} s={[7.6, 0.08, 1.05]} c="#ddd8e8" />
      <Box p={[0, 0.2, -2.9]} s={[7.2, 0.05, 0.06]} c="#c9a14a" unlit mul={0.8} />
      {/* espresso machine */}
      <group position={[-1.6, 1.07, -3.4]}>
        <Box p={[0, 0.2, 0]} s={[1.0, 0.4, 0.5]} c="#c4c8d6" />
        <Box p={[0, 0.46, 0]} s={[0.9, 0.12, 0.46]} c="#9aa0b4" />
        <Box p={[-0.25, 0.08, 0.3]} s={[0.1, 0.1, 0.18]} c="#1b1a24" />
        <Box p={[0.25, 0.08, 0.3]} s={[0.1, 0.1, 0.18]} c="#1b1a24" />
      </group>
      {[0.6, 1.4, 2.3].map((x, i) => <Cyl key={i} p={[x, 1.12, -3.3]} r={[0.06, 0.05]} h={0.1} c="#efe9f5" seg={10} />)}
      {/* stools */}
      {[-2.6, -0.9, 0.9, 2.6].map((x, i) => (
        <group key={i}>
          <Cyl p={[x, 0.7, -2.45]} r={[0.2, 0.2]} h={0.07} c="#a24b4b" />
          <Cyl p={[x, 0.35, -2.45]} r={[0.03, 0.03]} h={0.7} c="#26233a" seg={8} />
        </group>
      ))}
      {/* marble tables */}
      {[[-4.4, -1], [4.4, -1.5], [-4.5, -5.5]].map(([x, z], i) => (
        <group key={i}>
          <Cyl p={[x, 0.74, z]} r={[0.38, 0.38]} h={0.04} c="#e9e4f0" />
          <Cyl p={[x, 0.37, z]} r={[0.04, 0.04]} h={0.74} c="#2b2740" seg={8} />
          <Box p={[x - 0.6, 0.22, z]} s={[0.36, 0.44, 0.36]} c="#7b4a3a" /><Box p={[x + 0.6, 0.22, z]} s={[0.36, 0.44, 0.36]} c="#7b4a3a" />
        </group>
      ))}
      {/* window onto the piazza (left wall) */}
      <Plane p={[-5.95, 1.7, -2.5]} s={[4.4, 2.1]} rot={[0, Math.PI / 2, 0]} map={dusk} unlit mul={0.95} />
      {[-4.7, -3.6, -2.5, -1.4, -0.3].map((z) => <Box key={z} p={[-5.9, 1.7, z]} s={[0.06, 2.1, 0.07]} c="#2a2236" />)}
      <Box p={[-5.9, 2.72, -2.5]} s={[0.06, 0.07, 4.5]} c="#2a2236" /><Box p={[-5.9, 1.7, -2.5]} s={[0.06, 0.06, 4.5]} c="#2a2236" /><Box p={[-5.9, 0.68, -2.5]} s={[0.06, 0.07, 4.5]} c="#2a2236" />
      {/* pendant lamps */}
      {[[-2.4, -1.5], [0.2, -2.2], [2.6, -1.4], [-3.6, -5.4]].map(([x, z], i) => (
        <group key={i}>
          <Lamp p={[x, 2.7, z]} r={0.3} />
          <Glow p={[x, 2.6, z]} s={1.3} />
        </group>
      ))}
      <GlowPlane pos={[0, 0.02, -2]} size={[10, 7]} color="#ffd8a8" opacity={0.18} />
      <Dust box={[-5, 5, 0.4, 3.2, -8, 3]} count={70} size={0.04} vel={[0.008, 0.02, 0]} seed={31} />
      {/* v6 life: steam off the machine and the cups, flickering neon, ticking wall clock, pastry case, plants, tricolore */}
      <Steam pos={[-1.38, 1.22, -3.1]} seed={1} height={0.6} size={0.2} />
      <Steam pos={[0.6, 1.2, -3.3]} seed={2} count={5} height={0.4} size={0.12} />
      <Steam pos={[1.4, 1.2, -3.3]} seed={3} count={5} height={0.4} size={0.12} />
      <NeonSign p={[-4.9, 2.55, -8.25]} text="CAFFÈ" />
      <WallClock p={[4.9, 2.95, -8.28]} />
      <group position={[0.05, 1.07, -3.2]}>
        <Box p={[0, 0.2, 0]} s={[1.1, 0.4, 0.5]} c="#f6e8d6" unlit mul={0.12} />
        {[-0.38, -0.19, 0, 0.19, 0.38].map((x, k) => <Box key={x} p={[x, 0.07 + (k % 2) * 0.17, 0.03]} s={[0.15, 0.07, 0.12]} c={k % 2 ? '#d89a4a' : '#e6b46a'} rot={[0, 0.3 * (k - 2), 0.2]} unlit mul={0.62} />)}
        <Box p={[0, 0.4, 0]} s={[1.12, 0.02, 0.52]} c="#ffffff" unlit mul={0.2} />
      </group>
      {[[-5.5, -6.8, 1.2], [5.6, -6, 1.4]].map(([x, z, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl p={[0, 0.3, 0]} r={[0.26, 0.2]} h={0.6} c="#a8573a" />
          <mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.42, 12, 10]} /><meshLambertMaterial color="#4f8a54" /></mesh>
          <mesh position={[0.18, 1.25, 0.05]}><sphereGeometry args={[0.28, 12, 10]} /><meshLambertMaterial color="#5f9a60" /></mesh>
        </group>
      ))}
      {[['#3f9a5a', -0.22], ['#f1eef8', 0], ['#c4443f', 0.22]].map(([c, o], i) => <Box key={i} p={[-4.6 + (o as number), 3.1, -8.2]} s={[0.2, 0.62, 0.02]} c={c as string} unlit mul={0.6} />)}
    </group>
  );
};

/* v6 props ----------------------------------------------------------------------------------------------------------- */
const NeonSign: React.FC<{p: V; text: string}> = ({p, text}) => {
  const {t} = useStage();
  const tex = chalkTex('neon-' + text, [text], 'bold 120px "Trebuchet MS", sans-serif');
  // irregular neon flicker: steady most of the time, 2-frame dips ~ every 2.3 s
  const fl = 1 - (Math.floor(t * 30) % 70 < 2 ? 0.45 : 0) - (Math.floor(t * 30) % 113 < 3 ? 0.3 : 0);
  return (
    <group position={p}>
      <Plane p={[0, 0, 0]} s={[2.0, 0.62]} map={tex} unlit mul={0.95 * fl} c="#ff9ab0" />
      <Glow p={[0, 0, 0.1]} s={3.2 * fl} c={[255, 120, 150]} />
    </group>
  );
};
const WallClock: React.FC<{p: V}> = ({p}) => {
  const {t} = useStage();
  const tick = Math.floor(t); // second hand ticks, it doesn't glide
  return (
    <group position={p}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.05, 28]} /><meshBasicMaterial color="#8a8296" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.03]} rotation={[0, 0, -(tick / 60) * Math.PI * 2]}><boxGeometry args={[0.012, 0.19, 0.01]} /><meshBasicMaterial color="#c4443f" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.028]} rotation={[0, 0, -0.9]}><boxGeometry args={[0.022, 0.15, 0.01]} /><meshBasicMaterial color="#1c1727" toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.026]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.026, 0.1, 0.01]} /><meshBasicMaterial color="#1c1727" toneMapped={false} /></mesh>
    </group>
  );
};

/* ===================== VICOLO (v6: narrow Italian alley — laundry lines, Vespa, shutters, lanterns, plants) ===================== */
const Vicolo: React.FC = () => {
  const {t} = useStage();
  const stones = cobbleTex('vicolo', '#6a6490', 10); stones.wrapS = stones.wrapT = THREE.RepeatWrapping; stones.repeat.set(3, 12);
  const wl = facadeTex('vic-l', '#b8805a', '#3f5f55'); wl.wrapS = THREE.RepeatWrapping; wl.repeat.set(2, 1);
  const wr = facadeTex('vic-r', '#c4a46e', '#5a3f4e'); wr.wrapS = THREE.RepeatWrapping; wr.repeat.set(2, 1);
  const sky = vGradTex('vicolo-sky', [[0, '#2a2f66'], [0.5, '#6a5090'], [1, '#f0a888']]);
  const cloth = ['#f1eef8', '#d9534a', '#6a9ad0', '#e6c04a', '#f1eef8', '#8aa05a', '#c97ab0'];
  const lines = [[-2.6, 4.9], [-5.8, 5.3], [-9.4, 4.7], [-13, 5.1]];
  return (
    <group>
      <hemisphereLight args={['#b8b4e8', '#3a3258', 1.8]} />
      <directionalLight position={[-3, 8, 4]} intensity={0.55} color="#ffd9b8" />
      <pointLight position={[0, 3.4, -3]} color="#ffc890" intensity={20} distance={12} decay={2} />
      <pointLight position={[0, 3.4, -9]} color="#ffbf80" intensity={16} distance={12} decay={2} />
      <Plane p={[0, 0, -10]} s={[6.4, 40]} rot={FLOOR} map={stones} />
      <Plane p={[-3.2, 3.5, -10]} s={[40, 7]} rot={[0, Math.PI / 2, 0]} map={wl} />
      <Plane p={[3.2, 3.5, -10]} s={[40, 7]} rot={[0, -Math.PI / 2, 0]} map={wr} />
      <Plane p={[0, 12, -26]} s={[60, 30]} map={sky} unlit mul={1.0} />
      <Plane p={[0, 8.2, -10]} s={[7, 40]} rot={FLOOR} c="#3a3560" />
      {/* doors with warm light, steps, plants, wall lanterns (alternating sides = depth rhythm) */}
      {[[-1, -1.5], [1, -4.2], [-1, -7], [1, -9.8], [-1, -12.5], [1, -15]].map(([sd, z], i) => (
        <group key={i}>
          <Box p={[sd * 3.12, 1.0, z]} s={[0.1, 2.0, 1.0]} c="#3a2a3a" />
          <Plane p={[sd * 3.06, 1.25, z]} s={[0.62, 1.2]} rot={[0, -sd * Math.PI / 2, 0]} c="#ffcf8a" unlit mul={0.55} />
          <Box p={[sd * 2.9, 0.07, z]} s={[0.4, 0.14, 1.1]} c="#8a8aa6" />
          <Cyl p={[sd * 2.62, 0.25, z + 0.78]} r={[0.2, 0.15]} h={0.5} c="#a8573a" />
          <mesh position={[sd * 2.62, 0.7, z + 0.78]}><sphereGeometry args={[0.32, 10, 9]} /><meshLambertMaterial color={i % 2 ? '#4f8a54' : '#5f9a60'} /></mesh>
          <mesh position={[sd * 3.0, 2.7, z - 0.9]}><boxGeometry args={[0.14, 0.22, 0.14]} /><meshBasicMaterial color={new THREE.Color('#ffd89a').multiplyScalar(2.2)} toneMapped={false} /></mesh>
          <Glow p={[sd * 2.9, 2.7, z - 0.9]} s={1.5} />
          <GlowPlane pos={[sd * 2.2, 0.03, z]} size={[3, 3.4]} color="#ffd9a8" opacity={0.2} />
        </group>
      ))}
      {/* v7: a real Vespa, a bicycle, a cat on the step and pigeons: the alley is inhabited, not just furnished */}
      <Vespa p={[2.35, 0, -1.7]} rotY={-0.55} />
      <Bicycle p={[-2.5, 0, -5.6]} rotY={1.45} c="#4a78b8" />
      <Cat p={[-2.95, 0.14, -7.1]} rotY={-0.2} />
      <Pigeon p={[0.5, 0, -2.8]} seed={1} rotY={0.8} />
      <Pigeon p={[0.9, 0, -3.1]} seed={2} rotY={2.6} c="#a49cb8" />
      <Pigeon p={[-0.6, 0, -6.2]} seed={3} rotY={-0.7} />
      {/* laundry lines: swaying clothes (pivot at the pegs), a rope that sags */}
      {lines.map(([z, y], k) => (
        <group key={k} position={[0, y, z]}>
          <Box p={[0, -0.05, 0]} s={[6.1, 0.014, 0.014]} c="#d6cfe6" unlit mul={0.6} />
          {cloth.map((c, i) => {
            const x = -2.5 + i * 0.84 + (k % 2) * 0.2;
            const sw = Math.sin(t * 1.3 + i * 1.7 + k * 2.1) * 0.09;
            return (
              <group key={i} position={[x, -0.07 + Math.sin(((x + 3) / 6) * Math.PI) * -0.12, 0]} rotation={[0, 0, sw]}>
                <Plane p={[0, -0.3, 0]} s={[0.42 + (i % 3) * 0.1, 0.6 + (i % 2) * 0.22]} c={c} />
              </group>
            );
          })}
        </group>
      ))}
      {/* festoni across the alley */}
      {[-4.5, -8.5, -12].map((z, k) => Array.from({length: 11}, (_, i) => {
        const u = i / 10;
        return <Glow key={`${k}-${i}`} p={[-3 + u * 6, 5.6 - Math.sin(u * Math.PI) * 0.55, z]} s={0.5} c={i % 3 ? [255, 214, 140] : [255, 170, 120]} />;
      }))}
      <Dust box={[-3, 3, 0.3, 5.5, -14, 5]} count={120} size={0.045} vel={[0.01, 0.025, 0.01]} seed={41} />
    </group>
  );
};

/* ===================== registry ===================== */
export interface EnvDef {
  C: React.FC;
  bg: string;
  fog: [string, number, number];
  grade: Partial<Grade>;
  light: LightFx;
  tint: string;
}
export const ENVS = {
  cafeteria: {
    C: Cafeteria, bg: '#40436a', fog: ['#4a4e78', 14, 46],
    grade: {tint: [0.99, 0.96, 1.02] as [number, number, number], vignette: 0.66, exposure: 0.46, contrast: 1.14, saturation: 0.95},
    light: {rim: 0.55, shade: '#14143a', shadeAmt: 0.22, lightDir: -1},
    tint: '#ffffff',
  },
  hallway: {
    C: Hallway, bg: '#3a3d62', fog: ['#454873', 8, 30],
    grade: {tint: [1.0, 0.96, 1.03] as [number, number, number], vignette: 0.66, exposure: 0.52, contrast: 1.12, saturation: 0.95},
    light: {rim: 0.6, shade: '#1a1a42', shadeAmt: 0.3, lightDir: 1},
    tint: '#f2eeff',
  },
  bus: {
    C: Bus, bg: '#262a52', fog: ['#2c315c', 6, 24],
    grade: {tint: [0.92, 0.95, 1.04] as [number, number, number], vignette: 0.7, bloom: 0.7, exposure: 1.08, saturation: 0.6},
    light: {rim: 0.5, shade: '#0c1038', shadeAmt: 0.4, lightDir: -1},
    tint: '#d9dcff',
  },
  stage: {
    C: StageVoid, bg: '#1b161d', fog: ['#211a24', 6, 22],
    grade: {tint: [1.0, 0.94, 0.9] as [number, number, number], lift: [0.02, 0.012, 0.012] as [number, number, number], vignette: 0.75, bloom: 0.7},
    light: {rim: 0.45, shade: '#1c1220', shadeAmt: 0.45, lightDir: 0},
    tint: '#ffe9d0',
  },
  /* v5 Italian sets (palette stays inside the reference band: dim violet dusk key + warm amber accents) */
  caffe: {
    C: Caffe, bg: '#41355a', fog: ['#4a3d66', 8, 26],
    grade: {tint: [1.01, 0.96, 1.0] as [number, number, number], vignette: 0.64, exposure: 0.74, contrast: 1.1, saturation: 0.92, bloom: 0.62},
    light: {rim: 0.58, shade: '#1a1238', shadeAmt: 0.26, lightDir: 1},
    tint: '#fff2e4',
  },
  piazza: {
    C: Piazza, bg: '#4a4478', fog: ['#524a82', 10, 40],
    grade: {tint: [0.98, 0.96, 1.03] as [number, number, number], vignette: 0.66, exposure: 0.74, contrast: 1.1, saturation: 0.9, bloom: 0.7},
    light: {rim: 0.6, shade: '#14143a', shadeAmt: 0.28, lightDir: -1},
    tint: '#f6f0ff',
  },
  /* v6 Italian alley */
  vicolo: {
    C: Vicolo, bg: '#4a4070', fog: ['#524a82', 9, 36],
    grade: {tint: [1.0, 0.96, 1.02] as [number, number, number], vignette: 0.66, exposure: 0.76, contrast: 1.1, saturation: 0.9, bloom: 0.68},
    light: {rim: 0.6, shade: '#14143a', shadeAmt: 0.28, lightDir: -1},
    tint: '#f6f0ff',
  },
  /* v7 Italian sets */
  trattoria: {
    C: Trattoria, bg: '#3e2f44', fog: ['#4a3548', 9, 28],
    grade: {tint: [1.01, 0.96, 1.0] as [number, number, number], vignette: 0.66, exposure: 0.78, contrast: 1.1, saturation: 0.88, bloom: 0.66},
    light: {rim: 0.58, shade: '#241238', shadeAmt: 0.28, lightDir: 1},
    tint: '#fff0e0',
  },
  mercato: {
    C: Mercato, bg: '#4a4070', fog: ['#524a82', 10, 38],
    grade: {tint: [1.0, 0.96, 1.02] as [number, number, number], vignette: 0.66, exposure: 0.76, contrast: 1.1, saturation: 0.86, bloom: 0.68},
    light: {rim: 0.6, shade: '#14143a', shadeAmt: 0.28, lightDir: -1},
    tint: '#f6f0ff',
  },
  /* v8 Italian sets */
  canale: {
    C: Canale, bg: '#4a4478', fog: ['#524a82', 10, 40],
    grade: {tint: [0.98, 0.96, 1.04] as [number, number, number], vignette: 0.68, exposure: 0.8, contrast: 1.1, saturation: 0.88, bloom: 0.72},
    light: {rim: 0.6, shade: '#14143a', shadeAmt: 0.28, lightDir: -1},
    tint: '#f2eeff',
  },
  gelateria: {
    C: Gelateria, bg: '#4a3a5c', fog: ['#4e3e62', 9, 28],
    grade: {tint: [1.01, 0.96, 1.01] as [number, number, number], vignette: 0.64, exposure: 0.56, contrast: 1.12, saturation: 0.74, bloom: 0.6},
    light: {rim: 0.58, shade: '#2a1a3a', shadeAmt: 0.26, lightDir: 1},
    tint: '#fff1ea',
  },
  pizzeria: {
    C: Pizzeria, bg: '#3a2a40', fog: ['#46334a', 9, 26],
    grade: {tint: [1.02, 0.95, 0.98] as [number, number, number], vignette: 0.68, exposure: 0.78, contrast: 1.12, saturation: 0.66, bloom: 0.62},
    light: {rim: 0.55, shade: '#241238', shadeAmt: 0.3, lightDir: 1},
    tint: '#ffe8d8',
  },
  /* v11 Italian set: rooftop terrace at golden dusk */
  terrazza: {
    C: Terrazza, bg: '#5a4478', fog: ['#6a4f86', 22, 120],
    grade: {tint: [1.03, 0.96, 1.0] as [number, number, number], vignette: 0.66, exposure: 0.7, contrast: 1.1, saturation: 0.88, bloom: 0.72},
    light: {rim: 0.62, shade: '#2a1a46', shadeAmt: 0.3, lightDir: -1},
    tint: '#ffe6cf',
  },
  /* v12 Italian set: seaside promenade at blue hour (lighthouse beam, boats, moon path) */
  lungomare: {
    C: Lungomare, bg: '#2a3070', fog: ['#343c82', 24, 110],
    grade: {tint: [0.98, 0.97, 1.04] as [number, number, number], vignette: 0.66, exposure: 0.74, contrast: 1.1, saturation: 0.86, bloom: 0.72},
    light: {rim: 0.6, shade: '#141a46', shadeAmt: 0.3, lightDir: -1},
    tint: '#eaf0ff',
  },
  /* v13 Italian set: candle-lit wine cellar (brick vault, racks, barrels, counter) */
  enoteca: {
    C: Enoteca, bg: '#2a1a26', fog: ['#3a2434', 12, 46],
    grade: {tint: [1.04, 0.97, 0.96] as [number, number, number], vignette: 0.7, exposure: 0.88, contrast: 1.08, saturation: 0.7, bloom: 0.78}, // v14: sat 0.86 -> 0.70 (v13 close-up measured S 0.40, gate max 0.38)
    light: {rim: 0.6, shade: '#2a1230', shadeAmt: 0.3, lightDir: 1},
    tint: '#ffe2c4',
  },
  /* v14 Italian set: nonna's home kitchen (first HOME set + first daylight window key) */
  cucina: {
    C: Cucina, bg: '#5a4234', fog: ['#6a5040', 14, 50],
    grade: {tint: [1.03, 0.99, 0.97] as [number, number, number], vignette: 0.76, exposure: 0.6, contrast: 1.1, saturation: 0.62, bloom: 0.6}, // v14: first cut (exp 1.0 / sat 0.9) FAILED the palette gate: V 0.60-0.67 vs film <= 0.53
    light: {rim: 0.55, shade: '#4a2a30', shadeAmt: 0.26, lightDir: 1},
    tint: '#ffe8c8',
  },
  /* v15 Italian set: opera-house stage — spotlight cones, velvet curtains, dust (the film's poster shot) */
  palco: {
    C: Palcoscenico, bg: '#1c0f16', fog: ['#2a1620', 12, 50],
    grade: {tint: [1.03, 0.97, 0.97] as [number, number, number], vignette: 0.74, exposure: 0.92, contrast: 1.1, saturation: 0.72, bloom: 0.85},
    light: {rim: 0.62, shade: '#2a1030', shadeAmt: 0.3, lightDir: 1},
    tint: '#ffe6cc',
  },
  stazione: {
    C: Stazione, bg: '#4a4478', fog: ['#524a82', 9, 40],
    grade: {tint: [0.98, 0.96, 1.03] as [number, number, number], vignette: 0.68, exposure: 0.76, contrast: 1.1, saturation: 0.84, bloom: 0.7},
    light: {rim: 0.6, shade: '#14143a', shadeAmt: 0.3, lightDir: 1},
    tint: '#f2eeff',
  },
  /* episode sets: Nico 7 giorni (liceo, casa, party) */
  liceo_aula: {
    C: LiceoAula, bg: '#5a5f80', fog: ['#666b8c', 14, 44],
    grade: {tint: [0.97, 0.97, 1.05] as [number, number, number], vignette: 0.68, exposure: 0.36, contrast: 1.1, saturation: 1.1}, // v19: cold violet-grey dusk (was warm tint + sat 1.5)
    light: {rim: 0.5, shade: '#14143a', shadeAmt: 0.26, lightDir: -1},
    tint: '#f0eeff',
  },
  liceo_corridor: {
    C: LiceoCorridoio, bg: '#4c5072', fog: ['#575b80', 8, 30],
    grade: {tint: [0.97, 0.97, 1.05] as [number, number, number], vignette: 0.68, exposure: 0.43, contrast: 1.12, saturation: 1.1},
    light: {rim: 0.5, shade: '#14143a', shadeAmt: 0.3, lightDir: -1},
    tint: '#eceeff',
  },
  camera_nico: {
    C: CameraNico, bg: '#26294a', fog: ['#2c3055', 6, 20],
    grade: {tint: [0.99, 0.97, 1.04] as [number, number, number], vignette: 0.72, exposure: 1.7, contrast: 1.06, saturation: 0.6, bloom: 0.5},
    light: {rim: 0.5, shade: '#0c1038', shadeAmt: 0.36, lightDir: 1},
    tint: '#d4dbff',
  },
  bagno_nico: {
    C: BagnoNico, bg: '#3a4258', fog: ['#444c64', 6, 22],
    grade: {tint: [0.98, 0.99, 1.03] as [number, number, number], vignette: 0.7, exposure: 0.55, contrast: 1.1, saturation: 1.2},
    light: {rim: 0.4, shade: '#10162e', shadeAmt: 0.3, lightDir: 1},
    tint: '#e6efff',
  },
  casa_matteo_party: {
    C: CasaMatteo, bg: '#2c2145', fog: ['#34284f', 9, 34],
    grade: {tint: [1.02, 0.97, 1.02] as [number, number, number], vignette: 0.72, exposure: 0.74, contrast: 1.1, saturation: 0.8, bloom: 0.5},
    light: {rim: 0.6, shade: '#1a1238', shadeAmt: 0.32, lightDir: 1},
    tint: '#ffe4c8',
  },
  /* v19: insert table (top-down objects) + the whole-school stadium */
  insert_desk: {
    C: InsertDesk, bg: '#1c1c34', fog: ['#1c1c34', 3, 9],
    grade: {tint: [0.97, 0.97, 1.04] as [number, number, number], vignette: 0.7, exposure: 0.95, contrast: 1.1, saturation: 0.95, bloom: 0.6},
    light: {rim: 0.3, shade: '#10122e', shadeAmt: 0.3, lightDir: 1},
    tint: '#e6e8ff',
  },
  stadio: {
    C: StadioSet, bg: '#1a1c3c', fog: ['#1f2246', 20, 60],
    grade: {tint: [0.97, 0.97, 1.05] as [number, number, number], vignette: 0.7, exposure: 1.0, contrast: 1.08, saturation: 0.9, bloom: 0.8},
    light: {rim: 0.3, shade: '#10122e', shadeAmt: 0.3, lightDir: 1},
    tint: '#e6e8ff',
  },
} satisfies Record<string, EnvDef>;
export type EnvName = keyof typeof ENVS;
export const mergeGrade = (g?: Partial<Grade>): Grade => ({...DEFAULT_GRADE, ...(g ?? {})});
