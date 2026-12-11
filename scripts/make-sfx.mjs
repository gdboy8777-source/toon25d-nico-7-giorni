// node scripts/make-sfx.mjs  ->  public/sfx/*.wav   (v9)
// Procedural, licence-free sound effects + ambience loops. Everything is synthesised (no samples, no copyright).
// Peak is normalised to PEAK=0.6; the engine then plays them at channel.audio.sfx (~0.06) / .ambience (~0.04) while narration is 1.0,
// i.e. SFX sit >= 10x (-20 dB) below the voice. Deterministic: same files every run.
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('public/sfx');
fs.mkdirSync(out, {recursive: true});
const SR = 22050;
const PEAK = 0.6;
let seed = 1234567;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const noise = () => rnd() * 2 - 1;
const TAU = Math.PI * 2;
const mk = (sec, fn) => { const n = Math.floor(sec * SR); const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = fn(i / SR, i); return b; };
const lp = (b, fc) => { const a = Math.exp(-TAU * fc / SR); let y = 0; return b.map((x) => (y = (1 - a) * x + a * y)); };
const hp = (b, fc) => { const l = lp(b, fc); return b.map((x, i) => x - l[i]); };
const bp = (b, lo, hi) => hp(lp(b, hi), lo);
const mix = (...bs) => { const n = Math.max(...bs.map((b) => b.length)); const o = new Float32Array(n); bs.forEach((b) => b.forEach((x, i) => (o[i] += x))); return o; };
const gain = (b, g) => b.map((x) => x * g);
const place = (dst, src, at, g = 1) => { const o = Math.floor(at * SR); for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * g; };
const fade = (b, ms = 6) => { const n = Math.max(1, Math.floor((ms / 1000) * SR)); return b.map((x, i) => x * Math.min(1, i / n, (b.length - i) / n)); };
const loopify = (b, xfSec = 0.8) => { const xf = Math.floor(xfSec * SR); const L = b.length - xf; const o = new Float32Array(L); for (let i = 0; i < L; i++) o[i] = b[i]; for (let i = 0; i < xf; i++) { const w = i / xf; o[i] = b[i] * w + b[L + i] * (1 - w); } return o; };
const brown = (sec) => { let y = 0; return mk(sec, () => (y = (y + noise() * 0.06) * 0.998) * 3.2); };

function write(name, buf) {
  let pk = 0; for (const x of buf) pk = Math.max(pk, Math.abs(x));
  const k = pk > 0 ? PEAK / pk : 1;
  const data = Buffer.alloc(buf.length * 2);
  buf.forEach((x, i) => data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x * k * 32767))), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(out, name + '.wav'), Buffer.concat([h, data]));
  console.log(name.padEnd(12), (buf.length / SR).toFixed(2) + 's');
}

