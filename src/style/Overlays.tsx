import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_BN, FONT_DISPLAY, FONT_HAND, FONT_HAND_BN} from './fonts';
import {n2} from './util';
import {num} from '../channel';

const DISPLAY_BN = `${FONT_DISPLAY}, ${FONT_BN}`;

const GOLD = '#ffc83a';

/** Kinetic title: words pop in one by one, highlighted words go gold. */
export const Title: React.FC<{words: string[]; hi?: number[]; start?: number; top?: string; size?: number}> = ({words, hi = [], start = 0, top = '38%', size = 74}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{alignItems: 'center', top, height: 'auto', pointerEvents: 'none'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', gap: size * 0.28, justifyContent: 'center', maxWidth: '78%', fontFamily: DISPLAY_BN, fontWeight: 800, fontSize: size, textTransform: 'uppercase', letterSpacing: words.some((w) => /[\u0980-\u09FF]/.test(w)) ? 0 : '0.03em'}}>
        {words.map((w, i) => {
          const s = spring({frame: f - start - i * 5, fps, config: {damping: 13, stiffness: 160}});
          const hl = hi.includes(i);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block', transform: `translateY(${(1 - s) * 40}px) scale(${0.7 + 0.3 * s})`, opacity: s,
                color: hl ? GOLD : '#fff', WebkitTextStroke: `${size * 0.05}px rgba(20,16,36,0.9)`, paintOrder: 'stroke fill',
                textShadow: hl ? '0 0 30px rgba(255,190,50,0.65)' : '0 6px 24px rgba(0,0,0,0.5)',
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Lower-left citation tag (research-source style). */
export const SourceTag: React.FC<{text: string; start?: number}> = ({text, start = 8}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [start, start + 10], [0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: '4.2%', bottom: '9.5%', fontFamily: DISPLAY_BN, fontWeight: 600, fontSize: 19, color: '#fff', opacity: o, letterSpacing: '0.04em', textShadow: '0 2px 8px #000'}}>{text}</div>
  );
};

/** Big "3 YEARS · 2 MONTHS · 11 DAYS" stamp with a running clock. */
export const AgeStamp: React.FC<{y: number; m: number; d: number; left?: string; top?: string; start?: number; size?: number; lang?: 'bn' | 'en' | 'it'; numerals?: 'bn' | 'latin'}> = ({y, m, d, left = '50%', top = '30%', start = 6, size = 50, lang = 'en', numerals = 'latin'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 14}});
  const sec = 55500 + Math.floor(f / fps);
  const clock = `${String(Math.floor(sec / 3600) % 24).padStart(2, '0')}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  // v5: singular/plural ("1 ANNO", "2 ANNI"; the old stamp printed "1 years")
  const U: Record<string, Record<'years' | 'months' | 'days', [string, string]>> = {
    bn: {years: ['বছর', 'বছর'], months: ['মাস', 'মাস'], days: ['দিন', 'দিন']},
    en: {years: ['year', 'years'], months: ['month', 'months'], days: ['day', 'days']},
    it: {years: ['anno', 'anni'], months: ['mese', 'mesi'], days: ['giorno', 'giorni']},
  };
  const unit = (n: number, k: 'years' | 'months' | 'days') => (
    <>
      <span style={{fontSize: size}}>{num(n, {numerals})}</span> <span style={{fontSize: size * 0.7, fontVariant: 'small-caps'}}>{(U[lang] ?? U.en)[k][n === 1 ? 0 : 1]}</span>
    </>
  );
  return (
    <div style={{position: 'absolute', left, top, transform: `translate(-50%,0) scale(${0.85 + 0.15 * s})`, opacity: s, textAlign: 'center', fontFamily: DISPLAY_BN, fontWeight: 800, color: '#fff', WebkitTextStroke: `${size * 0.07}px rgba(20,16,36,0.85)`, paintOrder: 'stroke fill', textShadow: '0 0 28px rgba(255,200,80,0.45)'}}>
      <div>{unit(y, 'years')} · {unit(m, 'months')} · {unit(d, 'days')}</div>
      <div style={{fontSize: size * 0.55, opacity: 0.85, letterSpacing: '0.08em'}}>{num(clock, {numerals})}</div>
    </div>
  );
};

/** Burned-in captions (Bangla-ready). */
export const Caption: React.FC<{text: string; start?: number; lang?: 'bn' | 'en' | 'it'}> = ({text, start = 0, lang = 'bn'}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [start, start + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: '8.5%', textAlign: 'center', opacity: o}}>
      <span style={{fontFamily: lang === 'bn' ? FONT_BN : FONT_DISPLAY, fontWeight: lang === 'bn' ? 700 : 600, fontSize: lang === 'bn' ? 44 : 40, color: '#fff', background: 'rgba(12,10,26,0.55)', padding: '6px 22px', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.35)'}}>{text}</span>
    </div>
  );
};

/** Same vignette + grain + letterbox the 3D post pass applies, for pure-2D shots. */
export const FilmOverlay: React.FC<{bar?: number}> = ({bar = 0.065}) => {
  const f = useCurrentFrame();
  const gx = Math.floor(n2('gx', f * 3.1, 1) * 200);
  const gy = Math.floor(n2('gy', f * 2.3, 2) * 200);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(8,6,24,0.7) 100%)', pointerEvents: 'none'}} />
      <AbsoluteFill style={{opacity: 0.09, mixBlendMode: 'overlay', backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>\")", backgroundPosition: `${gx}px ${gy}px`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: `${bar * 100}%`, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${bar * 100}%`, background: '#000'}} />
    </>
  );
};

