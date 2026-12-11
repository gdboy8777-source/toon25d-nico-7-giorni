import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Stage, ShotSpec} from '../style/Stage';
import {AgeStamp, Caption, NotebookInsert, SourceTag, Title} from '../style/Overlays';
import {compileEpisode} from './recipes';
import {PhoneScreen, PhoneVideoFrame} from './screens';
import {InsertObject, INSERT_TOPDOWN} from '../style/envs/inserts';
import {splitBeats} from './split';
import {Sfx, audioMix} from './sfx';
import {resolveOrbs, validateStoryboard} from './validate';
import {channelOf} from '../channel';
import type {Channel} from '../channel';
import type {Beat, Storyboard} from './types';

/** default; real value = storyboard.fps ?? channel.fps — use `epFps(sb)` */
export const EP_FPS = 30;
export const epFps = (sb: Storyboard) => sb.fps ?? channelOf(sb.channel).fps ?? EP_FPS;

/** Frame boundaries come from ABSOLUTE rounded times, so cuts never drift off the narration. */
export function timeline(sb: Storyboard, fps = epFps(sb)) {
  // v9: a shot never lasts more than channel.grammar.maxShot (5 s) — long phrases are cut into several angles (see split.ts)
  const bs = splitBeats(sb.beats, channelOf(sb.channel).grammar.maxShot);
  const t0 = bs[0]?.start ?? 0;
  const frames = bs.map((b) => Math.round((b.start - t0) * fps));
  const end = Math.round(((bs[bs.length - 1]?.end ?? 0) - t0) * fps);
  return {from: frames, dur: frames.map((f, i) => (i + 1 < frames.length ? frames[i + 1] : end) - f), total: end};
}

/** v19 P0-4: an insert is an OBJECT in a 3-D world (hands + phone / notebook / watch / case / board / window), shot top-down or frontal, mostly locked-off. */
function insertShot(b: Beat, dur: number, bar: number, overlay: React.ReactNode): ShotSpec {
  const ins = b.insert!, top = INSERT_TOPDOWN.includes(ins.kind);
  // v21 A1: one fixed lens for every object put the phone/watch TINY in an empty desk (f0534/f6580/f8208/f12671/f18742). Per-kind
  // distance/lens now frames each object at 70-85% of the frame height (the classic object-insert size). Notebook keeps the wide
  // top-down (it is 38 cm long); the board moves in tight (A3) so its title and bars are actually readable.
  const TOP_CAM: Record<string, {y: number; fov: number}> = {
    phone: {y: 0.46, fov: 26}, watch: {y: 0.5, fov: 26}, case: {y: 0.66, fov: 30}, notebook: {y: 0.72, fov: 34}, writing: {y: 0.72, fov: 34},
  };
  const tc = TOP_CAM[ins.kind] ?? {y: 0.6, fov: 30};
  const a = top ? {pos: [0.0, tc.y, 0.1] as [number, number, number], look: [0, 0.02, 0] as [number, number, number], fov: tc.fov}
    : ins.kind === 'board'
      ? {pos: [0, 0.5, 1.02] as [number, number, number], look: [0, 0.5, -0.4] as [number, number, number], fov: 30}
      : {pos: [0, 0.52, 1.25] as [number, number, number], look: [0, 0.5, -0.4] as [number, number, number], fov: 34};
  const hold = b.motion === 'hold';
  const f = top ? [0, -0.1, -0.011] : [0, 0, 0.1];
  void f;
  const bK = hold ? undefined : {...a, pos: [a.pos[0], a.pos[1] - (top ? Math.min(0.1, a.pos[1] * 0.14) : 0.0), a.pos[2] - (top ? 0.0 : 0.25)] as [number, number, number]};
  return {
    env: 'insert_desk' as ShotSpec['env'], dur, bar, tod: b.tod === 'day' ? undefined : b.tod,
    cam: {a, b: bK, ease: 'inOut', lead: 0.3, handheld: hold ? 0.05 : 0.15, dof: top ? 5 : 3, focus: [{t: 0, p: top ? [0, 0.03, 0] : [0, 0.5, -0.4]}], seed: b.seed},
    extras: <InsertObject kind={ins.kind} lines={ins.lines} pose={ins.pose} />, overlay,
  } as ShotSpec;
}

function overlayFor(b: Beat, ch: Channel, captions: boolean, idx: number): React.ReactNode {
  const parts: React.ReactNode[] = [];
  if (b.phone) parts.push(<PhoneVideoFrame key="pv" bar={ch.letterbox} />);
  if (b.screen) parts.push(<PhoneScreen key="scr" screen={b.screen} side={(b.side ?? (idx % 2 ? 1 : -1)) as 1 | -1} /* v18: SAME formula as recipes.compileShot — the old `?? 1` put the phone on top of the hero's face on every even beat */ bar={ch.letterbox} />);
  if (b.tag) parts.push(<SourceTag key="tag" text={b.tag} start={4} />);
  // v6: when the same beat carries an orb timer the stamp drops to the lower third (v5: stamp and orb label overlapped in close shots)
  if (b.stamp) parts.push(<AgeStamp key="stamp" y={b.stamp.y} m={b.stamp.m} d={b.stamp.d} left={b.orb != null || b.orb2 != null ? '80%' : '50%'} top={b.orb != null || b.orb2 != null ? '13%' : '12%'} size={44} start={4} lang={ch.lang} numerals={ch.numerals} />);
  if (b.title) parts.push(<Title key="title" words={b.title.words} hi={b.title.hi} start={6} top="46%" size={44} />);
  if (captions && b.caption) parts.push(<Caption key="cap" text={b.caption} start={2} lang={ch.lang} />);
  return parts.length ? <>{parts}</> : undefined;
}

export const Episode: React.FC<{sb: Storyboard}> = ({sb}) => {
  const ch = channelOf(sb.channel);
  const fps = epFps(sb);
  const tl = useMemo(() => timeline(sb, fps), [sb, fps]);
  const issues = useMemo(() => validateStoryboard(sb), [sb]);
  const errors = issues.filter((i) => i.sev === 'error');
  // fail LOUDLY with the beat number instead of crashing inside WebGL (audit v4 B3)
  if (errors.length) throw new Error('Storyboard invalid:\n' + errors.map((e) => `  beat ${e.beat ?? '-'}: ${e.msg}`).join('\n'));
  const beats = useMemo(() => resolveOrbs(splitBeats(sb.beats, ch.grammar.maxShot)), [sb, ch]);
  const captions = sb.captions ?? ch.captions;
  const shots = useMemo(() => compileEpisode(beats, ch), [beats, ch]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sfx beats={beats} shots={shots} from={tl.from} fps={fps} ch={ch} hasNarration={!!sb.audio} />
      {sb.audio ? <Audio src={staticFile(sb.audio)} volume={audioMix(ch, true).narration} startFrom={Math.round((sb.beats[0]?.start ?? 0) * fps)} /> : null}
      {beats.map((b, i) => {
        const d = Math.max(1, tl.dur[i]);
        return (
          <Sequence key={i} from={tl.from[i]} durationInFrames={d}>
            {b.framing === 'insert' && b.insert ? (
              <Stage shot={insertShot(b, d / fps, ch.letterbox, overlayFor(b, ch, captions, i))} />
            ) : (
              <Stage shot={{...shots[i], tod: b.tod, dur: d / fps, bar: ch.letterbox, numerals: ch.numerals, overlay: overlayFor(b, ch, captions, i)} as ShotSpec} />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
