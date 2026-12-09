/**
 * v15 Italian set: PALCOSCENICO — an opera-house stage seen from the stage floor, looking upstage.
 * Why: the reference film's most iconic "poster" shot is one person in a SPOTLIGHT CONE with dust in the air and a soft floor pool (ref t≈420 s).
 * None of the 13 earlier sets could stage that. This set is built for it: velvet curtains with folds + gold fringe, three real shaft spotlights with
 * floor pools, hanging light battens, a grand piano, prop crates, a ghost-light on a pole, a sandbag on a rope (that swings), and the cool slit of
 * a back-door light between the curtains. Italian culture: opera / teatro. Rules as italy2..7: metres, floor y = 0, camera at +z looking toward -z.
 * Stage x in [-5.4, 5.4], z in [-6.6, 5.6], fly height 4.2.
 */
import React from 'react';
import * as THREE from 'three';
import {Dust, Shaft, GlowPlane} from '../fx';
import {canvasTex} from '../textures';
import {useStage} from '../stageCtx';
import {Bx, Pl, Cy, Sp, Gl, Bulb} from './italy2';

type V = [number, number, number];
const FLOOR: V = [-Math.PI / 2, 0, 0];

/** velvet: vertical folds (light/dark bands with soft falloff) + a gold fringe line at the bottom */
const velvetTex = (key: string, base: [number, number, number], folds: number) =>
  canvasTex(key, 512, 256, (ctx, w, h) => {
    for (let x = 0; x < w; x++) {
      const u = (x / w) * folds * Math.PI * 2;
      const l = 0.62 + 0.38 * Math.sin(u) * Math.sin(u * 0.5 + 0.7);
      ctx.fillStyle = `rgb(${Math.round(base[0] * l)},${Math.round(base[1] * l)},${Math.round(base[2] * l)})`;
      ctx.fillRect(x, 0, 1, h);
    }
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d6a845'; ctx.fillRect(0, h - 14, w, 6);
    for (let x = 4; x < w; x += 10) { ctx.fillRect(x, h - 8, 3, 8); }
  }, {srgb: true});

const Lamp: React.FC<{p: V}> = ({p}) => (
  <group position={p}>
    <Cy p={[0, 0, 0]} r={[0.13, 0.18]} h={0.34} c="#1a1620" seg={10} rot={[0.5, 0, 0]} />
    <Gl p={[0, -0.12, 0.08]} s={0.9} c={[255, 220, 160]} />
  </group>
);

