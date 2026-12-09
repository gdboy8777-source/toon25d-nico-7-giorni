import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {CW, CH, FACE_NAMES, LOOKS, drawCharacter} from './style/characterCanvas';
import type {Face, CharState, Look} from './style/characterCanvas';

/**
 * v12 FaceLab: every expression of the vocabulary on one contact sheet (frame 0 = faces 0-59, frame 1 = 60-119 ...).
 * An animator reads this sheet first: aliases, clipped FX, eyes that fight each other, props over faces all show up here.
 * Props: `look` (key of LOOKS) so the same sheet can be re-run per character.
 */
const COLS = 8, ROWS = 4, PER = COLS * ROWS;
export const FACELAB_SHEETS = Math.ceil(FACE_NAMES.length / PER);
const Cell: React.FC<{face: Face; look: Look; frame: number}> = ({face, look, frame}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!;
    const st: CharState = {face, lookX: 0, lookY: 0, armsA: 'rest', armsB: 'rest', armsT: 0, talk: false, walk: null, legs: false, tilt: 0, seed: 7, blink: 1, since: 1, t: 1};
    drawCharacter(c, look, st, frame, {rim: 0, shade: '#000', shadeAmt: 0, lightDir: 1}, 1);
  });
  return <canvas ref={ref} width={CW} height={CH} style={{position: 'absolute', left: -(CW * 0.5 - 240) / 2, top: -34, width: CW * 0.5, height: CH * 0.5}} />;
};
export const FaceLab: React.FC<{look?: string}> = ({look = 'longGirl'}) => {
  const f = useCurrentFrame();
  const L = LOOKS[look] ?? Object.values(LOOKS)[0];
  const names = FACE_NAMES.slice(f * PER, f * PER + PER);
  return (
    <AbsoluteFill style={{background: '#8e86a8'}}>
      {names.map((n, i) => (
        <div key={n} style={{position: 'absolute', left: (i % COLS) * 240, top: Math.floor(i / COLS) * 270, width: 240, height: 270, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 0, top: 0, width: 240, height: 236, overflow: 'hidden'}}><Cell face={n} look={L} frame={40} /></div>
          <div style={{position: 'absolute', bottom: 2, width: '100%', textAlign: 'center', font: '700 22px monospace', color: '#fff', textShadow: '0 1px 2px #000'}}>{n}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
