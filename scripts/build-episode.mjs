// Build episodes/nico-7-giorni.json = story spec (below) x REAL narration timing.
//   node scripts/build-episode.mjs analysis/words.json analysis/script_lines.txt episodes/nico-7-giorni.json
// Every beat is anchored to a script word ("line" or "line.word"); the anchor's start time comes from a global alignment of the
// script against the Italian STT word timestamps of the supplied narration (never invented). Beats are contiguous by construction.
import fs from 'node:fs';
const [wordsF = 'analysis/words.json', scriptF = 'analysis/script_lines.txt', outF = 'episodes/nico-7-giorni.json'] = process.argv.slice(2);
const stt = JSON.parse(fs.readFileSync(wordsF, 'utf8'));
const lines = fs.readFileSync(scriptF, 'utf8').split('\n').filter((l) => l.trim());

/* ------------------------------------------------------------------ alignment */
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const toks = []; const lineStart = [];
lines.forEach((l, li) => { lineStart.push(toks.length); l.split(/\s+/).filter(Boolean).forEach((w, wi) => toks.push({li, wi, n: norm(w)})); });
const W = stt.words.map((w) => ({n: norm(w.w), s: w.s, e: w.e}));
const lev1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } } return d + (a.length - i) + (b.length - j) <= 1; };
const sc = (a, b) => a === b ? 3 : (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) ? 1.5 : (a.length >= 4 && lev1(a, b)) ? 1 : -2;
const n = toks.length, m = W.length, GAP = -1.5;
const H = Array.from({length: n + 1}, () => new Float32Array(m + 1)); const T = Array.from({length: n + 1}, () => new Uint8Array(m + 1));
for (let i = 1; i <= n; i++) { H[i][0] = i * GAP; T[i][0] = 1; } for (let j = 1; j <= m; j++) { H[0][j] = j * GAP; T[0][j] = 2; }
for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
  const d = H[i - 1][j - 1] + sc(toks[i - 1].n, W[j - 1].n), u = H[i - 1][j] + GAP, l = H[i][j - 1] + GAP;
  if (d >= u && d >= l) { H[i][j] = d; T[i][j] = 0; } else if (u >= l) { H[i][j] = u; T[i][j] = 1; } else { H[i][j] = l; T[i][j] = 2; }
}
const match = new Array(n).fill(-1);
for (let i = n, j = m; i > 0 || j > 0;) { const t = T[i][j]; if (i > 0 && j > 0 && t === 0) { if (sc(toks[i - 1].n, W[j - 1].n) > 0) match[i - 1] = j - 1; i--; j--; } else if (i > 0 && (t === 1 || j === 0)) i--; else j--; }
const ts = new Array(n), te = new Array(n);
let hit = 0; match.forEach((j, i) => { if (j >= 0) { ts[i] = W[j].s; te[i] = W[j].e; hit++; } });
for (let i = 0; i < n; i++) if (ts[i] === undefined) { let a = i - 1, b = i + 1; while (a >= 0 && ts[a] === undefined) a--; while (b < n && ts[b] === undefined) b++; const t0 = a >= 0 ? te[a] : 0, t1 = b < n ? ts[b] : stt.duration; ts[i] = t0 + (t1 - t0) * (i - a) / (b - a + 0.0001) ; te[i] = Math.min(t1, ts[i] + 0.25); }
console.log(`aligned ${hit}/${n} script words (${(100 * hit / n).toFixed(1)}%) to ${m} STT words`);
const anchorIdx = (a) => { const [l, w = 0] = String(a).split('.').map(Number); return lineStart[l] + w; };

/* ------------------------------------------------------------------ cast / sets / blocking */
const CAST = {n0: 'nicoBefore', n1: 'nicoAfter', s: 'sofia', l: 'leo', z: 'lorenzo', a: 'amicaA', b: 'amicaB', f: 'primoAnno', g: 'bobGirl', h: 'blondeGirl', m: 'itRagazzo', q: 'greenKid'};
const ENVN = {A: 'liceo_aula', C: 'liceo_corridor', N: 'camera_nico', B: 'bagno_nico', P: 'casa_matteo_party', X: 'piazza'};
// scene blocking: character -> [x, z, pose]. A character keeps the same place for the whole scene (spatial continuity).
const SC = {
  aulaNL: {n0: [-3.3, -3.5, 'sit'], n1: [-3.3, -3.5, 'sit'], l: [-2.05, -3.5, 'sit'], m: [-2.05, -2.55, 'stand'], g: [-2.3, -2.5, 'stand']},
  aulaNS: {n1: [-3.3, -3.5, 'sit'], s: [-2.3, -2.5, 'stand']},
  aulaMon: {n0: [-3.3, -3.5, 'sit'], l: [1.9, -1.5, 'sit'], f: [-2.0, -1.5, 'sit']},
  corGirls: {g: [-1.0, -1.3, 'stand'], h: [0.5, -1.7, 'stand'], n1: [0.2, -0.8, 'stand']},
  corNico: {n1: [-0.6, -1.0, 'stand'], h: [0.7, -1.0, 'stand']},
  corVend: {s: [1.0, -8.0, 'stand'], a: [-0.2, -8.4, 'stand'], b: [1.9, -8.5, 'stand'], n1: [-0.5, -5.0, 'stand']},
  corLor: {z: [0.65, -1.0, 'stand'], n1: [-0.65, -1.0, 'stand']},
  partyNS: {n1: [-0.5, -2.2, 'stand'], s: [0.8, -2.2, 'stand'], z: [3.3, -2.6, 'stand'], a: [2.2, -2.0, 'stand']},
  partyEdge: {n1: [-2.5, -1.7, 'stand'], n0: [-2.5, -1.7, 'stand']},
  partySZ: {s: [0.6, -2.4, 'stand'], z: [1.8, -2.4, 'stand'], a: [-0.6, -2.4, 'stand'], b: [-1.7, -2.5, 'stand'], n0: [-0.8, -2.2, 'stand'], m: [1.5, -1.2, 'stand']},
  sofa: {s: [-2.85, -4.72, 'sit'], a: [-2.05, -4.72, 'sit']},
  bed: {n0: [0.7, -3.2, 'sit'], n1: [0.7, -3.2, 'sit']},
  bath: {n0: [0, 0.9, 'stand'], n1: [0, 0.9, 'stand']},
  piazzaLN: {n1: [-0.6, -1.0, 'stand'], l: [0.7, -1.0, 'stand']},
};
const OPT = {e: 'emo', e2: 'emo2', sp: 'speaker', g: 'gaze', gs: 'gesture', r: 'react', r2: 'react2', tod: 'tod', tr: 'transition', yaw: 'yaw', side: 'side'};

