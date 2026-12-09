// transcript.tsv -> episodes/<name>.json  (a first-draft storyboard, one beat per narration phrase)
//   node scripts/storyboard-from-transcript.mjs analysis/transcript.tsv episodes/mine.json [--cast=bnApu,bnSchoolBoy,bnSchoolGirl] [--lang=bn|en|it] [--channel=night-toon|italiano]
// Heuristics only: it gets TIMING right (the hard part, see docs/AUDIT_V3.md §2) and proposes env/framing/orb/emo from keywords
// (English, Bangla AND Italian packs — v3 only knew English, so a Bangla script came out as 100 % cafeteria close/ots/two).
// v5: JS `\b` is ASCII-only (it breaks inside è / città / perché), so the Italian pack uses Unicode look-arounds via T().
// YOU then art-direct: cast, emotions, inserts, stamps.  Run  node scripts/storyboard-lint.mjs episodes/mine.json  before rendering.
import fs from 'node:fs';
const [, , inp, outp = 'episodes/draft.json', ...rest] = process.argv;
const opt = (k, d) => (rest.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
if (!inp || !fs.existsSync(inp)) { console.error('usage: storyboard-from-transcript.mjs transcript.tsv out.json [--cast=a,b,c] [--lang=bn|en|it] [--channel=id]'); process.exit(1); }
const channel = opt('channel', 'night-toon'), lang = opt('lang', JSON.parse(fs.readFileSync(`channels/${channel}.json`, 'utf8')).lang);
const cast = opt('cast', {bn: 'bnApu,bnSchoolBoy,bnSchoolGirl', it: 'itRagazzo,itNonna,itBarista,itMamma'}[lang] || 'curlKid,bunGirl,longGirl').split(',');
const T = (alts, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${alts})(?![\\p{L}\\p{M}\\p{N}])`, flags);
const BN_DIG = '০১২৩৪৫৬৭৮৯';
const toLatin = (s) => s.replace(/[০-৯]/g, (d) => BN_DIG.indexOf(d));
const rows = fs.readFileSync(inp, 'utf8').split('\n').filter((l) => l.trim()).map((l) => { const [s, e, ...t] = l.split('\t'); return {s: +s, e: +e, t: t.join(' ').trim()}; }).filter((r) => Number.isFinite(r.s) && Number.isFinite(r.e) && r.e > r.s);
if (!rows.length) { console.error('transcript is empty or malformed'); process.exit(1); }
// merge fragments shorter than 1.2 s into the previous phrase (reference p10 shot = 1.4 s); cap merged beat at 4.5 s
const ph = [];
for (const r of rows) { const p = ph[ph.length - 1]; if (p && r.e - r.s < 1.2 && r.e - p.s < 4.5) { p.e = r.e; p.t += ' ' + r.t; } else ph.push({...r}); }
const PACK = {
  en: {
    env: [[/\b(bus|stop|window|ride)\b/i, 'bus'], [/\b(hallway|locker|corridor|bell)\b/i, 'hallway'], [/\b(stage|spotlight|showcase|auditorium|circle|song|applause)\b/i, 'stage']],
    insert: /\b(study|studies|scientist|psycholog|experiment|researchers?|notebook|column|table)\b/i,
    cite: /\b(study|studies|scientists|psychologists)\b/i,
    wide: /\b(room|cafeteria|hallway|school|everyone|every)\b/i,
    orbs: [/\b(light|lights|timer|timers)\b/i, /\b(every|each|all|hundred|\d{3})\b/i],
    num: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven) (second|seconds|minutes?)\b/i,
  },
  it: {
    defEnv: 'caffe',
    env: [[T('gelato|gelateria|gelataio|cono|coppetta|gusto|gusti'), 'gelateria'], [T('terrazza|terrazzo|tetto|tramonto|panorama|aperitivo|lucine|bucato|limoni|limone'), 'terrazza'], [T('canale|gondola|gondoliere|venezia|ponte|laguna|acqua'), 'canale'], [T('pizzeria|forno a legna|pizzaiolo|margherita|impasto'), 'pizzeria'], [T('trattoria|ristorante|pasta|spaghetti|cena|pranzo|tavola|vino|pizza|pizzeria|tiramisù|forno'), 'trattoria'], [T('mercato|bancarella|bancarelle|frutta|verdura|pomodori|prezzo|prezzi|chilo|venditore'), 'mercato'], [T('stazione|treno|binario|valigia|valigie|partenza|biglietto|capotreno|vagone'), 'stazione'], [T('vicolo|vicoli|bucato|panni|vespa|stradina|scooter|gatto|stendere|stesi'), 'vicolo'], [T('piazza|strada|fuori|campanile|fontana|sera|tramonto|passeggiata|chiesa'), 'piazza'], [T('bar|caffè|caffe|espresso|cornetto|bancone|tazzina|banco'), 'caffe'], [T('palco|teatro|riflettore|applausi|canzone|sipario|spettacolo'), 'stage'], [T('autobus|pullman|finestrino|fermata|viaggio'), 'bus']],
    insert: T('studio|studi|ricerca|ricercatori|scienziati|psicolog\\w*|esperimento|quaderno|lista|tabella|colonna|appunti|numeri'),
    cite: T('studio|studi|ricerca|ricercatori|scienziati|psicolog\\w*'),
    wide: T('piazza|tutti|ognuno|ogni|intero|tutta|famiglia|città'),
    orbs: [T('luce|luci|timer|orologio|orologi|contatore'), T('ogni|tutti|tutte|ovunque|cento|mille|\\d{3}')],
    num: T('(\\d+|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici) (second[oi]|minut[oi])'),
  },
  bn: {
    env: [[/বাস|জানালা|স্টপ|যাত্রা/, 'bus'], [/করিডর|বারান্দা|লকার|ঘণ্টা|হলওয়ে/, 'hallway'], [/মঞ্চ|স্টেজ|আলো ফেলা|স্পটলাইট|গান|করতালি|অডিটোরিয়াম/, 'stage']],
    insert: /গবেষণা|বিজ্ঞানী|মনোবিজ্ঞানী|পরীক্ষা|সমীক্ষা|খাতা|তালিকা|টেবিল|পরিসংখ্যান/,
    cite: /গবেষণা|বিজ্ঞানী|মনোবিজ্ঞানী|সমীক্ষা/,
    wide: /ক্যান্টিন|স্কুল|সবাই|সকলে|প্রত্যেক|পুরো/,
    orbs: [/আলো|ঘড়ি|টাইমার/, /প্রতিটি|প্রত্যেক|সব|শত|হাজার|\d{3}/],
    num: /(\d+|এক|দুই|তিন|চার|পাঁচ|ছয়|সাত|আট|নয়|দশ) (সেকেন্ড|মিনিট)/,
  },
}[lang] || null;
if (!PACK) { console.error(`no keyword pack for --lang=${lang} (have en, bn, it): add one in PACK`); process.exit(1); }
const NUM = {uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10};
const grid = ['close', 'ots', 'two']; // close/ots/two dominate; wide & insert are punctuation
let wideAt = 0, insAt = 0, prevFraming = '';
const beats = ph.map((p, i) => {
  const text = toLatin(p.t);
  const env = (PACK.env.find(([re]) => re.test(p.t)) || [, PACK.defEnv || 'cafeteria'])[1];
  let framing = grid[i % grid.length];
  if ((PACK.insert.test(p.t) && p.s - insAt > 20) || p.s - insAt > 30) { framing = 'insert'; insAt = p.s; }
  else if (p.s - wideAt > 25 && PACK.wide.test(p.t)) { framing = 'wide'; wideAt = p.s; }
  else if (PACK.orbs[0].test(p.t) && PACK.orbs[1].test(p.t)) framing = 'orbs';
  if (framing === prevFraming && framing !== 'insert') framing = grid[(i + 1) % grid.length]; // never the same framing twice in a row
  prevFraming = framing;
  const b = {start: +p.s.toFixed(2), end: +p.e.toFixed(2), text: p.t, env, framing, cast: [cast[0], cast[1 + (i % Math.max(1, cast.length - 1))] ?? cast[0]]};
  const m = text.match(PACK.num) || p.t.match(PACK.num);
  if (m) b.orb = (NUM[m[1].toLowerCase()] ?? +toLatin(m[1])) * (/minut|minute|মিনিট/i.test(m[2]) ? 60 : 1);
  if (PACK.cite.test(p.t)) b.tag = 'TODO citation, year';
  if (/\?|\u061f/.test(p.t)) b.react2 = 'tilt';
  if (framing === 'insert') b.insert = {kind: 'notebook', lines: ['TODO — write the column the narration is reading']};
  return b;
});
for (let i = 1; i < beats.length; i++) beats[i].start = beats[i - 1].end; // contiguous
const med = [...beats.map((b) => b.end - b.start)].sort((a, b) => a - b)[beats.length >> 1];
fs.mkdirSync(outp.includes('/') ? outp.slice(0, outp.lastIndexOf('/')) : '.', {recursive: true});
fs.writeFileSync(outp, JSON.stringify({title: 'draft', channel, captions: false, beats}, null, 1));
console.log(`${beats.length} beats -> ${outp}  (median ${med.toFixed(2)} s, lang ${lang}, channel ${channel})`);
