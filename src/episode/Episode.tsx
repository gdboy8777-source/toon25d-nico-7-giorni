import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Stage, ShotSpec} from '../style/Stage';
import {AgeStamp, Caption, NotebookInsert, SourceTag, Title} from '../style/Overlays';
import {compileEpisode} from './recipes';
import {PhoneScreen, PhoneVideoFrame} from './screens';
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
              <NotebookInsert lines={b.insert.lines} dur={d / fps} bar={ch.letterbox} overlay={overlayFor(b, ch, captions, i)} />
            ) : (
              <Stage shot={{...shots[i], tod: b.tod, dur: d / fps, bar: ch.letterbox, numerals: ch.numerals, overlay: overlayFor(b, ch, captions, i)} as ShotSpec} />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