/* ---------------- one-shots ---------------- */
{ // whoosh: noise through three band-passes crossfaded low -> mid -> high, bell envelope
  const n = mk(0.55, () => noise());
  const a = bp(n, 150, 600), b = bp(n, 600, 2200), c = bp(n, 2200, 6000);
  write('whoosh', fade(mk(0.55, (t, i) => { const u = t / 0.55; const e = Math.sin(Math.PI * u) ** 2; return e * (a[i] * Math.max(0, 1 - u * 2) + b[i] * Math.sin(Math.PI * u) + c[i] * Math.max(0, u * 2 - 1)); }), 20));
}
write('pop', fade(mk(0.14, (t) => Math.sin(TAU * (160 + 520 * Math.exp(-t * 38)) * t) * Math.exp(-t * 26)), 3));
write('tick', fade(mk(0.05, (t) => noise() * Math.exp(-t * 140)), 1));
write('paper', fade(hp(mk(0.28, (t) => noise() * (0.4 + 0.6 * Math.abs(Math.sin(t * 70))) * Math.exp(-t * 9)), 1500), 4));
write('ding', fade(mk(1.1, (t) => (Math.sin(TAU * 1318 * t) + 0.45 * Math.sin(TAU * 1975 * t) + 0.2 * Math.sin(TAU * 2637 * t)) * Math.exp(-t * 5.5)), 3));
write('boing', fade(mk(0.55, (t) => Math.sin(TAU * ((260 + 220 * Math.sin(TAU * 7 * t) * Math.exp(-t * 4)) * t)) * Math.exp(-t * 4.5)), 4));
{ const b = new Float32Array(Math.floor(0.7 * SR)); [0, 0.27].forEach((at, k) => place(b, mk(0.3, (t) => (Math.sin(TAU * 58 * t) + 0.5 * Math.sin(TAU * 96 * t)) * Math.exp(-t * 16)), at, k ? 0.7 : 1)); write('heart', fade(b, 3)); }
write('sad', fade(mk(0.95, (t) => { const f = 520 - 190 * (t / 0.95) + Math.sin(TAU * 5.5 * t) * 9; const ph = TAU * f * t; return (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.sin(Math.PI * Math.min(1, t / 0.95)) ** 0.7; }), 10));
{ const n = lp(mk(0.55, () => noise()), 500); write('zap', fade(mk(0.55, (t, i) => (n[i] * 1.5 + ((t * 82) % 1 - 0.5) * 0.6) * Math.exp(-t * 6) * Math.min(1, t * 200)), 4)); }
write('tension', fade(mk(1.3, (t) => (Math.sin(TAU * 110 * t) + Math.sin(TAU * 116.5 * t)) * 0.5 * (0.6 + 0.4 * Math.sin(TAU * 38 * t)) * Math.sin(Math.PI * t / 1.3)), 20));
write('dizzy', fade(mk(1.05, (t) => Math.sin(TAU * (420 * t + (120 / (TAU * 5)) * (1 - Math.cos(TAU * 5 * t)))) * Math.sin(Math.PI * t / 1.05)), 10));
write('evil', fade(lp(mk(1.0, (t) => (((t * (t < 0.45 ? 98 : 92)) % 1) - 0.5) * Math.sin(Math.PI * Math.min(1, t / 0.9))), 700), 10));
{ const b = new Float32Array(Math.floor(0.7 * SR)); for (let k = 0; k < 6; k++) place(b, mk(0.28, (t) => Math.sin(TAU * (2000 + rnd() * 2200) * t) * Math.exp(-t * 14)), k * 0.055 + rnd() * 0.03, 0.5 + rnd() * 0.5); write('sparkle', fade(b, 3)); }
{ const nz = lp(mk(0.11, () => noise()), 600); write('step', fade(mk(0.11, (t, i) => (Math.sin(TAU * 78 * t) * 0.9 + nz[i] * 1.2) * Math.exp(-t * 38)), 2)); }
write('kiss', fade(mk(0.16, (t) => (Math.sin(TAU * (700 + 1400 * Math.min(1, t / 0.07)) * t) * 0.6 + noise() * 0.25 * Math.exp(-t * 30)) * Math.exp(-t * 18)), 3));

/* ---------------- ambience loops (~5 s, seamless) ---------------- */
const L = 5.8;
const murmur = (sec, density, amp = 1) => { const n = bp(mk(sec, () => noise()), 280, 1400); const env = new Float32Array(n.length); for (let k = 0; k < sec * density; k++) { const at = rnd() * sec, len = 0.08 + rnd() * 0.18, a = 0.3 + rnd() * 0.7; for (let i = Math.floor(at * SR); i < Math.min(n.length, (at + len) * SR); i++) env[i] = Math.max(env[i], a * Math.sin(Math.PI * (i / SR - at) / len)); } return n.map((x, i) => x * (0.12 + env[i]) * amp); };
const chirp = (f0) => mk(0.12, (t) => Math.sin(TAU * (f0 + 900 * Math.sin(Math.PI * t / 0.12)) * t) * Math.sin(Math.PI * t / 0.12) ** 2);
const clink = () => mk(0.16, (t) => (Math.sin(TAU * 3150 * t) + 0.5 * Math.sin(TAU * 4720 * t)) * Math.exp(-t * 32));

write('amb_room', loopify(mix(gain(brown(L), 0.5), gain(mk(L, (t) => Math.sin(TAU * 50 * t)), 0.03)), 0.8));
write('amb_hum', loopify(mix(gain(lp(brown(L), 220), 0.9), mk(L, (t) => (Math.sin(TAU * 92 * t) + 0.5 * Math.sin(TAU * 184 * t)) * 0.05 * (1 + 0.2 * Math.sin(TAU * 0.4 * t)))), 0.8));
{ const b = mix(gain(lp(brown(L), 500), 0.35), murmur(L, 6, 0.9)); for (let k = 0; k < 4; k++) place(b, clink(), 0.4 + rnd() * (L - 1.2), 0.18); write('amb_cafe', loopify(b, 0.8)); }
{ const b = mix(gain(lp(brown(L), 700), 0.45), murmur(L, 3, 0.45)); for (let k = 0; k < 6; k++) place(b, chirp(2900 + rnd() * 1800), 0.3 + rnd() * (L - 1), 0.12); write('amb_piazza', loopify(b, 0.8)); }
{ const b = mix(gain(lp(brown(L), 900), 0.5)); for (let k = 0; k < 3; k++) place(b, chirp(3200 + rnd() * 1200), 0.5 + rnd() * (L - 1.2), 0.08); write('amb_street', loopify(b, 0.8)); }
{ const n = bp(mk(L, () => noise()), 350, 2600); const w = mk(L, (t, i) => n[i] * (0.35 + 0.25 * Math.sin(TAU * 0.45 * t) + 0.15 * Math.sin(TAU * 0.83 * t + 1))); const b = mix(gain(lp(brown(L), 300), 0.4), gain(w, 0.7)); for (let k = 0; k < 7; k++) place(b, mk(0.2, (t) => Math.sin(TAU * (350 + 380 * t / 0.2) * t) * Math.sin(Math.PI * t / 0.2) ** 2), rnd() * (L - 0.6), 0.1); write('amb_water', loopify(b, 0.8)); }
{ const b = mix(gain(lp(brown(L), 800), 0.4), murmur(L, 4, 0.7), mk(L, (t) => Math.sin(TAU * 110 * t) * 0.025)); place(b, mk(1.2, (t) => (Math.sin(TAU * 880 * t) + (t > 0.3 ? Math.sin(TAU * 1175 * t) : 0)) * Math.exp(-t * 3.5) * 0.4), 2.2, 0.15); write('amb_hall', loopify(b, 0.8)); }
/* v21 MUSIC BED (film-critic audit: 687 s of narration + ambience with NO melodic support).
   A gentle 4-chord pad loop (Am – F – C – G, 8 s each = 32 s seamless loop) in soft sine voices with slow tremolo.
   It plays under the whole episode at channel.audio.music (0.035 — well under the 0.1-of-narration law). */
{
  const CHORDS = [[110, 130.81, 164.81], [87.31, 110, 130.81], [130.81, 164.81, 196], [98, 123.47, 146.83]];
  const CH = 8, XF = 1.2, LOOP = CH * CHORDS.length;
  const b = new Float32Array(Math.floor((LOOP + XF) * SR));
  CHORDS.forEach((chord, ci) => {
    const voice = mk(CH + XF, (t) => {
      const trem = 0.88 + 0.12 * Math.sin(TAU * 0.11 * t + ci * 1.7);
      let s = 0;
      chord.forEach((f, i) => {
        const a = Math.min(1, t / 1.8) * Math.min(1, (CH + XF - t) / XF) * (1 - i * 0.15);
        s += a * (Math.sin(TAU * f * t + i * 2.1) + 0.22 * Math.sin(TAU * 2 * f * t + i)) * trem;
      });
      return s / 3;
    });
    place(b, voice, ci * CH, 1);
  });
  write('music_pad', lp(loopify(b, XF), 2200));
}
console.log('wrote', fs.readdirSync(out).length, 'files to', out);