export const Palcoscenico: React.FC = () => {
  const {t} = useStage();
  const boards = canvasTex('palco-floor', 512, 512, (ctx, w, h) => {
    for (let i = 0; i < 16; i++) {
      const v = 20 + ((i * 7) % 5) * 5;
      ctx.fillStyle = `rgb(${120 + v},${80 + v * 0.8},${52 + v * 0.5})`; ctx.fillRect(i * 32, 0, 32, h);
      ctx.fillStyle = 'rgba(30,18,10,0.55)'; ctx.fillRect(i * 32, 0, 2, h);
    }
    for (let k = 0; k < 28; k++) { ctx.fillStyle = 'rgba(30,18,10,0.35)'; ctx.fillRect(((k * 37) % 16) * 32 + 3, (k * 83) % h, 28, 2); } // butt joints
    ctx.fillStyle = 'rgba(240,235,200,0.5)'; ctx.fillRect(w / 2 - 20, 40, 40, 4); ctx.fillRect(w / 2 - 2, 20, 4, 40); // spike-tape mark
  }, {srgb: true});
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping; boards.repeat.set(3, 4);
  const back = velvetTex('palco-back', [150, 30, 44], 9);
  const side = velvetTex('palco-side', [130, 26, 40], 5);
  const swing = Math.sin(t * 0.9) * 0.06;
  const spots: Array<[number, number, number]> = [[-2.0, -2.6, 0.2], [0.6, -2.2, 0.35], [2.7, -3.0, 0.2]];
  return (
    <group>
      {/* dim ambient + three warm spots + a cool back-door kicker: key from ABOVE like a theatre, not a room bulb */}
      <hemisphereLight args={['#c8a9a0', '#3a1a24', 0.85]} />
      {spots.map(([x, z], i) => <pointLight key={i} position={[x, 3.6, z + 0.6]} color="#ffdca6" intensity={26} distance={10} decay={2} />)}
      <pointLight position={[0, 1.8, -5.6]} color="#9fc4ff" intensity={8} distance={7} decay={2} />
      <pointLight position={[0, 2.2, 3.6]} color="#ffb88a" intensity={5} distance={9} decay={2} />
      {/* floor, back curtain (with a lit slit), side legs, valance */}
      <Pl p={[0, 0, -0.5]} s={[10.8, 12.4]} rot={FLOOR} map={boards} />
      <Pl p={[-1.6, 1.9, -6.5]} s={[4.6, 4.2]} map={back} />
      <Pl p={[1.6, 1.9, -6.5]} s={[4.6, 4.2]} map={back} />
      <Pl p={[0, 1.9, -6.62]} s={[1.2, 4.2]} c="#cfe2ff" unlit mul={1.1} />
      <Gl p={[0, 1.5, -6.3]} s={2.2} c={[170, 200, 255]} />
      <Pl p={[-5.3, 1.9, -2.0]} s={[9.2, 4.2]} rot={[0, Math.PI / 2, 0]} map={side} />
      <Pl p={[5.3, 1.9, -2.0]} s={[9.2, 4.2]} rot={[0, -Math.PI / 2, 0]} map={side} />
      <Bx p={[0, 3.55, -6.3]} s={[10.8, 0.5, 0.2]} c="#7a1626" map={back} />
      {/* hanging light battens with real bulbs */}
      {[-2.6, 0.4].map((z) => (
        <group key={z}>
          <Bx p={[0, 3.7, z]} s={[9.6, 0.1, 0.1]} c="#16121c" />
          {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => <Bulb key={x} p={[x, 3.55, z]} s={0.05} glow={0.55} />)}
        </group>
      ))}
      {/* the three followspots: shaft + floor pool */}
      {spots.map(([x, z, o], i) => (
        <group key={i}>
          <Lamp p={[x, 3.9, z + 1.2]} />
          <Shaft from={[x, 3.85, z + 1.1]} to={[x, 0.02, z]} r0={0.12} r1={1.25} opacity={0.2 + o * 0.15} color="#ffe6b8" />
          <GlowPlane pos={[x, 0.03, z]} size={[3.0, 1.8]} color="#ffe2b0" opacity={0.48} />
        </group>
      ))}
      {/* grand piano (stage left): body, raised lid, keyboard, legs, stool */}
      <group position={[-3.7, 0, -3.3]} rotation={[0, 0.5, 0]}>
        <Bx p={[0, 0.95, 0]} s={[2.4, 0.22, 1.45]} c="#14111a" />
        <Bx p={[0.1, 1.38, -0.5]} s={[2.0, 0.05, 1.0]} c="#1b1722" rot={[0.5, 0, 0]} />
        <Bx p={[-1.12, 0.84, 0.1]} s={[0.12, 0.08, 1.2]} c="#efe9dc" />
        {[[-1.0, -0.55], [-1.0, 0.55], [0.9, 0.0]].map(([x, z]) => <Cy key={`${x}${z}`} p={[x, 0.45, z]} r={[0.07, 0.05]} h={0.9} c="#14111a" seg={8} />)}
        <Cy p={[-1.7, 0.5, 0.1]} r={[0.26, 0.26]} h={0.1} c="#5a1a24" seg={14} />
        <Cy p={[-1.7, 0.25, 0.1]} r={[0.04, 0.04]} h={0.5} c="#1a1620" seg={6} />
      </group>
      {/* prop crates + a plaster bust (stage right) */}
      <group position={[3.9, 0, -4.3]}>
        <Bx p={[0, 0.3, 0]} s={[1.0, 0.6, 0.8]} c="#8a6a44" />
        <Bx p={[0.1, 0.8, 0.05]} s={[0.8, 0.4, 0.7]} c="#9a7a50" rot={[0, 0.2, 0]} />
        <Bx p={[-1.0, 0.25, 0.5]} s={[0.7, 0.5, 0.6]} c="#7a5a3a" rot={[0, -0.3, 0]} />
        <Cy p={[0.15, 1.12, 0.05]} r={[0.1, 0.12]} h={0.28} c="#ece4d6" seg={10} />
        <Sp p={[0.15, 1.38, 0.05]} s={[0.12, 0.15, 0.12]} c="#ece4d6" />
      </group>
      {/* ghost light: the single bare bulb theatres leave on overnight */}
      <group position={[2.3, 0, -0.4]}>
        <Cy p={[0, 0.8, 0]} r={[0.02, 0.03]} h={1.6} c="#1a1620" seg={6} />
        <Cy p={[0, 0.02, 0]} r={[0.2, 0.2]} h={0.04} c="#1a1620" seg={12} />
        <Bulb p={[0, 1.68, 0]} s={0.07} glow={0.8} />
      </group>
      {/* a sandbag on a rope — swings, because nothing alive is static */}
      <group position={[-1.1, 4.0, -4.8]} rotation={[swing, 0, swing * 0.6]}>
        <Cy p={[0, -0.9, 0]} r={[0.01, 0.01]} h={1.8} c="#2a2018" seg={4} />
        <Sp p={[0, -1.95, 0]} s={[0.2, 0.26, 0.2]} c="#b89a66" />
      </group>
      {/* dust turning in the beams: the film's poster shot has it in every frame */}
      <Dust box={[-4, 4, 0.2, 3.6, -5, 3]} count={130} size={0.028} vel={[0.008, -0.004, 0.003]} seed={15} color="#fff0d0" opacity={0.85} />
    </group>
  );
};
