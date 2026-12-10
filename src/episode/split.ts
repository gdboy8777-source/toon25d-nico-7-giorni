import type {Beat, Framing} from './types';

/**
 * v9 SHOT LAW: no shot may last longer than channel.grammar.maxShot (5 s). The art director asked for "nothing boring":
 * a narration phrase longer than that is cut into several shots with a DIFFERENT angle each (close -> over-the-shoulder ->
 * reverse close-up on the listener -> two-shot ...), cut on word boundaries, and the camera move kind never repeats (recipes.camKind).
 *
 * Pure function of the storyboard -> same frames every render. Authored beats stay untouched on disk.
 */
export const SHOT_TARGET_MARGIN = 0.2; // pieces are <= maxShot - margin, so frame rounding can never push a shot over the limit

const NEXT_FRAMING: Record<Framing, Framing[]> = {
  close: ['ots', 'close', 'two'],
  ots: ['close', 'two', 'ots'],
  two: ['close', 'ots', 'two'],
  wide: ['two', 'close', 'wide'],
  orbs: ['wide', 'close', 'orbs'],
  insert: ['insert', 'insert', 'insert'],
};

function splitWords(text: string | undefined, n: number): Array<string | undefined> {
  if (!text) return Array(n).fill(undefined);
  const w = text.split(/\s+/).filter(Boolean);
  if (w.length < n) return [text, ...Array(n - 1).fill(undefined)];
  // prefer to cut after a comma / full stop near the proportional position
  const cuts: number[] = [];
  for (let k = 1; k < n; k++) {
    const ideal = Math.round((w.length * k) / n);
    let best = ideal, bd = 99;
    for (let i = Math.max(1, ideal - 3); i <= Math.min(w.length - 1, ideal + 3); i++) {
      const d = Math.abs(i - ideal) + (/[,;:.!?…]$/.test(w[i - 1]) ? -1.5 : 0);
      if (d < bd) { bd = d; best = i; }
    }
    cuts.push(Math.max((cuts[k - 2] ?? 0) + 1, best));
  }
  const out: string[] = [];
  let a = 0;
  [...cuts, w.length].forEach((c) => { out.push(w.slice(a, c).join(' ')); a = c; });
  return out;
}

export function splitBeats(beats: Beat[], maxShot = 5): Beat[] {
  const limit = Math.max(1.5, maxShot - SHOT_TARGET_MARGIN);
  const out: Beat[] = [];
  beats.forEach((b, bi) => {
    const dur = b.end - b.start;
    if (!(dur > maxShot - SHOT_TARGET_MARGIN * 0.5)) { out.push(b); return; }
    const n = Math.ceil(dur / limit);
    const len = dur / n;
    const words = splitWords(b.text, n);
    const caps = splitWords(b.caption, n);
    const baseSeed = b.seed ?? 100 + bi * 7;
    for (let p = 0; p < n; p++) {
      const start = p === 0 ? b.start : b.start + len * p;
      const end = p === n - 1 ? b.end : b.start + len * (p + 1);
      if (p === 0) { out.push({...b, end, text: words[0], caption: caps[0]}); continue; }
      const two = b.cast.length > 1;
      let framing = NEXT_FRAMING[b.framing][(p - 1) % 3];
      if (!two && (framing === 'ots' || framing === 'two')) framing = 'close';
      // shot / reverse-shot: odd pieces cut to the other person (the listener's reaction), the speaker flag follows the actor
      const swap = two && b.framing !== 'insert' && p % 2 === 1;
      const cast = swap ? [b.cast[1], b.cast[0], ...b.cast.slice(2)] : b.cast;
      const speaker = b.speaker === undefined ? undefined : swap && b.speaker < 2 ? ((1 - b.speaker) as 0 | 1) : b.speaker;
      const off = len * p;
      const bump = (v: Beat['orb']) => (typeof v === 'number' ? v + off : v);
      out.push({
        start, end,
        env: b.env, framing, cast, speaker,
        text: words[p], caption: caps[p],
        // swapped: the new subject is the former partner (emo2) and the former subject becomes the partner; otherwise unchanged
        emo: swap ? (b.emo2 ?? b.emo) : b.emo, emo2: swap ? b.emo : b.emo2, face: undefined,
        // listener cut-away: when we swap to the other person they REACT
        react: swap ? (b.react2 ?? 'nod') : undefined,
        gaze: p % 2 ? 'partner' : undefined,
        orb: bump(b.orb), orb2: bump(b.orb2),
        insert: b.insert,
        // v19: split pieces keep the beat's move but never repeat its camera variant
        motion: b.motion, cv: b.cv ? (['low', 'std', 'high', 'ots', 'locked', 'xcu'] as const)[(baseSeed + p) % 6] : undefined,
        side: p % 2 ? ((b.side ?? 1) * -1 as 1 | -1) : b.side,
        seed: baseSeed + p * 13,
      });
    }
  });
  return out;
}