/* ------------------------------------------------------------------ the story (67 storyboard shots -> beats) */
const spec = []; let curSc = null;
const E = (anchor, env, fr, cast, o = {}) => spec.push({anchor, env, fr, cast: cast.split(','), o});
const DAY = {tod: 'day'}, NIGHT = {tod: 'night'};
// SEQUENCE 01 — cold open (shots 001-005)
E(0, 'P', 'wide', 'n1', {sc: 'partyEdge', h: 1, e: 'tired', gaze: 'down', ...NIGHT});
E(1, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'worried', g: 'away', ...NIGHT});
E(3, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'neutral', g: 'down', ...NIGHT, screen: {kind: 'notif', lines: ['Matteo', 'Ti ha inviato un video']}});
E(4, 'P', 'two', 's,a', {sc: 'sofa', pose: 'stand', pose2: 'stand', e: 'happy', e2: 'laugh', ...NIGHT, at: [-0.4, -2.3], at2: [0.8, -2.3]});
E(6, 'P', 'two', 's,a', {sc: 'sofa', phone: 'video', e: 'laugh', e2: 'laugh', ...NIGHT});
E(7, 'P', 'two', 's,a', {sc: 'sofa', phone: 'video', sp: 0, e: 'laugh', e2: 'laugh', ...NIGHT});
E('7.9', 'P', 'two', 's,a', {sc: 'sofa', phone: 'video', sp: 0, e: 'smug', e2: 'laugh', ...NIGHT});
E(8, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'worried', g: 'down', ...NIGHT});
E(9, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'comments', lines: ['Condiviso 47 volte', 'Hahaha, non ci credo', 'Ma è vero??', 'Povero ragazzo']}});
E(10, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'camera', ...NIGHT});
E(11, 'P', 'close', 'n1', {sc: 'partyEdge', e: 'tired', g: 'away', ...NIGHT});
// SEQUENCE 02 — the invisible boy (shots 006-012)
E(12, 'A', 'wide', 'n0', {sc: 'aulaMon', e: 'bored', ...DAY, tr: 'whip', at: [-3.3, -3.5]});
E(13, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'bored', g: 'away', yaw: -0.5, ...DAY});
E(14, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'shy', g: 'away', yaw: -0.35, ...DAY});
E(15, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'deadpan', g: 'camera', ...DAY});
E(16, 'A', 'wide', 'n0', {sc: 'aulaMon', e: 'bored', ...DAY});
E(17, 'A', 'ots', 'n0,m', {sc: 'aulaNL', e: 'sad', g: 'down', ...DAY});
E(18, 'A', 'two', 'n0,g', {sc: 'aulaNL', e: 'neutral', e2: 'happy', gs2: 0, ...DAY});
E(19, 'A', 'two', 'n0,m', {sc: 'aulaNL', e: 'shy', e2: 'happy', ...DAY});
E(20, 'C', 'close', 's,a', {sc: 'corVend', pose: 'stand', e: 'smug', e2: 'happy', w: 1, at: [-0.5, -1.0], at2: [0.9, -1.8], ...DAY, tr: 'whip'});
E(21, 'C', 'close', 'n0', {sc: 'corNico', e: 'shy', g: 'partner', ...DAY, at: [-0.6, -1.0]});
E(22, 'C', 'wide', 's,a', {sc: 'corVend', e: 'happy', e2: 'laugh', w: 1, at: [-0.3, -1.4], at2: [1.0, -2.0], ...DAY});
E(23, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'shy', g: 'down', ...NIGHT, screen: {kind: 'chat', lines: ['Sofia'], items: [{me: true, text: 'Ciao Sofia, hai capito l\'esercizio di mate?'}]}});
E(24, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'chat', lines: ['Sofia'], items: [{me: true, text: 'Ciao Sofia, hai capito l\'esercizio di mate?'}, {text: 'Visualizzato  ✓✓'}]}});
E(25, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'sad', g: 'down', ...NIGHT});
// SEQUENCE 03 — activation (shots 010-015)
E(26, 'N', 'wide', 'n0', {sc: 'bed', h: 1, e: 'bored', ...NIGHT, tr: 'whip'});
E(27, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'confused', g: 'down', ...NIGHT});
E(28, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'confused', g: 'down', ...NIGHT, screen: {kind: 'ad', lines: ['Vuoi diventare la persona più attraente della tua scuola?']}});
E(29, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'neutral', g: 'down', ...NIGHT, screen: {kind: 'ad', lines: ['Vuoi diventare la persona più attraente della tua scuola?', 'PROVA GRATUITA — 7 GIORNI']}});
E(31, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'laugh', g: 'down', ...NIGHT});
E(32, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'deadpan', g: 'down', ...NIGHT});
E(33, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'confused', g: 'down', ...NIGHT});
E(34, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'ad', lines: ['Scopri cosa succede quando nessuno riesce più a ignorarti.', 'PROVA GRATUITA — 7 GIORNI']}});
E(35, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'neutral', g: 'down', ...NIGHT, screen: {kind: 'scan', lines: ['Carica una foto…']}});
E(36, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'awe', g: 'down', ...NIGHT, screen: {kind: 'scan', lines: ['Analisi del viso…']}});
E(37, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'worried', g: 'down', ...NIGHT});
E(38, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'neutral', g: 'down', ...NIGHT, screen: {kind: 'ask', to: 0, lines: ['Vuoi attivare la trasformazione?']}});
E(39, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'smug', g: 'down', ...NIGHT, screen: {kind: 'ask', lines: ['Vuoi attivare la trasformazione?']}});
E(40, 'N', 'close', 'n0', {sc: 'bed', h: 1, e: 'surprised', g: 'down', ...NIGHT, screen: {kind: 'black', lines: ['Trasformazione programmata. Attivazione: 00:00']}});
E(41, 'N', 'wide', 'n0', {sc: 'bed', e: 'sleepy', ...NIGHT});
E(42, 'N', 'close', 'n0', {sc: 'bed', e: 'sleepy', g: 'away', ...NIGHT, yaw: 0.2});
// SEQUENCE 04 — the new Nico (shots 016-023)
E(43, 'B', 'close', 'n0', {sc: 'bath', e: 'sleepy', w: 1, rev: 1, ...DAY, tr: 'whip'});
E(44, 'B', 'close', 'n0,n0', {sc: 'bath', mirror: 1, e: 'sleepy', ...DAY});
E(45, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, e: 'surprised', ...DAY});
E(46, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'awe', ...DAY});
E(47, 'B', 'close', 'n1', {sc: 'bath', rev: 1, e: 'surprised', gs: 'up', ...DAY});
E(48, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'awe', ...DAY});
E(49, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, e: 'confused', ...DAY});
E(50, 'B', 'close', 'n1', {sc: 'bath', rev: 1, e: 'awe', g: 'camera', ...DAY});
E(51, 'B', 'close', 'n1', {sc: 'bath', rev: 1, h: 1, e: 'surprised', g: 'down', ...DAY});
E(52, 'B', 'close', 'n1', {sc: 'bath', rev: 1, h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'timer', lines: ['TRASFORMAZIONE ATTIVA', 'ON'], to: 100}});
E(53, 'B', 'close', 'n1', {sc: 'bath', rev: 1, h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'timer', lines: ['TEMPO RIMANENTE', '6g 23h'], to: 99}});
E(54, 'B', 'close', 'n1', {sc: 'bath', rev: 1, e: 'confused', g: 'camera', ...DAY});
E(55, 'C', 'close', 'n1', {sc: 'corNico', e: 'neutral', w: 1, ...DAY, at: [-0.6, -1.0], tr: 'whip'});
E(56, 'C', 'wide', 'n1', {sc: 'corNico', e: 'neutral', w: 1, ...DAY});
E(57, 'C', 'two', 'g,h', {sc: 'corGirls', e: 'surprised', e2: 'awe', ...DAY});
E(58, 'C', 'close', 'g,h', {sc: 'corGirls', e: 'sly', g: 'partner', ...DAY});
E(59, 'C', 'two', 'g,h', {sc: 'corGirls', sp: 0, e: 'surprised', e2: 'awe', ...DAY});
E(60, 'C', 'close', 'h,g', {sc: 'corGirls', e: 'surprised', ...DAY});
E(61, 'C', 'close', 'h,g', {sc: 'corGirls', sp: 0, e: 'awe', ...DAY});
E(62, 'A', 'wide', 'n1', {sc: 'aulaNL', w: 1, e: 'shy', ...DAY, at: [-3.3, -3.5], tr: 'whip'});
E(63, 'A', 'close', 'l,n1', {sc: 'aulaNL', e: 'surprised', g: 'partner', ...DAY});
E(64, 'A', 'two', 'l,n1', {sc: 'aulaNL', sp: 0, e: 'excited', e2: 'shy', gs: 'shrug', ...DAY});
E(65, 'A', 'close', 'n1,l', {sc: 'aulaNL', sp: 0, e: 'confused', ...DAY});
E(66, 'A', 'close', 'l,n1', {sc: 'aulaNL', sp: 0, e: 'excited', ...DAY});
E(67, 'A', 'wide', 's,n1', {sc: 'aulaNS', w: 1, e: 'happy', ...DAY});
E(68, 'A', 'close', 's,n1', {sc: 'aulaNS', sp: 0, e: 'happy', ...DAY});
E(69, 'A', 'close', 'n1,s', {sc: 'aulaNS', e: 'shy', g: 'partner', ...DAY});
E(70, 'A', 'close', 'n1,s', {sc: 'aulaNS', sp: 0, e: 'shy', ...DAY});
E(71, 'A', 'close', 's,n1', {sc: 'aulaNS', e: 'happy', ...DAY});
E(72, 'A', 'close', 's,n1', {sc: 'aulaNS', sp: 0, e: 'smug', ...DAY});
E(73, 'A', 'ots', 'n1,s', {sc: 'aulaNS', e: 'awe', g: 'partner', ...DAY});
E(74, 'A', 'close', 'n1', {sc: 'aulaNS', e: 'proud', g: 'camera', ...DAY});
// SEQUENCE 05 — sudden popularity (shots 024-028)
E(75, 'C', 'wide', 'n1', {sc: 'corNico', e: 'proud', w: 1, ...DAY, tr: 'whip'});
E(76, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'feed', from: 312, to: 1240, lines: ['nico', 'Nuova richiesta: Giulia', 'Nuova richiesta: Chiara', 'Nuova richiesta: Martina']}});
E(77, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['Giulia'], items: [{text: 'Ciao Nico!'}]}});
E(78, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['Giulia'], items: [{text: 'Ciao Nico!'}, {text: 'Ma sei single?'}]}});
E(79, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['Martina'], items: [{text: 'Ti ho mandato una foto'}, {text: 'Ci siamo già incontrati?'}]}});
E(80, 'C', 'wide', 'n1,h', {sc: 'corNico', e: 'neutral', e2: 'happy', ...DAY});
E(81, 'C', 'close', 'h,n1', {sc: 'corNico', sp: 0, e: 'happy', ...DAY});
E(82, 'C', 'close', 'n1,h', {sc: 'corNico', e: 'confused', g: 'partner', ...DAY});
E(83, 'C', 'two', 'n1,h', {sc: 'corNico', e: 'surprised', e2: 'happy', ...DAY});
E(84, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'proud', g: 'down', ...DAY, screen: {kind: 'feed', from: 312, to: 4800, lines: ['nico', 'Nuovi follower: +4.488']}});
E(85, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'happy', g: 'down', ...DAY, screen: {kind: 'comments', lines: ['Notifiche', 'sofia.r ha messo mi piace alla tua storia', 'sofia.r ha messo mi piace a 4 foto']}});
E(86, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'excited', g: 'down', ...DAY});
E(87, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Che fai sabato sera?'}]}});
E(88, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'shy', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Che fai sabato sera?'}, {me: true, text: 'Non lo so ancora. Perché?'}]}});
E(89, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'awe', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Che fai sabato sera?'}, {me: true, text: 'Non lo so ancora. Perché?'}, {text: 'Vieni alla festa di Matteo. Ci sarò anch\'io.'}]}});
E(90, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'happy', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Che fai sabato sera?'}, {me: true, text: 'Non lo so ancora. Perché?'}, {text: 'Vieni alla festa di Matteo. Ci sarò anch\'io.'}]}});
E(93, 'A', 'two', 'n1,l', {sc: 'aulaNL', e: 'happy', e2: 'worried', ...DAY, tr: 'whip'});
E(94, 'A', 'close', 'l,n1', {sc: 'aulaNL', sp: 0, e: 'neutral', ...DAY});
E(95, 'A', 'close', 'n1,l', {sc: 'aulaNL', sp: 0, e: 'shy', ...DAY});
E(96, 'A', 'close', 'l,n1', {sc: 'aulaNL', sp: 0, e: 'deadpan', ...DAY});
E(97, 'A', 'close', 'n1,l', {sc: 'aulaNL', sp: 0, e: 'confused', ...DAY});
E(98, 'A', 'ots', 'l,n1', {sc: 'aulaNL', sp: 0, e: 'sad', g: 'away', ...DAY});
E(99, 'A', 'close', 'n1,l', {sc: 'aulaNL', e: 'smug', g: 'away', ...DAY});
E(100, 'C', 'wide', 'n1', {sc: 'corNico', e: 'proud', w: 1, ...DAY, tr: 'whip'});
E(101, 'C', 'close', 'n1', {sc: 'corNico', e: 'smug', g: 'camera', ...DAY});
// SEQUENCE 06 — first party / Sofia's game (shots 029-038)
E(102, 'P', 'wide', 'n1', {sc: 'partyNS', w: 1, e: 'shy', ...NIGHT, tr: 'whip', at: [-0.5, -2.2]});
E(103, 'P', 'wide', 'n1', {sc: 'partyNS', e: 'worried', g: 'away', ...NIGHT});
E(104, 'P', 'wide', 's,n1', {sc: 'partyNS', w: 1, e: 'happy', e2: 'surprised', ...NIGHT});
E(105, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'happy', ...NIGHT});
E(106, 'P', 'close', 'n1,s', {sc: 'partyNS', sp: 0, e: 'smug', ...NIGHT});
E(107, 'P', 'two', 's,n1', {sc: 'partyNS', e: 'laugh', e2: 'laugh', ...NIGHT});
E(108, 'P', 'two', 's,n1', {sc: 'partyNS', e: 'happy', e2: 'surprised', gs: 'hold', ...NIGHT});
E(109, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'sly', ...NIGHT});
E(110, 'P', 'close', 'n1,s', {sc: 'partyNS', sp: 0, e: 'happy', ...NIGHT});
E(111, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'neutral', ...NIGHT});
E(112, 'P', 'close', 'n1,s', {sc: 'partyNS', e: 'deadpan', g: 'away', ...NIGHT});
E(113, 'P', 'close', 'z,a', {sc: 'partyNS', e: 'smug', g: 'camera', ...NIGHT});
E(114, 'P', 'close', 's,n1', {sc: 'partyNS', e: 'bored', g: 'away', ...NIGHT});
E(115, 'P', 'close', 's,n1', {sc: 'partyNS', e: 'worried', ...NIGHT});
E(116, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'disgust', ...NIGHT});
E(117, 'P', 'close', 'n1,s', {sc: 'partyNS', sp: 0, e: 'confused', ...NIGHT});
E(118, 'P', 'close', 's,n1', {sc: 'partyNS', e: 'smug', ...NIGHT});
E(119, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'sly', ...NIGHT});
E(120, 'P', 'close', 'n1,s', {sc: 'partyNS', e: 'worried', g: 'partner', ...NIGHT});
E(121, 'P', 'close', 'n1,s', {sc: 'partyNS', sp: 0, e: 'confused', ...NIGHT});
E(122, 'P', 'close', 's,n1', {sc: 'partyNS', sp: 0, e: 'happy', gs: 'shrug', ...NIGHT});
E(123, 'P', 'close', 'n1,s', {sc: 'partyNS', e: 'worried', g: 'down', ...NIGHT});
E(124, 'P', 'wide', 'n1,s', {sc: 'partyNS', e: 'worried', g: 'away', ...NIGHT});
E(125, 'P', 'close', 'n1', {sc: 'partyNS', e: 'worried', g: 'camera', ...NIGHT});
E(126, 'P', 'wide', 'z', {sc: 'partyNS', e: 'smug', g: 'camera', ...NIGHT});
E(127, 'P', 'close', 'z', {sc: 'partyNS', e: 'deadpan', g: 'camera', ...NIGHT});
E(128, 'P', 'close', 'n1', {sc: 'partyNS', e: 'proud', g: 'partner', ...NIGHT});
E(129, 'P', 'close', 's', {sc: 'partyNS', h: 1, e: 'smug', g: 'down', ...NIGHT});
E(130, 'P', 'two', 's,n1', {sc: 'partyNS', e: 'happy', e2: 'happy', ...NIGHT});
E(132, 'P', 'close', 's', {sc: 'partyNS', h: 1, e: 'smug', g: 'down', ...NIGHT, screen: {kind: 'story', to: 640, lines: ['Finalmente qualcuno che mi capisce.']}});
E(133, 'P', 'close', 'n1', {sc: 'partyNS', h: 1, e: 'surprised', g: 'down', ...NIGHT, screen: {kind: 'story', to: 640, lines: ['Finalmente qualcuno che mi capisce.']}});
E(134, 'P', 'close', 'z', {sc: 'partyNS', e: 'disgust', g: 'away', r: 'shake', ...NIGHT});
E(135, 'P', 'close', 's', {sc: 'partyNS', h: 1, e: 'smug', g: 'down', ...NIGHT});
E(136, 'P', 'close', 'n1,s', {sc: 'partyNS', e: 'happy', g: 'partner', ...NIGHT});
E(137, 'P', 'close', 's', {sc: 'partyNS', h: 1, e: 'deadpan', g: 'down', ...NIGHT});
// SEQUENCE 07 — the overheard confession (shots 039-044)
E(138, 'C', 'wide', 'n1', {sc: 'corVend', e: 'tired', w: 1, ...DAY, tr: 'whip'});
E(139, 'C', 'wide', 's,a', {sc: 'corVend', e: 'happy', e2: 'laugh', ...DAY});
E(140, 'C', 'close', 'n1', {sc: 'corVend', w: 1, e: 'happy', ...DAY, at: [-0.5, -3.0]});
E(141, 'C', 'close', 'n1', {sc: 'corVend', e: 'worried', g: 'away', r: 'tilt', ...DAY, at: [-0.5, -3.0]});
E(142, 'C', 'two', 'a,s', {sc: 'corVend', sp: 0, e: 'excited', e2: 'smug', ...DAY});
E(143, 'C', 'close', 's,a', {sc: 'corVend', e: 'laugh', ...DAY});
E(144, 'C', 'two', 's,a', {sc: 'corVend', sp: 0, e: 'smug', e2: 'happy', ...DAY});
E(145, 'C', 'close', 'a,s', {sc: 'corVend', sp: 0, e: 'happy', ...DAY});
E(146, 'C', 'close', 's,a', {sc: 'corVend', sp: 0, e: 'sly', ...DAY});
E(147, 'C', 'two', 'a,b', {sc: 'corVend', e: 'laugh', e2: 'laugh', ...DAY});
E(148, 'C', 'close', 'b,s', {sc: 'corVend', sp: 0, e: 'sly', ...DAY});
E(149, 'C', 'close', 's,b', {sc: 'corVend', sp: 0, e: 'smug', ...DAY});
E(150, 'C', 'close', 'n1', {sc: 'corVend', e: 'sad', g: 'down', yaw: 0.15, ...DAY, at: [-0.5, -3.0]});
E(151, 'C', 'wide', 'n1', {sc: 'corNico', e: 'sad', w: 1, ...DAY});
E(152, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'notif', lines: ['sofia.r', 'Ti ha scritto']}});
E(153, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Ehi, stasera ci sei?'}]}});
E(154, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'deadpan', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Ehi, stasera ci sei?'}]}});
E(155, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Ehi, stasera ci sei?'}]}});
E(156, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Ehi, stasera ci sei?'}, {me: true, text: 'Lascia perdere.'}]}});
E(157, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{text: 'Ehi, stasera ci sei?'}, {me: true, text: 'Lascia perdere.'}, {text: 'Visualizzato  ✓✓'}]}});
E(158, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{me: true, text: 'Lascia perdere.'}, {text: 'Ma che ti prende?'}]}});
E(159, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'angry', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{me: true, text: 'Lascia perdere.'}, {text: 'Ma che ti prende?'}, {me: true, text: 'Lo sai benissimo.'}]}});
E(160, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'tired', g: 'down', ...DAY});
E(161, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'chat', lines: ['sofia.r'], items: [{me: true, text: 'Lo sai benissimo.'}, {text: 'Nico, non ti ho mai detto che stavamo insieme. Non montarti la testa.'}]}});
E(162, 'C', 'close', 'n1', {sc: 'corNico', e: 'sad', g: 'away', ...DAY});
E(163, 'C', 'close', 'n1', {sc: 'corNico', e: 'worried', g: 'camera', ...DAY});
E(164, 'C', 'wide', 'z,n1', {sc: 'corLor', w: 1, e: 'smug', e2: 'worried', ...DAY});
E(165, 'C', 'close', 'z,n1', {sc: 'corLor', sp: 0, e: 'smug', ...DAY});
E(166, 'C', 'close', 'n1,z', {sc: 'corLor', sp: 0, e: 'angry', ...DAY});
E(167, 'C', 'close', 'z,n1', {sc: 'corLor', e: 'smug', ...DAY});
E(168, 'C', 'ots', 'z,n1', {sc: 'corLor', sp: 0, e: 'smug', ...DAY});
E(169, 'C', 'close', 'n1,z', {sc: 'corLor', sp: 0, e: 'confused', ...DAY});
E(170, 'C', 'close', 'z,n1', {sc: 'corLor', sp: 0, e: 'deadpan', ...DAY});
E(171, 'C', 'wide', 'n1', {sc: 'corLor', e: 'sad', g: 'away', ...DAY});
E(172, 'C', 'close', 'n1', {sc: 'corLor', e: 'sad', g: 'down', ...DAY});
E(173, 'C', 'close', 'n1', {sc: 'corLor', e: 'jealous', g: 'away', ...DAY});
E(174, 'C', 'close', 'n1', {sc: 'corLor', e: 'worried', g: 'camera', ...DAY});
// SEQUENCE 08 — the internet turns on him (shots 045-050)
E(175, 'C', 'wide', 'n1', {sc: 'corNico', e: 'tired', w: 1, ...DAY, tr: 'whip'});
E(176, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'story', to: 1900, lines: ['Foto dalla festa di Matteo']}});
E(177, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'meme', lines: ['Aggiornamento disponibile', 'condiviso 312 volte']}});
E(178, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'neutral', g: 'down', ...DAY, screen: {kind: 'meme', lines: ['Aggiornamento disponibile', 'condiviso 312 volte']}});
E(179, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'meme', big: true, lines: ['Aggiornamento disponibile: Nico 2.0', 'condiviso 312 volte']}});
E(180, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'laugh', g: 'down', ...DAY, screen: {kind: 'meme', lines: ['Aggiornamento disponibile: Nico 2.0', 'condiviso 312 volte']}});
E(181, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'comments', lines: ['Commenti (1.204)', 'Ma è un\'altra persona?']}});
E(183, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'comments', lines: ['Commenti (1.204)', 'Ma è un\'altra persona?', 'Usa i filtri, è ovvio', 'Cosa si è fatto??']}});
E(185, 'C', 'close', 'n1', {sc: 'corNico', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'comments', lines: ['Commenti (1.204)', 'Usa i filtri, è ovvio', 'Cosa si è fatto??', 'Ma Sofia è davvero la sua ragazza?']}});
E(186, 'A', 'wide', 'n1', {sc: 'aulaNL', e: 'worried', phones: 1, w: 1, ...DAY, at: [-3.3, -3.5]});
E(187, 'A', 'ots', 'n1,l', {sc: 'aulaNL', e: 'worried', g: 'camera', phones: 1, ...DAY});
E(188, 'N', 'close', 'n1', {sc: 'bed', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'chat', lines: ['Leo'], items: [{text: 'Ci vediamo da me sabato?'}, {me: true, text: 'Ok, ti scrivo'}, {text: 'Ultimo accesso: 2 giorni fa'}]}});
E(189, 'X', 'wide', 'n1,l', {sc: 'piazzaLN', w: 1, e: 'worried', e2: 'deadpan', ...DAY, tr: 'whip'});
E(190, 'X', 'close', 'n1,l', {sc: 'piazzaLN', sp: 0, e: 'shy', ...DAY});
E(191, 'X', 'close', 'l,n1', {sc: 'piazzaLN', e: 'deadpan', g: 'partner', ...DAY});
E(192, 'X', 'close', 'l,n1', {sc: 'piazzaLN', sp: 0, e: 'sad', ...DAY});
E(193, 'X', 'close', 'n1,l', {sc: 'piazzaLN', sp: 0, e: 'worried', ...DAY});
E(194, 'X', 'close', 'l,n1', {sc: 'piazzaLN', sp: 0, e: 'sad', ...DAY});
E(195, 'X', 'close', 'n1,l', {sc: 'piazzaLN', e: 'sad', g: 'down', ...DAY});
E(196, 'X', 'close', 'l,n1', {sc: 'piazzaLN', e: 'deadpan', g: 'away', gs: 'hold', ...DAY});
E(197, 'X', 'close', 'l,n1', {sc: 'piazzaLN', sp: 0, e: 'deadpan', ...DAY});
E(198, 'X', 'wide', 'n1', {sc: 'piazzaLN', e: 'sad', g: 'away', ...DAY});
E(199, 'N', 'close', 'n1', {sc: 'bed', w: 1, e: 'tired', ...NIGHT, tr: 'whip'});
E(200, 'N', 'close', 'n1', {sc: 'bed', h: 1, e: 'tired', g: 'down', ...NIGHT, screen: {kind: 'timer', lines: ['TRASFORMAZIONE ATTIVA', 'ON'], to: 20}});
E(201, 'N', 'close', 'n1', {sc: 'bed', h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'timer', lines: ['TEMPO RIMANENTE', '1g 12h'], to: 20}});
E(202, 'N', 'close', 'n1', {sc: 'bed', h: 1, e: 'sad', g: 'camera', ...NIGHT});
// SEQUENCE 09 — final party / the timer expires (shots 051-059)
E(203, 'P', 'wide', 'n1', {sc: 'partyEdge', w: 1, e: 'tired', ...NIGHT, tr: 'whip'});
E(204, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'tired', g: 'down', ...NIGHT, yaw: -0.3});
E(205, 'P', 'wide', 'n1', {sc: 'partyEdge', e: 'worried', g: 'away', ...NIGHT});
E(206, 'P', 'two', 's,z', {sc: 'partySZ', e: 'happy', e2: 'smug', ...NIGHT});
E(207, 'P', 'close', 's,z', {sc: 'partySZ', e: 'deadpan', g: 'camera', ...NIGHT});
E(208, 'P', 'two', 's,z', {sc: 'partySZ', e: 'happy', e2: 'smug', ...NIGHT});
E(209, 'P', 'two', 'z,s', {sc: 'partySZ', e: 'smug', e2: 'happy', gs: 'hold', ...NIGHT});
E(210, 'P', 'close', 's,z', {sc: 'partySZ', e: 'smug', ...NIGHT});
E(211, 'P', 'close', 'n0', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT});
E(212, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'story', to: 12, lines: ['sofia.r ha pubblicato un video']}});
E(213, 'P', 'two', 's,a', {sc: 'sofa', phone: 'video', e: 'laugh', e2: 'laugh', ...NIGHT});
E(214, 'P', 'two', 's,a', {sc: 'sofa', phone: 'video', sp: 0, e: 'smug', e2: 'laugh', ...NIGHT});
E(215, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'comments', lines: ['Commenti']}});
E(216, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'comments', lines: ['Commenti', 'Povero Nico.']}});
E(217, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'comments', lines: ['Commenti', 'Povero Nico.', 'Ma davvero pensava che lei fosse interessata?']}});
E(218, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'sad', g: 'down', ...NIGHT, screen: {kind: 'comments', lines: ['Commenti', 'Povero Nico.', 'Ma davvero pensava che lei fosse interessata?', 'Che figura.']}});
E(219, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'timer', big: true, lines: ['TRASFORMAZIONE IN SCADENZA', '7 MIN', 'hot'], to: 12}});
E('219.3', 'P', 'wide', 'n1', {sc: 'partyEdge', e: 'tired', g: 'away', ...NIGHT, empty: 1, yaw: -0.2});
E(220, 'P', 'close', 'n1', {sc: 'partyEdge', h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'timer', big: true, lines: ['TRASFORMAZIONE IN SCADENZA', '0:30', 'hot'], to: 3}});
E(221, 'B', 'close', 'n1', {sc: 'bath', w: 1, rev: 1, e: 'worried', ...NIGHT, tr: 'whip'});
E(222, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, e: 'worried', ...NIGHT});
E(223, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'sad', ...NIGHT});
E(224, 'B', 'close', 'n1', {sc: 'bath', rev: 1, e: 'sad', g: 'camera', ...NIGHT});
E(225, 'B', 'close', 'n1', {sc: 'bath', rev: 1, h: 1, e: 'worried', g: 'down', ...NIGHT, screen: {kind: 'timer', big: true, lines: ['TRASFORMAZIONE IN SCADENZA', '0:10', 'hot'], to: 1}});
E(226, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, e: 'surprised', ...NIGHT});
E(227, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'terrified', title: {words: ['3']}, ...NIGHT});
E(228, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'terrified', title: {words: ['2']}, ...NIGHT});
E(229, 'B', 'close', 'n1,n1', {sc: 'bath', mirror: 1, cl: 1, e: 'sad', title: {words: ['1']}, ...NIGHT});
E(230, 'B', 'close', 'n0,n0', {sc: 'bath', mirror: 1, cl: 1, e: 'sad', ...NIGHT});
E(231, 'B', 'close', 'n0', {sc: 'bath', rev: 1, h: 1, e: 'deadpan', g: 'down', ...NIGHT, screen: {kind: 'black', lines: ['TRASFORMAZIONE TERMINATA']}});
E(232, 'P', 'close', 'n0', {sc: 'partyEdge', w: 1, e: 'sad', ...NIGHT, tr: 'whip', at: [-0.8, -2.2]});
E(233, 'P', 'wide', 'n0', {sc: 'partySZ', e: 'sad', g: 'down', ...NIGHT});
E(234, 'P', 'two', 'b,a', {sc: 'partySZ', e: 'sly', e2: 'surprised', ...NIGHT});
E(235, 'P', 'close', 'b,a', {sc: 'partySZ', sp: 0, e: 'confused', ...NIGHT});
E(236, 'P', 'close', 'm', {sc: 'partySZ', e: 'laugh', ...NIGHT});
E(237, 'P', 'close', 's,z', {sc: 'partySZ', e: 'deadpan', g: 'camera', ...NIGHT});
E(238, 'P', 'two', 's,z', {sc: 'partySZ', e: 'smug', e2: 'smug', ...NIGHT});
E(239, 'P', 'close', 'n0', {sc: 'partySZ', e: 'sad', g: 'away', ...NIGHT});
E(240, 'P', 'wide', 'n0', {sc: 'partySZ', e: 'sad', g: 'down', ...NIGHT});
E(241, 'P', 'wide', 'n0', {sc: 'partyEdge', e: 'sad', g: 'down', ...NIGHT, yaw: 0.25});
// SEQUENCE 10 — Monday / the next transformation (shots 060-067)
E(242, 'A', 'wide', 'n0', {sc: 'aulaMon', e: 'tired', ...DAY, tr: 'whip'});
E(243, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'tired', g: 'away', yaw: -0.5, ...DAY});
E(244, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'feed', from: 4800, to: 3900, lines: ['nico']}});
E(245, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'comments', lines: ['Video di Sofia', '100.000+ visualizzazioni', 'Povero Nico.', 'Che figura.']}});
E(246, 'A', 'wide', 'n0,l', {sc: 'aulaMon', e: 'sad', e2: 'sad', ...DAY});
E(247, 'A', 'close', 'l', {sc: 'aulaMon', e: 'sad', g: 'away', ...DAY});
E(248, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'sad', g: 'away', ...DAY});
E(249, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'worried', g: 'down', ...DAY});
E(250, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'notif', lines: ['App', 'Nuova notifica']}});
E(251, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'notif', lines: ['App', 'Nuova notifica']}});
E(252, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'deadpan', g: 'down', ...DAY, screen: {kind: 'ending', lines: ['APP', 'La tua prova è terminata.']}});
E(254, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'ask', to: 0, lines: ['Vuoi assegnare la prossima trasformazione a qualcun altro?']}});
E(255, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'deadpan', g: 'down', ...DAY, screen: {kind: 'ask', to: 0, lines: ['Vuoi assegnare la prossima trasformazione a qualcun altro?']}});
E(256, 'A', 'close', 'n0', {sc: 'aulaMon', h: 1, e: 'sad', g: 'down', ...DAY, screen: {kind: 'black', lines: ['']}});
E(257, 'A', 'wide', 'f,n0', {sc: 'aulaMon', e: 'worried', e2: 'sad', ...DAY});
E(258, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'shy', g: 'down', ...DAY});
E(259, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'confused', g: 'down', ...DAY, screen: {kind: 'ad', lines: ['Vuoi diventare il ragazzo più attraente della scuola?', 'PROVA GRATUITA — 7 GIORNI']}});
E(260, 'A', 'ots', 'n0,f', {sc: 'aulaMon', e: 'worried', g: 'partner', ...DAY});
E(261, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'ad', lines: ['Vuoi diventare il ragazzo più attraente della scuola?', 'PROVA GRATUITA — 7 GIORNI']}});
E(262, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'worried', g: 'down', ...DAY});
E(263, 'A', 'close', 'f', {sc: 'aulaMon', e: 'shy', g: 'camera', yaw: 0.3, ...DAY});
E(264, 'A', 'wide', 'f', {sc: 'aulaMon', e: 'sad', g: 'away', ...DAY});
E(265, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'worried', g: 'down', ...DAY, screen: {kind: 'ask', lines: ['Vuoi attivare la trasformazione?']}});
E(266, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'surprised', g: 'down', ...DAY, screen: {kind: 'black', lines: ['']}});
E(268, 'A', 'close', 'f', {sc: 'aulaMon', h: 1, e: 'neutral', g: 'down', ...DAY, screen: {kind: 'black', lines: ['Nuova trasformazione attivata.']}});
E(269, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'sad', g: 'camera', ...DAY});
E(270, 'A', 'wide', 'f,n0', {sc: 'aulaMon', e: 'neutral', e2: 'sad', ...DAY});
E(271, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'deadpan', g: 'camera', ...DAY});
E(272, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'neutral', g: 'camera', ...DAY});
E(273, 'A', 'close', 'n0', {sc: 'aulaMon', e: 'neutral', g: 'camera', ...DAY, screen: {kind: 'ending', lines: ['E TU?', 'Scrivi la tua risposta nei commenti.']}});

