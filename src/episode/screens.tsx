import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {FONT_DISPLAY} from '../style/fonts';
import type {Screen} from './types';

/**
 * In-world UI for the fictional "transformation" app and the social feeds (storyboard §3 "Props and UI").
 * One phone model, one icon, one CTA, one countdown.  No real brand is reproduced (Instagram is only *mentioned* by the narrator;
 * the feed uses a generic header).  Text is DOM text over the 3D canvas, so it stays razor-sharp and is never blurred by the lens.
 */
const F = FONT_DISPLAY ?? "'Trebuchet MS', 'Helvetica Neue', Arial, sans-serif";
const INK = '#0b0a14';
const VIOLET = '#8a6cff';
const AMBER = '#ffb45a';
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const fmt = (n: number) => Math.round(n).toLocaleString('it-IT');

const StatusBar: React.FC<{dark?: boolean}> = ({dark}) => (
  <div style={{display: 'flex', justifyContent: 'space-between', padding: '14px 26px 0', fontSize: 15, fontWeight: 700, color: dark ? '#e9e6f5' : '#fff', opacity: 0.85}}>
    <span>23:53</span><span>5G</span>
  </div>
);

const Face: React.FC<{neat?: boolean; size?: number}> = ({neat, size = 120}) => (
  <svg width={size} height={size} viewBox="0 0 120 120">
    <ellipse cx="60" cy="66" rx="32" ry="38" fill="#e8b690" stroke={INK} strokeWidth="3" />
    {neat
      ? <path d="M26 58 C24 24 96 20 94 58 C86 44 66 38 40 46 C34 48 30 52 26 58Z" fill="#2a1c1c" stroke={INK} strokeWidth="3" />
      : <path d="M24 60 L22 36 L34 44 L38 22 L52 38 L62 18 L72 38 L86 24 L88 46 L98 40 L96 62 C80 46 46 44 24 60Z" fill="#2a1c1c" stroke={INK} strokeWidth="3" />}
    <circle cx="46" cy="70" r="4" fill={INK} /><circle cx="74" cy="70" r="4" fill={INK} />
    <path d={neat ? 'M48 88 Q60 96 72 88' : 'M50 90 L70 90'} stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d={neat ? 'M38 62 L52 61 M68 61 L82 62' : 'M38 63 L52 64 M68 64 L82 63'} stroke="#2a1c1c" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const Content: React.FC<{s: Screen; f: number; n: number}> = ({s, f, n}) => {
  const L = s.lines ?? [];
  const p = clamp01(f / Math.max(1, n - 6)); // progress through the beat
  switch (s.kind) {
    case 'ad':
      return (
        <div style={{height: '100%', background: '#000', color: '#fff', padding: '70px 30px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
          <div style={{fontSize: 34, fontWeight: 800, lineHeight: 1.18, opacity: interpolate(f, [4, 16], [0, 1], {extrapolateRight: 'clamp'})}}>{L[0]}</div>
          <div style={{opacity: interpolate(f, [18, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
            {L[2] ? <div style={{fontSize: 22, color: '#d8d4ee', marginBottom: 18, lineHeight: 1.25}}>{L[2]}</div> : null}
            {L[1] ? <div style={{background: `linear-gradient(90deg,${VIOLET},#c05cff)`, borderRadius: 16, padding: '18px 14px', textAlign: 'center', fontSize: 24, fontWeight: 800, letterSpacing: 0.5}}>{L[1]}</div> : null}
          </div>
        </div>
      );
    case 'notif':
      return (
        <div style={{height: '100%', background: 'linear-gradient(#1b1736,#0d0b1c)', color: '#fff', padding: '26px 22px'}}>
          <div style={{marginTop: 70, background: 'rgba(255,255,255,0.1)', borderRadius: 22, padding: 18, display: 'flex', gap: 14, alignItems: 'center', transform: `translateY(${interpolate(f, [0, 8], [-40, 0], {extrapolateRight: 'clamp'})}px)`}}>
            <div style={{width: 54, height: 54, borderRadius: 27, background: `linear-gradient(135deg,${AMBER},#d4568a)`, flex: 'none'}} />
            <div><div style={{fontSize: 20, fontWeight: 800}}>{L[0] ?? 'Nuovo video'}</div><div style={{fontSize: 17, opacity: 0.75}}>{L[1] ?? 'Ti ha inviato un video'}</div></div>
          </div>
          <div style={{margin: '60px auto 0', width: 150, height: 150, borderRadius: 75, background: 'rgba(255,255,255,0.14)', display: 'grid', placeItems: 'center', border: '3px solid rgba(255,255,255,0.35)', transform: `scale(${1 + 0.05 * Math.sin(f / 5)})`}}>
            <div style={{width: 0, height: 0, borderTop: '28px solid transparent', borderBottom: '28px solid transparent', borderLeft: '46px solid #fff', marginLeft: 10}} />
          </div>
        </div>
      );
    case 'scan': {
      const pct = Math.round(interpolate(p, [0.08, 0.92], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
      return (
        <div style={{height: '100%', background: 'linear-gradient(#14112b,#0a0816)', color: '#fff', padding: '60px 26px', textAlign: 'center'}}>
          <div style={{fontSize: 22, fontWeight: 700, opacity: 0.85}}>{L[0] ?? 'Analisi del viso…'}</div>
          <div style={{position: 'relative', width: 250, height: 250, margin: '40px auto', borderRadius: 125, border: `4px solid ${VIOLET}`, display: 'grid', placeItems: 'center', overflow: 'hidden', background: 'rgba(138,108,255,0.12)'}}>
            <Face size={170} />
            <div style={{position: 'absolute', left: 0, right: 0, top: `${(Math.sin(f / 7) * 0.5 + 0.5) * 100}%`, height: 4, background: '#9fffe0', boxShadow: '0 0 18px #9fffe0'}} />
          </div>
          <div style={{height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.14)', overflow: 'hidden'}}><div style={{width: `${pct}%`, height: '100%', background: `linear-gradient(90deg,${VIOLET},#9fffe0)`}} /></div>
          <div style={{fontSize: 60, fontWeight: 900, marginTop: 24}}>{pct}%</div>
        </div>
      );
    }
    case 'ask': {
      const pressed = (s.to ?? 1) > 0 && p > 0.72;
      return (
        <div style={{height: '100%', background: 'linear-gradient(#171233,#0a0816)', color: '#fff', padding: '90px 28px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
          <div style={{fontSize: 36, fontWeight: 800, lineHeight: 1.2}}>{L[0] ?? 'Vuoi attivare la trasformazione?'}</div>
          <div style={{display: 'flex', gap: 14}}>
            <div style={{flex: 1, padding: '22px 0', textAlign: 'center', borderRadius: 18, fontSize: 28, fontWeight: 900, background: pressed ? '#cbb8ff' : VIOLET, transform: `scale(${pressed ? 0.94 : 1})`, boxShadow: pressed ? '0 0 0 8px rgba(138,108,255,0.35)' : 'none'}}>SÌ</div>
            <div style={{flex: 1, padding: '22px 0', textAlign: 'center', borderRadius: 18, fontSize: 28, fontWeight: 800, background: 'rgba(255,255,255,0.1)'}}>NO</div>
          </div>
        </div>
      );
    }
    case 'black':
      return (
        <div style={{height: '100%', background: '#000', color: '#fff', display: 'grid', placeItems: 'center', textAlign: 'center', padding: 30}}>
          <div style={{fontSize: 30, fontWeight: 800, letterSpacing: 1, opacity: interpolate(p, [0.45, 0.7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{L[0]}</div>
        </div>
      );
    case 'sched':
      return (
        <div style={{height: '100%', background: 'linear-gradient(#171233,#0a0816)', color: '#fff', padding: '90px 28px'}}>
          <div style={{fontSize: 34, fontWeight: 900, color: '#9fffe0'}}>{L[0]}</div>
          {L.slice(1).map((l, i) => <div key={i} style={{fontSize: 26, fontWeight: 700, marginTop: 28, background: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: '16px 18px', opacity: interpolate(f, [10 + i * 10, 20 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{l}</div>)}
        </div>
      );
    case 'timer': {
      const hot = L[2] === 'hot';
      return (
        <div style={{height: '100%', background: hot ? 'linear-gradient(#2a0f1c,#0a0510)' : 'linear-gradient(#171233,#0a0816)', color: '#fff', padding: '80px 24px', textAlign: 'center'}}>
          <div style={{fontSize: 19, fontWeight: 800, letterSpacing: 2, color: hot ? '#ff7a7a' : AMBER}}>{L[0]}</div>
          <div style={{fontSize: L[1] && L[1].length > 8 ? 52 : 110, fontWeight: 900, marginTop: 90, lineHeight: 1.05, textShadow: hot ? '0 0 30px rgba(255,90,90,0.4)' : 'none'}}>{L[1]}</div>
          <div style={{height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.12)', margin: '60px 20px 0', overflow: 'hidden'}}><div style={{width: `${(s.to ?? 20)}%`, height: '100%', background: hot ? '#ff5a5a' : AMBER}} /></div>
        </div>
      );
    }
    case 'chat':
      return (
        <div style={{height: '100%', background: '#0f0d1c', color: '#fff', padding: '26px 16px', display: 'flex', flexDirection: 'column'}}>
          <div style={{fontSize: 20, fontWeight: 800, padding: '40px 8px 14px', borderBottom: '1px solid rgba(255,255,255,0.12)'}}>{L[0] ?? 'Messaggi'}</div>
          <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 12, paddingBottom: 20}}>
            {(s.items ?? []).map((m, i) => {
              const t0 = 6 + i * Math.max(10, (n - 14) / Math.max(1, (s.items ?? []).length));
              const o = interpolate(f, [t0, t0 + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              return <div key={i} style={{alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '82%', background: m.me ? VIOLET : '#2a2742', borderRadius: 20, padding: '12px 16px', fontSize: 21, lineHeight: 1.25, opacity: o, transform: `translateY(${(1 - o) * 14}px)`}}>{m.text}</div>;
            })}
          </div>
        </div>
      );
    case 'feed': {
      const v = interpolate(p, [0, 0.9], [s.from ?? 300, s.to ?? 4200], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
      return (
        <div style={{height: '100%', background: '#0f0d1c', color: '#fff', padding: '70px 22px', textAlign: 'center'}}>
          <div style={{width: 110, height: 110, borderRadius: 55, margin: '0 auto', background: '#e8b690', display: 'grid', placeItems: 'center', border: `4px solid ${VIOLET}`}}><Face neat size={96} /></div>
          <div style={{fontSize: 21, fontWeight: 800, marginTop: 14}}>{L[0] ?? 'nico'}</div>
          <div style={{fontSize: 18, opacity: 0.7}}>follower</div>
          <div style={{fontSize: 78, fontWeight: 900, marginTop: 6, color: AMBER}}>{fmt(v)}</div>
          <div style={{marginTop: 26, textAlign: 'left', display: 'grid', gap: 10}}>
            {L.slice(1).map((l, i) => <div key={i} style={{background: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: '12px 14px', fontSize: 19, opacity: interpolate(f, [8 + i * 8, 16 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{l}</div>)}
          </div>
        </div>
      );
    }
    case 'story': {
      const likes = interpolate(p, [0.2, 1], [0, s.to ?? 600], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return (
        <div style={{height: '100%', background: 'linear-gradient(#2a1c44,#10091f)', color: '#fff', padding: '60px 20px', textAlign: 'center'}}>
          <div style={{margin: '10px auto 0', height: 420, borderRadius: 22, background: 'linear-gradient(135deg,#5a3f8a,#d4568a 70%,#ffb45a)', display: 'grid', placeItems: 'center', position: 'relative'}}>
            <div style={{display: 'flex', gap: 10}}><div style={{background: '#e8b690', borderRadius: 60, width: 118, height: 118, display: 'grid', placeItems: 'center'}}><Face neat size={100} /></div><div style={{background: '#d9a98a', borderRadius: 60, width: 118, height: 118, display: 'grid', placeItems: 'center'}}><Face size={100} /></div></div>
            <div style={{position: 'absolute', bottom: 22, left: 14, right: 14, background: 'rgba(0,0,0,0.5)', borderRadius: 14, padding: '12px 10px', fontSize: 21, fontWeight: 800}}>{L[0]}</div>
          </div>
          <div style={{marginTop: 22, fontSize: 26, fontWeight: 800, display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center'}}><svg width="30" height="28" viewBox="0 0 30 28"><path d="M15 26 C2 16 1 8 6 4 C10 1 14 4 15 7 C16 4 20 1 24 4 C29 8 28 16 15 26Z" fill="#ff4f7a" /></svg>{fmt(likes)} reazioni</div>
        </div>
      );
    }
    case 'meme':
      return (
        <div style={{height: '100%', background: '#fff', color: '#111', padding: '60px 14px 20px', textAlign: 'center'}}>
          <div style={{display: 'flex', gap: 10, justifyContent: 'center'}}>
            {[false, true].map((neat, i) => <div key={i} style={{flex: 1, background: '#eee', borderRadius: 14, padding: '14px 4px', border: '2px solid #111'}}><div style={{fontSize: 18, fontWeight: 900, letterSpacing: 1}}>{neat ? 'DOPO' : 'PRIMA'}</div><div style={{display: 'grid', placeItems: 'center'}}><Face neat={neat} size={130} /></div></div>)}
          </div>
          <div style={{fontSize: 27, fontWeight: 900, marginTop: 30, lineHeight: 1.2, opacity: interpolate(f, [10, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{L[0]}</div>
          <div style={{fontSize: 18, marginTop: 24, color: '#555'}}>{L[1]}</div>
        </div>
      );
    case 'comments':
      return (
        <div style={{height: '100%', background: '#0f0d1c', color: '#fff', padding: '70px 16px'}}>
          <div style={{fontSize: 20, fontWeight: 800, marginBottom: 16}}>{L[0] ?? 'Commenti'}</div>
          <div style={{display: 'grid', gap: 12}}>
            {L.slice(1).map((l, i) => {
              const o = interpolate(f, [4 + i * 9, 12 + i * 9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              return <div key={i} style={{display: 'flex', gap: 10, alignItems: 'flex-start', opacity: o, transform: `translateY(${(1 - o) * 12}px)`}}><div style={{width: 38, height: 38, borderRadius: 19, flex: 'none', background: ['#d4568a', '#5a8fd9', '#59b36a', '#e8b04a', '#9a5ac8'][i % 5]}} /><div style={{background: '#221f38', borderRadius: 16, padding: '10px 14px', fontSize: 20, lineHeight: 1.25}}>{l}</div></div>;
            })}
          </div>
        </div>
      );
    case 'ending':
      return (
        <div style={{height: '100%', background: 'linear-gradient(#171233,#05040c)', color: '#fff', display: 'grid', placeItems: 'center', textAlign: 'center', padding: 28}}>
          <div>
            <div style={{fontSize: 17, letterSpacing: 3, color: '#9fffe0', fontWeight: 800, opacity: interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'})}}>{L[0]}</div>
            <div style={{fontSize: 36, fontWeight: 900, marginTop: 26, lineHeight: 1.18, opacity: interpolate(f, [10, 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{L[1]}</div>
          </div>
        </div>
      );
    default:
      return <div style={{height: '100%', background: '#000'}} />;
  }
};

/** The phone itself: slightly toed-in, hand-held drift, glass reflection, bezel — sits on the side opposite the subject. */
export const PhoneScreen: React.FC<{screen: Screen; side: 1 | -1; bar: number}> = ({screen, side, bar}) => {
  const f = useCurrentFrame();
  const {durationInFrames: n} = useVideoConfig();
  const big = !!screen.big;
  const H = big ? 860 : 760, W = Math.round(H * 0.462); // v17: 820 -> 760 so the phone never reaches the letterbox / the hero's head
  const enter = interpolate(f, [0, 9], [1, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const drift = Math.sin(f / 33) * 1.2, dy = Math.sin(f / 21) * 5;
  const sx = -side; // phone opposite the subject
  // v23 C1: rotateY(13°) + perspective magnified the panel past the 90 px inset → its text clipped at the frame edge (f2260/f14060).
  // Inset 140 px + gentler 9° tilt keeps the whole phone inside the frame on both sides.
  const left = sx > 0 ? undefined : 140, right = sx > 0 ? 140 : undefined;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: F}}>
      <div style={{position: 'absolute', left, right, top: `calc(${(bar * 100).toFixed(1)}% + ${big ? 60 : 110}px)`, width: W, height: H,
        transform: `perspective(1700px) rotateY(${-sx * 9}deg) rotateX(4deg) rotateZ(${drift}deg) translate(${sx * enter * 260}px, ${enter * 160 + dy}px)`, transformOrigin: '50% 50%'}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 54, background: '#07060d', boxShadow: '0 50px 90px rgba(0,0,0,0.6), 0 0 0 3px #1c1a2a, inset 0 0 0 2px #2c2a40'}} />
        <div style={{position: 'absolute', inset: 14, borderRadius: 42, overflow: 'hidden', background: '#000', boxShadow: '0 0 60px rgba(150,170,255,0.18)'}}>
          <div style={{width: W - 28, height: H - 28, transform: `scale(${(W - 28) / 380})`, transformOrigin: '0 0'}}>
            <div style={{width: 380, height: (H - 28) / ((W - 28) / 380), position: 'relative'}}>
              <Content s={screen} f={f} n={n} />
              <div style={{position: 'absolute', top: 0, left: 0, right: 0}}><StatusBar dark /></div>
              <div style={{position: 'absolute', top: 8, left: '50%', width: 96, height: 24, marginLeft: -48, borderRadius: 14, background: '#000'}} />
            </div>
          </div>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 32%, rgba(255,255,255,0) 100%)'}} />
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, background: 'linear-gradient(rgba(255,255,255,0.0), rgba(255,255,255,0.22), rgba(255,255,255,0))'}} />
        </div>
      </div>
    </div>
  );
};

/** Portrait "recorded phone video" window (shot 003 / 053): only the speaker inside is lip-synced. */
export const PhoneVideoFrame: React.FC<{bar: number; label?: string}> = ({bar, label = '@sofia.r'}) => {
  const f = useCurrentFrame();
  const H = 920, W = Math.round(H * 0.5625); // v17: 1040 px was taller than the letterboxed frame (1080 - 2 x 6.5 %) => '@sofia.r' + bottom UI were cut by the bars
  const rec = Math.floor(f / 15) % 2 === 0;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: F}}>
      <div style={{position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, borderRadius: 30,
        boxShadow: '0 0 0 2400px rgba(8,6,16,0.62), 0 0 0 6px #1d1b2c', overflow: 'hidden', transform: `rotate(${Math.sin(f / 30) * 0.35}deg)`}}>
        <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, rgba(255,190,120,0.10), rgba(10,6,20,0.08) 100%)'}} />
        <div style={{position: 'absolute', top: 22, left: 24, display: 'flex', alignItems: 'center', gap: 10, color: '#fff', fontSize: 22, fontWeight: 800}}>
          <div style={{width: 16, height: 16, borderRadius: 8, background: '#ff3b3b', opacity: rec ? 1 : 0.15}} />REC 0:{String(7 + Math.floor(f / 30)).padStart(2, '0')}
        </div>
        <div style={{position: 'absolute', right: 18, bottom: 150, display: 'grid', gap: 26, color: '#fff', fontSize: 34, textAlign: 'center', opacity: 0.85}}><span style={{width: 34, height: 34, borderRadius: 17, background: '#ff4f7a', display: 'block'}} /><span style={{width: 34, height: 34, borderRadius: 8, border: '4px solid #fff', display: 'block'}} /><span style={{width: 0, height: 0, borderTop: '17px solid transparent', borderBottom: '17px solid transparent', borderLeft: '30px solid #fff', display: 'block'}} /></div>
        <div style={{position: 'absolute', left: 24, bottom: 36, color: '#fff', fontSize: 24, fontWeight: 800, textShadow: '0 2px 8px rgba(0,0,0,0.6)'}}>{label}</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: `${bar * 100}%`, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${bar * 100}%`, background: '#000'}} />
    </div>
  );
};