/**
 * Pure-2D insert shot (notebook / paper) with a CSS-3D camera tilt: shows the 2D side of the mix
 * living in the same colour world as the 3D shots.
 */
export const NotebookInsert: React.FC<{lines: string[]; dur: number; overlay?: React.ReactNode; bar?: number}> = ({lines, dur, overlay, bar = 0.063}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const u = Math.min(1, t / dur);
  // v6: the camera drifts + the page lifts a little (v5: a fixed tilt that only scaled)
  const rotX = 38 - u * 12;
  const rotZ = -6 + u * 4;
  const scale = 1 + u * 0.12;
  const LINE = 0.55, CH_PX = 43;
  const idx = Math.min(lines.length - 1, Math.floor(t / LINE));
  const prog = Math.max(0, Math.min(1, (t - idx * LINE) / LINE));
  const penX = 130 + prog * (lines[idx]?.length ?? 0) * CH_PX + Math.sin(t * 38) * 3;
  const penY = 40 + idx * 134 + 78 + Math.cos(t * 31) * 3;
  const enter = 1 - Math.min(1, t / 0.45); // the pen slides in from the right at the start (reference insert)
  const hold = t > lines.length * LINE + 0.25 ? Math.min(1, (t - lines.length * LINE - 0.25) / 0.4) : 0; // and lifts away when the list is done
  const penShift = enter * enter * 520 + hold * 260;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #5a4a86, #221b48 75%)', perspective: 1400}}>
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 1200, height: 760, transform: `translate(-50%,-50%) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${scale})`, transformStyle: 'preserve-3d'}}>
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(120deg,#ecd2b8,#cda690)', borderRadius: 10, boxShadow: '0 60px 80px rgba(0,0,0,0.55), 0 0 0 6px #1c1727', backgroundImage: 'repeating-linear-gradient(transparent 0 66px, rgba(80,90,160,0.25) 66px 68px), linear-gradient(120deg,#ecd2b8,#cda690)'}}>
          <div style={{position: 'absolute', left: 90, top: 0, bottom: 0, width: 4, background: 'rgba(220,80,80,0.5)'}} />
          {lines.map((l, i) => {
            const reveal = Math.max(0, Math.min(1, (t - i * LINE) / LINE));
            return (
              <div key={i} style={{position: 'absolute', left: 130, top: 40 + i * 134, fontFamily: `${FONT_HAND}, ${FONT_HAND_BN}`, fontWeight: 700, fontSize: 84, color: '#2a2a58', clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`, whiteSpace: 'nowrap'}}>{l}</div>
            );
          })}
          {/* pen: tip rides the writing front, soft contact shadow on the paper */}
          <div style={{position: 'absolute', left: penX + penShift, top: penY - hold * 60, width: 0, height: 0, opacity: 1 - hold * 0.6}}>
            <div style={{position: 'absolute', left: 6, top: 18, width: 560, height: 34, background: 'rgba(30,20,50,0.28)', borderRadius: 20, filter: 'blur(10px)', transform: 'rotate(-30deg)', transformOrigin: '0 50%'}} />
            <div style={{position: 'absolute', left: 0, top: -22, width: 560, height: 44, transform: 'rotate(-34deg)', transformOrigin: '0 50%', display: 'flex', alignItems: 'center'}}>
              <div style={{width: 0, height: 0, borderTop: '10px solid transparent', borderBottom: '10px solid transparent', borderRight: '34px solid #f2d6a8'}} />
              <div style={{width: 18, height: 6, background: '#1c1727', marginLeft: -34, borderRadius: 3}} />
              <div style={{flex: 1, height: 40, background: 'linear-gradient(180deg,#6aa0e8,#3a62b8 55%,#2a4690)', border: '4px solid #1c1727', borderRadius: '0 22px 22px 0', marginLeft: 4, boxShadow: 'inset 0 8px 0 rgba(255,255,255,0.25)'}} />
            </div>
          </div>
        </div>
      </div>
      <FilmOverlay bar={bar} />
      {overlay}
    </AbsoluteFill>
  );
};