/* ------------------------------------------------------------------ compile */
const idx = spec.map((s) => anchorIdx(s.anchor));
for (let i = 1; i < idx.length; i++) if (idx[i] <= idx[i - 1]) throw new Error(`spec anchors must increase (entry ${i}: ${spec[i].anchor})`);
const bounds = idx.map((a, i) => {
  if (i === 0) return 0;
  const t = ts[a], pe = te[a - 1];
  return t - pe > 0.5 ? pe + Math.min(0.3, (t - pe) / 2) : t - 0.03;
});
const beats = spec.map((s, i) => {
  const start = +bounds[i].toFixed(3), end = +(i + 1 < spec.length ? bounds[i + 1] : stt.duration).toFixed(3);
  const text = toks.slice(idx[i], i + 1 < spec.length ? idx[i + 1] : n).map((t) => lines[t.li].split(/\s+/).filter(Boolean)[t.wi]).join(' ').replace(/[«»]/g, '');
  const o = s.o, cast = s.cast;
  const b = {start, end, text, env: ENVN[s.env], framing: s.fr, cast: cast.map((c) => CAST[c])};
  const sc = o.sc && SC[o.sc];
  const p0 = sc?.[cast[0]], p1 = sc?.[cast[1]];
  if (s.env !== 'X') {
    if (p0) { b.at = o.at ?? [p0[0], p0[1]]; b.pose = o.pose ?? p0[2]; } else if (o.at) b.at = o.at;
    if (p1) { b.at2 = o.at2 ?? [p1[0], p1[1]]; b.pose2 = o.pose2 ?? p1[2]; } else if (o.at2) b.at2 = o.at2;
    // 180-degree rule: the camera side follows the screen position of the partner
    if (b.at && b.at2 && o.side === undefined) b.side = b.at2[0] >= b.at[0] ? 1 : -1;
  } else if (p0 && p1) b.side = p1[0] >= p0[0] ? 1 : -1;
  for (const [k, kk] of Object.entries(OPT)) if (o[k] !== undefined) b[kk] = o[k];
  if (o.h) b.hold = true; if (o.w) b.walk = true; if (o.rev) b.rev = true; if (o.mirror) b.mirror = true; if (o.cl) b.close = true;
  if (o.phone) b.phone = o.phone; if (o.screen) b.screen = o.screen; if (o.title) b.title = o.title; if (o.empty) b.empty = true; if (o.phones) b.phones = true;
  if (s.env === 'B' && !o.mirror) { b.pose = 'stand'; }
  if (o.mirror) { delete b.pose; delete b.pose2; delete b.at; delete b.at2; delete b.side; }
  if (s.env === 'X') { delete b.at; delete b.at2; delete b.pose; delete b.pose2; }
  b.seed = 1000 + i * 13;
  return b;
});
const sb = {title: 'E se diventassi il ragazzo più attraente della scuola… per 7 giorni?', channel: 'italiano', fps: 30, audio: 'audio/narration.wav', captions: false, beats};
fs.writeFileSync(outF, JSON.stringify(sb, null, 1));
const d = beats.map((b) => b.end - b.start);
console.log(`beats=${beats.length}  total=${beats.at(-1).end.toFixed(2)}s  min=${Math.min(...d).toFixed(2)}  max=${Math.max(...d).toFixed(2)}  median=${[...d].sort((a, b) => a - b)[d.length >> 1].toFixed(2)}`);
