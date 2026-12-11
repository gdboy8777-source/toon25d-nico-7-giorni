import React, {useMemo} from 'react';
import {Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {Beat} from './types';
import type {CompiledShot} from './recipes';
import {camKind} from './recipes';
import {inferEmotion} from '../perform/acting';
import {EMOTION_FACE} from '../perform/acting';
import type {Channel} from '../channel';

/**
 * v9 SFX LAYER. The art director's rule: sound effects follow the script / narration / scene and must be
 * "very low, 10x quieter than the narration — never annoying or disturbing".
 *  - narration plays at channel.audio.narration (1.0); every SFX / ambience plays at <= 0.1 of that. `planSfx` clamps it.
 *  - when a narration track exists the SFX are ducked another 30 %.
 *  - sparse: an emotion sting only on the first shot where that feeling starts; a whoosh only on a scene change / crash zoom / whip;
 *    footsteps only when a principal actually walks; one soft ambience bed per set (looped, faded in/out at every cut of set).
 */
export type SfxName = 'whoosh' | 'pop' | 'tick' | 'paper' | 'ding' | 'boing' | 'heart' | 'sad' | 'zap' | 'tension' | 'dizzy' | 'evil' | 'sparkle' | 'step' | 'kiss';
export interface SfxEvent {frame: number; name: SfxName; vol: number; durFrames: number}
export interface AmbBed {from: number; dur: number; file: string}

const AMBIENCE: Record<string, string> = {
  cafeteria: 'room', hallway: 'room', bus: 'hum', stage: 'room', caffe: 'cafe', piazza: 'piazza', vicolo: 'street', trattoria: 'cafe',
  mercato: 'piazza', canale: 'water', gelateria: 'cafe', pizzeria: 'cafe', stazione: 'hall', terrazza: 'piazza', lungomare: 'water', enoteca: 'cafe', cucina: 'cafe', palco: 'hall',
};
const STING: Partial<Record<string, SfxName>> = {
  awe: 'ding', excited: 'sparkle', proud: 'sparkle', relieved: 'sparkle', dreamy: 'sparkle', giggle: 'sparkle', yum: 'sparkle',
  surprised: 'boing', gasp: 'boing', cheeky: 'boing', stunned: 'boing', confused: 'boing',
  love: 'heart', kiss: 'kiss', sad: 'sad', cry: 'sad', sob: 'sad', gloom: 'sad', puppy: 'sad',
  angry: 'zap', rage: 'zap', shout: 'zap', terrified: 'tension', nervous: 'tension', dizzy: 'dizzy', scheming: 'evil', evil: 'evil',
  panic: 'tension', starstruck: 'sparkle', blissful: 'sparkle', heroic: 'ding', mischief: 'evil', cringe: 'boing', flirty: 'heart', offended: 'boing', tipsy: 'dizzy',
  chefkiss: 'sparkle', triumphant: 'ding', ecstatic: 'sparkle', scandalized: 'boing', sheepish: 'boing',
};
const LEN: Record<SfxName, number> = {whoosh: 0.55, pop: 0.14, tick: 0.05, paper: 0.28, ding: 1.1, boing: 0.55, heart: 0.7, sad: 0.95, zap: 0.55, tension: 1.3, dizzy: 1.05, evil: 1.0, sparkle: 0.7, step: 0.11, kiss: 0.16};

export const audioMix = (ch: Channel, hasNarration: boolean) => {
  const a = ch.audio ?? {narration: 1, sfx: 0.06, ambience: 0.04, music: 0.035};
  const cap = 0.1 * a.narration; // THE LAW: never louder than a tenth of the voice
  const duck = hasNarration ? 0.7 : 1;
  // v24: bg music = CONSTANT music BED (not a ducking layer); loops full video.
  // v24.2 (user: "ektu barao"): narration/10 — a touch louder than the old /16, still 20 dB under the voice.
  return {narration: a.narration, sfx: Math.min(cap, a.sfx) * duck, ambience: Math.min(cap, a.ambience) * duck, music: a.narration / 10};
};

export function planSfx(beats: Beat[], shots: CompiledShot[], from: number[], fps: number, ch: Channel, hasNarration: boolean): {events: SfxEvent[]; beds: AmbBed[]; mix: ReturnType<typeof audioMix>} {
  const mix = audioMix(ch, hasNarration);
  const events: SfxEvent[] = [];
  const beds: AmbBed[] = [];
  const add = (frame: number, name: SfxName, k = 1) => events.push({frame: Math.max(0, Math.round(frame)), name, vol: mix.sfx * k, durFrames: Math.ceil(LEN[name] * fps) + 2});
  let lastEmo: string | undefined;
  let lastAt = -99;
  beats.forEach((b, i) => {
    const f0 = from[i];
    const dur = (i + 1 < beats.length ? from[i + 1] : f0 + Math.round((b.end - b.start) * fps)) - f0;
    // ambience: one bed per run of the same set
    const bed = AMBIENCE[b.env] ?? 'room';
    const last = beds[beds.length - 1];
    if (last && last.file === bed && beats[i - 1]?.env === b.env) last.dur = f0 + dur - last.from;
    else beds.push({from: f0, dur, file: bed});
    // scene change / violent camera move -> whoosh (very soft)
    const kind = camKind(b.seed ?? 100 + i * 7, i);
    if (i > 0 && (b.env !== beats[i - 1].env || b.transition === 'whip')) add(f0 - 3, 'whoosh', 0.9);
    else if (kind === 11 || kind === 15) add(f0 + 1, 'whoosh', 0.55);
    // UI beats
    if (b.stamp) add(f0 + 4, 'pop');
    if (b.title) add(f0 + 6, 'pop', 1.1);
    if (b.tag) add(f0 + 4, 'tick');
    if (b.framing === 'insert') add(f0 + 1, 'paper', 1.2);
    // emotion sting: only when the feeling CHANGES, and never closer than 0.9 s to the previous sting
    const emo = b.emo ?? (b.face ? undefined : inferEmotion(b.text));
    const face = b.face ?? (emo ? EMOTION_FACE[emo] : undefined);
    const sting = (emo && STING[emo]) || (face && STING[face]);
    if (sting && (emo ?? face) !== lastEmo && f0 - lastAt > 0.9 * fps) { add(f0 + Math.round(0.28 * fps), sting, sting === 'tension' || sting === 'zap' ? 0.7 : 1); lastAt = f0; }
    lastEmo = emo ?? face ?? lastEmo;
    // footsteps for principals that really walk
    const walkers = (shots[i]?.actors ?? []).filter((a) => a.walk && b.cast.some((c) => typeof a.look === 'string' && a.look === c));
    if (walkers.length) {
      const w = walkers[0].walk!;
      const t0 = Math.round(w.t0 * fps), t1 = Math.min(dur, Math.round(w.t1 * fps));
      for (let f = t0; f < t1 - 2; f += Math.round(fps * 0.33)) add(f0 + f, 'step', 0.55);
    }
  });
  return {events, beds, mix};
}

export const Sfx: React.FC<{beats: Beat[]; shots: CompiledShot[]; from: number[]; fps: number; ch: Channel; hasNarration: boolean}> = ({beats, shots, from, fps, ch, hasNarration}) => {
  const plan = useMemo(() => planSfx(beats, shots, from, fps, ch, hasNarration), [beats, shots, from, fps, ch, hasNarration]);
  const {durationInFrames: total} = useVideoConfig();
  return (
    <>
      {/* v21 music bed: one gentle 4-chord pad loop under the whole episode (film-critic audit: 687 s of voice with NO melodic support).
          v24: loops the FULL video at exactly narration/16 (user spec) — gentle 1 s in / 1.5 s out so the bed reads as continuous. */}
      <Audio
        src={staticFile('sfx/music_pad.wav')}
        loop
        volume={(f) => plan.mix.music * interpolate(f, [0, 30, Math.max(31, total - 45), Math.max(32, total - 1)], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
      />
      {plan.beds.map((bd, i) => (
        <Sequence key={`b${i}`} from={bd.from} durationInFrames={Math.max(1, bd.dur)} layout="none">
          <Audio
            src={staticFile(`sfx/amb_${bd.file}.wav`)}
            loop
            volume={(f) => plan.mix.ambience * interpolate(f, [0, 12, Math.max(13, bd.dur - 12), Math.max(14, bd.dur)], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
          />
        </Sequence>
      ))}
      {plan.events.map((e, i) => (
        <Sequence key={`e${i}`} from={e.frame} durationInFrames={e.durFrames} layout="none">
          <Audio src={staticFile(`sfx/${e.name}.wav`)} volume={e.vol} />
        </Sequence>
      ))}
    </>
  );
};
