import type {EnvName} from '../style/envs';
import type {Face, Arms} from '../style/characterCanvas';
import type {Emotion, Reaction, Gaze} from '../perform/acting';

/**
 * Storyboard = the ONLY thing you author per video.  One beat = one shot = one narration phrase.
 *
 * Measured law of the reference film (docs/AUDIT_V3.md §2, scripts/narration-law.py):
 *   67-70 % of all picture cuts land within ±0.2 s of a narration phrase boundary (random baseline 14 %),
 *   88 % within ±0.4 s (baseline 34 %).  Median phrase 2.2 s / 7 words  ==  median shot 2.3 s.
 * => beats are timed from the transcript (start/end in narration seconds), never "~4-6 s each".
 */
export type Framing =
  | 'close'  // head & shoulders, eye level, shallow DOF, slow push-in (the film's bread and butter)
  | 'ots'    // over-the-shoulder: blurred foreground head + in-focus subject
  | 'two'    // two-shot, seated / side by side
  | 'wide'   // elevated establishing wide at modest height, crowd + orbs (punctuation, not default)
  | 'orbs'   // crowd with a timer on every head (bokeh)
  | 'insert'; // full-screen prop (notebook, ...) -- see `insert`


export interface Screen {
  kind: 'ad' | 'notif' | 'scan' | 'ask' | 'black' | 'sched' | 'timer' | 'chat' | 'feed' | 'story' | 'meme' | 'comments' | 'ending';
  lines?: string[];
  items?: Array<{me?: boolean; text: string}>;
  from?: number; to?: number; big?: boolean;
}

export interface Beat {
  /** narration seconds (from transcript.tsv). Beats must be contiguous: beat[n].start == beat[n-1].end */
  start: number;
  end: number;
  /** narration phrase (documentation + optional caption) */
  text?: string;
  env: EnvName;
  framing: Framing;
  /** keys of LOOKS; cast[0] is the subject (in focus), cast[1] the partner / foreground */
  cast: string[];
  /** v10 time of day for this beat (default: the set's own dusk look). "Buongiorno" => 'day' */
  tod?: 'day' | 'golden' | 'dusk' | 'night';
  /** explicit face (wins over `emo`) */
  face?: Face;
  /** v4 acting: author the FEELING, the engine does blink / gaze / glance / gesture / expression arc (src/perform/acting.ts) */
  emo?: Emotion;
  emo2?: Emotion;
  /** which cast member talks during this beat (dialog / lip-flap mode). Narration-only films: leave undefined. */
  speaker?: 0 | 1;
  react?: Reaction;
  react2?: Reaction;
  gaze?: Gaze;
  gesture?: Arms;
  /** gold-orb timer in seconds shown above the subject. 'cont' = continue the previous beat's timer (+ its length) */
  orb?: number | 'cont';
  /** extra orb on the partner */
  orb2?: number | 'cont';
  /** running age stamp, e.g. 3y 2m 11d */
  stamp?: {y: number; m: number; d: number};
  /** citation tag, bottom-left (e.g. "University of Kansas, 2016") */
  tag?: string;
  /** in-world kinetic title (dust/pop), words + highlighted indexes */
  title?: {words: string[]; hi?: number[]};
  /** burned-in caption (the reference has NONE; use for Bangla/English subtitles only if you want them) */
  caption?: string;
  insert?: {kind: InsertKind; lines: string[]; /** hand pose for hand-held inserts */ pose?: HandPose};
  /** v19 camera: variant of the close-up recipe (std = the old 3.1 m/27° lens) and the move (hold = locked, handheld <= 0.08) */
  /** v19: number of instanced billboards in the 'stadio' (whole-school) shot */
  stadium?: number;
  cv?: CamVariant;
  motion?: Motion;
  /** hard cut is the default (reference); use 'whip' only for scene transitions */
  transition?: 'cut' | 'whip';
  /** v6: 'push' forces the classic slow push-in; default = deterministic mix (push / pull / truck / rise / dutch drift) */
  cam?: 'push' | 'auto';
  /** camera drift side, +1 / -1; default alternates automatically so consecutive shots are not mirror twins */
  side?: 1 | -1;
  /* ---- episode (nico-7-giorni) extensions: blocking, reverse angle, phone UI ---- */
  pose?: 'sit' | 'stand'; pose2?: 'sit' | 'stand';
  /** absolute floor position override for the subject / partner */
  at?: [number, number]; at2?: [number, number];
  /** reverse angle (camera looks the other way) + yaw (radians) */
  rev?: boolean; yaw?: number;
  /** bathroom: camera on the mirror (foreground back-of-head + matched mirrored reflection); close = tighter lens */
  mirror?: boolean; close?: boolean;
  /** subject walks into the shot; empty = no background people; hold = phone in hand */
  walk?: boolean; empty?: boolean; hold?: boolean; phones?: boolean;
  /** in-world phone UI overlay; phone:'video' = portrait recorded-video window (speaker inside is lip-synced) */
  screen?: Screen; phone?: 'video';
  seed?: number;
}

export type CamVariant = 'std' | 'low' | 'high' | 'ots' | 'profile' | 'xcu' | 'locked' | 'pullout' | 'dutch';
export const CAM_VARIANTS: CamVariant[] = ['std', 'low', 'high', 'ots', 'profile', 'xcu', 'locked', 'pullout', 'dutch'];
export type Motion = 'hold' | 'push' | 'pull' | 'drift';
/** v19 P0-4: object inserts rendered in 3D (src/style/envs/inserts.tsx) */
export type InsertKind = 'notebook' | 'phone' | 'writing' | 'watch' | 'case' | 'board' | 'window';
export type HandPose = 'hold' | 'point' | 'fist' | 'open' | 'relax';
export interface Storyboard {
  title: string;
  /** channel id in channels/*.json (default 'night-toon'); sets language, numerals, letterbox and the lint/palette thresholds */
  channel?: string;
  fps?: number;
  /** file inside public/ (e.g. "audio/narration.mp3"); omit for silent preview */
  audio?: string;
  /** show beat.caption burned-in (default false, like the reference) */
  captions?: boolean;
  beats: Beat[];
}
