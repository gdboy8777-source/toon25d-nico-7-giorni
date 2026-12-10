/**
 * Acting layer (v4) — turns "what the narration says" into believable performance for the 2-D ink rig.
 *
 * Ported IDEAS (not the art) from the user's Bangla "ছায়া-কাট Studio" engine (behaviour.ts / perform.ts):
 *   meaning + emotion + personality -> gesture (never the same twice in a row, stillness is acting too),
 *   listener micro-reactions at phrase ends, deterministic seeds, speech envelope for the mouth.
 * Rendered in the REFERENCE look (docs/CHANNEL_STYLE.md): pale ink faces in a 3-D lit world.
 *
 * Everything here is a pure function of (beat, duration, seed): same storyboard -> same frames (CI-safe).
 */
import type {Face, Arms} from '../style/characterCanvas';
import {K, Keyed, rng, ease} from '../style/util';

export type Emotion = 'neutral' | 'happy' | 'smug' | 'shy' | 'worried' | 'surprised' | 'sad' | 'bored' | 'laugh' | 'sleepy' | 'sing' | 'sly'
  /** v7 */
  | 'angry' | 'awe' | 'wink' | 'cry' | 'disgust' | 'shout' | 'pout'
  /** v8 */
  | 'love' | 'dizzy' | 'terrified' | 'deadpan' | 'excited' | 'embarrassed' | 'proud' | 'confused' | 'relieved' | 'jealous' | 'tired'
  | 'hungry' | 'scheming' | 'determined' | 'joycry' | 'nervous' | 'gasp' | 'gloom'
  /** v9 */
  | 'cheeky' | 'kiss' | 'awkward' | 'stunned' | 'rage' | 'sob' | 'puppy' | 'evil' | 'suspicious' | 'giggle' | 'dreamy' | 'yum' | 'whistle'
  /** v12 */
  | 'eyeroll' | 'panic' | 'starstruck' | 'cringe' | 'mischief' | 'freezing' | 'heroic' | 'blissful'
  /** v13 */
  | 'passionate' | 'offended' | 'tipsy' | 'pensive' | 'flirty' | 'nostalgic'
  /** v14 */
  | 'chefkiss' | 'scandalized' | 'triumphant' | 'skeptical' | 'sheepish' | 'wistful' | 'grumpy' | 'ecstatic'
  /** v15 */
  | 'operatic' | 'stagefright' | 'moved' | 'swoon' | 'haughty';
export type Reaction = 'nod' | 'shake' | 'gasp' | 'tilt' | 'none';
export type Gaze = 'partner' | 'camera' | 'away' | 'down';

export const EMOTION_FACE: Record<Emotion, Face> = {
  neutral: 'neutral', happy: 'smile', smug: 'smug', shy: 'shy', worried: 'worried', surprised: 'surprise',
  sad: 'sad', bored: 'bored', laugh: 'laugh', sleepy: 'sleep', sing: 'sing', sly: 'sly',
  angry: 'angry', awe: 'awe', wink: 'wink', cry: 'cry', disgust: 'disgust', shout: 'shout', pout: 'pout',
  love: 'love', dizzy: 'dizzy', terrified: 'terrified', deadpan: 'deadpan', excited: 'excited', embarrassed: 'embarrassed', proud: 'proud', confused: 'confused',
  relieved: 'relieved', jealous: 'jealous', tired: 'tired', hungry: 'hungry', scheming: 'scheming', determined: 'determined', joycry: 'joycry', nervous: 'nervous',
  gasp: 'gasp', gloom: 'gloom',
  cheeky: 'cheeky', kiss: 'kiss', awkward: 'awkward', stunned: 'stunned', rage: 'rage', sob: 'sob', puppy: 'puppy', evil: 'evil', suspicious: 'suspicious',
  giggle: 'giggle', dreamy: 'dreamy', yum: 'yum', whistle: 'whistle',
  eyeroll: 'eyeroll', panic: 'panic', starstruck: 'starstruck', cringe: 'cringe', mischief: 'mischief', freezing: 'freezing', heroic: 'heroic', blissful: 'blissful',
  passionate: 'passionate', offended: 'offended', tipsy: 'tipsy', pensive: 'pensive', flirty: 'flirty', nostalgic: 'nostalgic',
  chefkiss: 'chefkiss', scandalized: 'scandalized', triumphant: 'triumphant', skeptical: 'skeptical', sheepish: 'sheepish', wistful: 'wistful', grumpy: 'grumpy', ecstatic: 'ecstatic',
  operatic: 'operatic', stagefright: 'stagefright', moved: 'moved', swoon: 'swoon', haughty: 'haughty',
};

export interface Personality {
  /** 0..1 how often a beat gets a visible gesture */
  gestureRate: number;
  /** blink interval range, seconds (humans: 2-6 s, irregular) */
  blink: [number, number];
  /** 0..1 chance of a listener nod / tilt */
  nodder: number;
  /** 0..1 chance the eyes leave the base gaze to glance at the partner */
  glance: number;
  /** how long an expression change takes to start after the cut (s) */
  reaction: number;
}
export const DEFAULT_PERSONALITY: Personality = {gestureRate: 0.45, blink: [2.2, 5.2], nodder: 0.5, glance: 0.45, reaction: 0.35};
/** per-LOOK overrides: tune a character's acting without touching the rig */
export const PERSONALITIES: Record<string, Partial<Personality>> = {
  bunGirl: {gestureRate: 0.6, glance: 0.6},
  curlKid: {nodder: 0.7, reaction: 0.25},
  glassesKid: {gestureRate: 0.35, blink: [1.8, 4.2]},
  bnNani: {gestureRate: 0.25, blink: [3, 6.5], reaction: 0.5},
  bnShopkeeper: {gestureRate: 0.7},
  itNonna: {gestureRate: 0.5, blink: [3, 6.5], reaction: 0.5},
  itNonno: {gestureRate: 0.55, blink: [3, 6], reaction: 0.45},
  itBarista: {gestureRate: 0.8, glance: 0.5},
  itMamma: {gestureRate: 0.75, nodder: 0.6},
  itTifoso: {gestureRate: 0.85, reaction: 0.2},
  itRagazza: {gestureRate: 0.65, glance: 0.6},
  itRagazzo: {gestureRate: 0.5, nodder: 0.6},
  itNerd: {gestureRate: 0.4, blink: [1.8, 4.2]},
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ----------------------------------------------------------- text understanding (Bangla + English + Italian) */
/**
 * v5: JS `\b` is ASCII-only. Two consequences found in the audit:
 *   - the Bangla pattern `না\b` could NEVER match (Bengali letters are not \w, so there is no boundary after them);
 *   - Italian words with accents (è, città, perché, così) would be cut in the middle by `\b`.
 * `tok()` uses Unicode-aware look-arounds instead.  Bangla stems stay substring patterns (the language inflects by suffix).
 */
const tok = (alts: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${alts})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');
const any = (...res: RegExp[]) => ({test: (s: string) => res.some((r) => r.test(s))});

const DIGIT = any(/[0-9০-৯]/, tok('one|two|three|four|five|six|seven|eight|nine|ten|hundred'), /এক|দুই|তিন|চার|পাঁচ|ছয়|সাত|আট|নয়|দশ|শত|হাজার|বছর|মাস/,
  tok('uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|cento|mille|anni|anno|mesi|mese|giorni|giorno|secondi|minuti|ore'));
const SELF = any(tok('i|me|my|we|our'), /আমি|আমার|আমাকে|আমরা/, tok('io|me|mi|mio|mia|miei|mie|noi|nostro|nostra'));
const GREET = any(tok('hi|hello|hey|bye|wave'), /হ্যালো|সালাম|নমস্কার|বিদায়/, tok('ciao|salve|buongiorno|buonasera|buonanotte|arrivederci|addio'));
const NEG = any(tok("no|never|not|didn't|can't|nobody|nothing|alone"), /না(?![\p{L}\p{M}])|কখনো|কেউ না|একা|নেই/u, tok('mai|nessuno|nessuna|niente|nulla|solo|sola|da solo|impossibile'));
const JOY = any(tok('love|happy|win|won|laugh|lucky|finally'), /ভালোবাস|খুশি|জিত|হাসি|অবশেষে/, tok('amo|amore|felice|felici|vinto|vinci|vincere|ridere|fortuna|fortunato|finalmente|evviva|bellissimo|bellissima'));
const FEAR = any(tok('afraid|scared|nervous|worry|secret|lie|lied|wrong'), /ভয়|চিন্তা|গোপন|মিথ্যা|ভুল/, tok('paura|ansia|ansioso|segreto|bugia|bugie|mentito|sbagliato|sbagliata|nervoso|nervosa|preoccupato|preoccupata|vergogna'));
const NOTE = any(tok('study|studies|research|scientist|psycholog\\w*|survey'), /গবেষণা|বিজ্ঞানী|সমীক্ষা/, tok('studio|studi|ricerca|ricerche|ricercatori|scienziati|psicolog\\w*|sondaggio|esperimento'));
/** v5 Italian gesture cues: shrug (boh!), hand on heart, mano a borsa (pinched hand: "ma che vuoi?!") */
const SHRUG = tok('boh|mah|forse|chissà|magari|vabbè|vabbe|pazienza|che ne so|non lo so|non so');
const HEART = tok('cuore|amore|mamma|giuro|sinceramente|davvero|ti voglio bene|tesoro');
const ANGRY = any(tok('angry|furious|hate|enough|stop|shut up'), tok('basta|rabbia|arrabbiato|arrabbiata|furioso|furiosa|odio|smettila|zitto|zitta|vergognati|ma insomma'));
const AWE = any(tok('wow|amazing|incredible|beautiful|magnificent|unbelievable'), tok('wow|incredibile|meraviglioso|meravigliosa|magnifico|magnifica|bellissimo|bellissima|stupendo|stupenda|che bello|che bella|pazzesco|favoloso'));
const DISGUST = any(tok('gross|disgusting|yuck|ew'), tok('schifo|schifoso|schifosa|che schifo|bleah|orribile|disgustoso'));
const CRY = any(tok('cry|crying|tears|sob'), tok('piangere|piango|piange|lacrime|singhiozzo|disperato|disperata'));
const EMBARRASSED = any(tok('blush|embarrassed|shy'), tok('imbarazzato|imbarazzata|imbarazzante|arrossire|arrossisce|timido|timida|mi piaci|ti piaccio|cotta'));
const THINK = tok('forse|chissà|mi chiedo|penso|pensa|pensare|ipotesi|perché|perchè|maybe|wonder|think|hmm|mmh|boh');
const CLAP = tok('bravo|brava|bravi|evviva|applausi|complimenti|congratulazioni|hooray|bravissimo|bravissima');
const BECKON = tok('vieni|venite|dai|andiamo|su|forza|seguimi|come on|come here|follow');
const PURSE = tok('ma che|ma come|che vuoi|che cosa|cosa vuoi|perché|perchè|ma dai|insomma|eh');

/** v8 cues (Italian + English) for the 18 new faces */
const LOVE = tok('ti amo|amore mio|innamorato|innamorata|innamorarsi|bacio|baci|adoro|cuoricino|in love|love you|crush');
const TERRIFIED = tok('aiuto|terrore|spavento|spaventoso|spaventosa|mostro|fantasma|urlo|help|terrified|scream|monster|ghost');
const HUNGRY = tok('fame|affamato|affamata|pizza|pasta|gelato|tiramisù|delizioso|deliziosa|buonissimo|buonissima|lasagne|cannoli|profumo|hungry|delicious|yummy');
const TIRED = tok('stanco|stanca|sonno|sbadiglio|esausto|esausta|tired|sleepy|yawn|exhausted');
const CONFUSED = tok('non capisco|confuso|confusa|che significa|che cosa significa|come mai|huh|confused|what do you mean');
const PROUD = tok('orgoglio|orgoglioso|orgogliosa|ce l.ho fatta|ho vinto|campione|campioni|proud|nailed it');
const RELIEVED = tok('meno male|per fortuna|che sollievo|sollievo|salvo|salva|phew|relieved|thank god');
const SCHEME = tok('ho un piano|un.idea|machiavellico|furbo|furba|astuto|astuta|scheme|my plan|evil');
const JEALOUS = tok('invidia|geloso|gelosa|jealous|envy');
const JOYCRY = tok('commosso|commossa|lacrime di gioia|emozionato|emozionata|tears of joy|touched');
const NERVOUS = tok('agitato|agitata|oddio|oh no|mamma mia|panico|panic|sweating');
const DIZZY = tok('capogiro|stordito|stordita|ubriaco|vertigine|dizzy|spinning');
const DETERMINED = tok('ce la faccio|ce la faremo|non mollo|non mi arrendo|determinato|determinata|never give up|i will do it');
const GASP = tok('non ci credo|no way|ma davvero|what');
const GLOOM = tok('peccato|purtroppo|deluso|delusa|che sfortuna|disperazione|sigh|unfortunately|disappointed');


/** v9 cues (Italian + English) for the 13 new faces */
const CHEEKY = tok('scherzo|scherzavo|sto scherzando|nanna|nana|ops|oops|tiè|pernacchia|just kidding|kidding|gotcha');
const KISS = tok('mwah|smack|baciami|un bacio a te|blow a kiss');
const AWKWARD = tok('ehm|cioè|che imbarazzo|imbarazzo|awkward|um+|uhm|ehh');
const STUNNED = tok('senza parole|gelo|impietrito|impietrita|sbalordito|sbalordita|speechless|stunned|frozen|rimasto di sasso');
const RAGE = tok('furioso|furiosa|infuriato|infuriata|che rabbia|rabbia|furious|rage|basta così|ora basta');
const SOB = tok('singhiozz\\w*|a dirotto|piango tantissimo|bawling|sobbing');
const PUPPY = tok('per favore|ti prego|ti supplico|pleas+e|pretty please|ti scongiuro');
const EVIL = tok('muahah|vendetta|malvagio|malvagia|cattivo piano|revenge|wicked|mwahaha');
const SUSPICIOUS = tok('sospetto|sospettoso|sospettosa|mah|sus|suspicious|fishy|strano');
const GIGGLE = tok('hihi|ehehe|ridacchia|ridacchiare|giggle|tee-hee|hehe');
const DREAMY = tok('sogno|sognare|sognando|romantico|romantica|tramonto|dreamy|dreaming|sospiro');
const YUM = tok('mmm+|yum|slurp|assaggio|assaggiare|squisito|squisita|gnam|che buono|che buona');
const WHISTLE = tok('fischietta|fischiettare|fischio|whistle|come se niente fosse|io non c.entro|innocente');

/** v12 cues (Italian + English) for the 8 new faces */
const EYEROLL = tok("come no|ma figurati|sì certo|si certo|come se|yeah right|whatever|uffa|che palle");
const PANIC = tok('aiuto|panico|scappa|scappiamo|corri|presto presto|help|panic|run');
const STARSTRUCK = tok('wow|favoloso|favolosa|stupendo|stupenda|meraviglioso|meravigliosa|bellissim\\w*|incantevole|amazing|stunning|gorgeous');
const CRINGE = tok('che vergogna|brutta figura|oddio no|ahi ahi|cringe|yikes');
const MISCHIEF = tok("monello|birichino|furbetto|furbetta|ho un'idea|idea geniale|mischievous|naughty");
const FREEZING = tok('freddo|gelido|gelida|brr+|congelo|congelando|freezing|so cold');
const HEROIC = tok('eroe|eroica|vittoria|abbiamo vinto|campione|campioni|hero|victory|champion');
// v13 cues (Italian + English). Checked AFTER the older cues, so an explicit shout/panic still wins.
const PASSIONATE = tok('madonna|mamma mia|ti giuro|ma come|assolutamente|con tutto il cuore|passione|appassionat\\w*|i swear|passionate');
const OFFENDED = tok('come ti permetti|offes\\w*|maleducat\\w*|vergogna|scandalo|ma insomma|how dare you');
const TIPSY = tok('vino|brindisi|brindiamo|salute|ubriac\\w*|prosecco|spritz|cheers|tipsy');
const PENSIVE = tok('forse|mah|chissà|ci devo pensare|vediamo|hmm|let me think|perhaps');
const FLIRTY = tok('bellissim\\w*|tesoro|stasera|fascino|incantevole|flirt\\w*|gorgeous');
const NOSTALGIC = tok('una volta|ricordi|ricordo|ai miei tempi|nostalgi\\w*|quando ero|remember when');
const BLISSFUL = tok('beato|beata|paradiso|felicità|pace|rilassa\\w*|bliss|heaven|so peaceful');

// v14 cues (Italian + English)
const CHEFKISS = tok('perfetto|perfetta|magnifico|magnifica|bravissim\\w*|chef kiss|ottimo lavoro');
const SCANDALIZED = tok('non è possibile|non ci credo|incredibile|inaudito|scandalizzat\\w*|unbelievable|outrageous');
const TRIUMPHANT = tok("ce l.abbiamo fatta|ho vinto|trionf\\w*|finalmente|we did it|i won");
const SKEPTICAL = tok('davvero|ne sei sicur\\w*|non mi convince|dubito|really|are you sure');
const SHEEPISH = tok('scusa|scusami|perdonami|mi dispiace|ops|oops|sorry|my bad');
const WISTFUL = tok('mi manca|mi mancano|mancava|peccato|era bello|i miss');
const GRUMPY = tok('brontol\\w*|mannaggia|accidenti|che seccatura|ma va|grumpy|ugh');
const OPERATIC = tok('aria|arie|opera|lirica|soprano|tenore|bravissim\\w*|brava|bis|encore|bel canto');
const STAGEFRIGHT = tok('sipario|tocca a me|mi tremano|le gambe mi tremano|stage fright|my turn|paura del palco');
const MOVED = tok('commoss\\w*|commovent\\w*|mi commuovo|lacrime di gioia|touching|moved to tears|tears of joy');
const SWOON = tok('svenire|svengo|sto per svenire|svenut\\w*|mi sento mancare|swoon|faint\\w*');
const HAUGHTY = tok('ma per favore|volgare|che gente|snob\\w*|che cafon\\w*|how vulgar|darling|ma figurati');
const ECSTATIC = tok('che gioia|non sto nella pelle|fantastic\\w*|ecstatic|yay|evviva');

/** cheap keyword inference — only used when the author gave no `emo`. Author intent always wins. */
export function inferEmotion(text = ''): Emotion | undefined {
  if (!text) return undefined;
  // v8: specific feelings first (a text can match several; the most specific wins)
  if (RAGE.test(text)) return 'rage';
  if (PANIC.test(text)) return 'panic';
  if (EYEROLL.test(text)) return 'eyeroll';
  if (CRINGE.test(text)) return 'cringe';
  if (MISCHIEF.test(text)) return 'mischief';
  if (FREEZING.test(text)) return 'freezing';
  if (HEROIC.test(text)) return 'heroic';
  if (STARSTRUCK.test(text)) return 'starstruck';
  if (BLISSFUL.test(text)) return 'blissful';
  if (SWOON.test(text)) return 'swoon';
  if (STAGEFRIGHT.test(text)) return 'stagefright';
  if (HAUGHTY.test(text)) return 'haughty';
  if (MOVED.test(text)) return 'moved';
  if (OPERATIC.test(text)) return 'operatic';
  if (ECSTATIC.test(text)) return 'ecstatic';
  if (TRIUMPHANT.test(text)) return 'triumphant';
  if (SCANDALIZED.test(text)) return 'scandalized';
  if (SHEEPISH.test(text)) return 'sheepish';
  if (WISTFUL.test(text)) return 'wistful';
  if (GRUMPY.test(text)) return 'grumpy';
  if (CHEFKISS.test(text)) return 'chefkiss';
  if (SKEPTICAL.test(text)) return 'skeptical';
  if (OFFENDED.test(text)) return 'offended';
  if (PASSIONATE.test(text)) return 'passionate';
  if (TIPSY.test(text)) return 'tipsy';
  if (NOSTALGIC.test(text)) return 'nostalgic';
  if (FLIRTY.test(text)) return 'flirty';
  if (PENSIVE.test(text)) return 'pensive';
  if (SOB.test(text)) return 'sob';
  if (STUNNED.test(text)) return 'stunned';
  if (EVIL.test(text)) return 'evil';
  if (PUPPY.test(text)) return 'puppy';
  if (CHEEKY.test(text)) return 'cheeky';
  if (GIGGLE.test(text)) return 'giggle';
  if (KISS.test(text)) return 'kiss';
  if (WHISTLE.test(text)) return 'whistle';
  if (YUM.test(text)) return 'yum';
  if (DREAMY.test(text)) return 'dreamy';
  if (AWKWARD.test(text)) return 'awkward';
  if (SUSPICIOUS.test(text)) return 'suspicious';
  if (TERRIFIED.test(text)) return 'terrified';
  if (JOYCRY.test(text)) return 'joycry';
  if (LOVE.test(text)) return 'love';
  if (RELIEVED.test(text)) return 'relieved';
  if (PROUD.test(text)) return 'proud';
  if (DETERMINED.test(text)) return 'determined';
  if (SCHEME.test(text)) return 'scheming';
  if (JEALOUS.test(text)) return 'jealous';
  if (DIZZY.test(text)) return 'dizzy';
  if (NERVOUS.test(text)) return 'nervous';
  if (GLOOM.test(text)) return 'gloom';
  if (TIRED.test(text)) return 'tired';
  if (CONFUSED.test(text)) return 'confused';
  if (GASP.test(text)) return 'gasp';
  if (HUNGRY.test(text) && !/\?$/.test(text.trim())) return /!/.test(text) ? 'excited' : 'hungry';
  if (JOY.test(text)) return 'happy';
  if (FEAR.test(text)) return 'worried';
  if (ANGRY.test(text)) return /!/.test(text) ? 'shout' : 'angry';
  if (DISGUST.test(text)) return 'disgust';
  if (CRY.test(text)) return 'cry';
  if (EMBARRASSED.test(text)) return 'shy';
  if (AWE.test(text)) return 'awe';
  if (NEG.test(text) && /\?|!/.test(text)) return 'surprised';
  if (NOTE.test(text)) return 'smug';
  return undefined;
}

/* ----------------------------------------------------------- speech envelope (jaw opening) */
const graphemes = (w: string) => Math.max(1, Array.from(w.normalize('NFC')).filter((c) => /[\p{L}\p{N}\p{M}]/u.test(c) && !/\p{M}/u.test(c)).length);

export function speechEnvelope(text: string, start: number, end: number, seed: number): (t: number) => number {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return () => 0;
  const r = rng(seed + 11);
  // each word gets time proportional to its length; punctuation adds a pause (commas / । . ? !)
  const w = words.map((x) => graphemes(x) + (/[,;:،]$/.test(x) ? 2.2 : /[।.?!]$/.test(x) ? 3.2 : 0.6));
  const total = w.reduce((a, b) => a + b, 0);
  const span = Math.max(0.1, end - start);
  const segs: Array<{a: number; b: number; amp: number; syl: number}> = [];
  let acc = 0;
  words.forEach((x, i) => {
    const a = start + (acc / total) * span; acc += w[i];
    const b = start + (acc / total) * span;
    const talkB = a + (b - a) * (graphemes(x) / w[i]);
    segs.push({a, b: Math.max(a + 0.05, talkB), amp: 0.6 + r() * 0.4, syl: Math.max(1, Math.round(graphemes(x) / 2.2))});
  });
  return (t) => {
    if (t < start || t > end) return 0;
    const s = segs.find((g) => t >= g.a && t <= g.b);
    if (!s) return 0.04; // pause: lips nearly shut
    const u = (t - s.a) / (s.b - s.a);
    return s.amp * Math.pow(Math.abs(Math.sin(Math.PI * u * s.syl)), 0.8);
  };
}

/* ----------------------------------------------------------- the acting generator */
export interface ActingInput {
  text?: string;
  emo?: Emotion;
  face?: Face;          // v3 field: explicit face wins over inference
  speaking?: boolean;   // this actor talks during the beat (dialog mode)
  react?: Reaction;
  gaze?: Gaze;
  gesture?: Arms;
}
export interface ActingOut {
  face: Keyed<Face>;
  arms: Keyed<Arms>;
  lookX: Keyed<number>;
  lookY: Keyed<number>;
  tilt: Keyed<number>;
  blinks: number[];
  talk?: Array<[number, number]>;
  mouth?: (t: number) => number;
  /** the arm pose chosen for this beat (the next beat's `lastGesture`) */
  gestureUsed?: Arms;
}

const SMOOTH = (t0: number, a: number, b: number, dur: number, steps = 5): Array<[number, number]> =>
  Array.from({length: steps}, (_, i) => [t0 + (dur * (i + 1)) / steps, a + (b - a) * ease.soft((i + 1) / steps)] as [number, number]);

export interface ActOpts {
  /** gesture of the previous beat for this actor: repeating it is penalised (v4 documented this, but nothing ever passed it) */
  lastGesture?: Arms;
  /** channel.acting.gestureBoost */
  boost?: number;
}
export function act(look: string, inp: ActingInput, dur: number, seed: number, role: 0 | 1, side: 1 | -1, o: ActOpts = {}): ActingOut {
  const lastGesture = o.lastGesture;
  const p: Personality = {...DEFAULT_PERSONALITY, ...(PERSONALITIES[look] ?? {})};
  const r = rng(hash(`${look}:${seed}:${role}`));
  const text = inp.text ?? '';
  const emo = inp.emo ?? (inp.face ? undefined : inferEmotion(text));
  const target: Face = inp.face ?? (emo ? EMOTION_FACE[emo] : 'attentive'); // v10: idle = alert, not 'neutral' (lid .8 + flat mouth read as bored/dead)
  // v10: the SPEAKER shows the feeling at once (v9: a 0.35-0.65 s dead 'neutral' face at the start of every beat, so 'cheeky'/'kiss' were
  // still blank when the cut landed); a LISTENER takes a beat to react
  const speakerNow = !!inp.speaking || role === 0;
  const onset = dur < 1.3 ? 0 : speakerNow ? 0 : Math.min(dur * 0.45, p.reaction + r() * 0.3);

  /* --- face arc: neutral -> target (anticipation), long beats drift into a second micro-expression --- */
  const faceKeys: Array<[number, Face]> = onset === 0 || target === 'neutral' ? [[0, target]] : [[0, 'attentive'], [onset, target]];
  if (dur > 3.6 && target !== 'sleep') {
    const drift: Partial<Record<Face, Face>> = {attentive: 'amused', curious: 'smile', amused: 'smirk', smile: 'smirk', smirk: 'smile', neutral: 'bored', sad: 'neutral', sly: 'smirk', bored: 'neutral', surprise: 'neutral', laugh: 'smile',
      angry: 'disgust', worried: 'sad', awe: 'smile', wink: 'smile', cry: 'sad', shy: 'smile', disgust: 'neutral', shout: 'angry', pout: 'neutral', smug: 'smirk',
      love: 'smile', dizzy: 'neutral', terrified: 'worried', deadpan: 'bored', excited: 'smile', embarrassed: 'shy', proud: 'smug', confused: 'neutral', relieved: 'smile',
      jealous: 'pout', tired: 'sleep', hungry: 'smile', scheming: 'smug', determined: 'smirk', joycry: 'smile', nervous: 'worried', gasp: 'surprise', gloom: 'sad',
      cheeky: 'smile', kiss: 'love', awkward: 'neutral', stunned: 'surprise', rage: 'angry', sob: 'cry', puppy: 'sad', evil: 'smug', suspicious: 'neutral', giggle: 'smile', dreamy: 'smile', yum: 'smile', whistle: 'smirk',
      eyeroll: 'bored', panic: 'worried', starstruck: 'smile', cringe: 'awkward', mischief: 'smirk', freezing: 'sad', heroic: 'smirk', blissful: 'smile',
      passionate: 'excited', offended: 'worried', tipsy: 'smile', pensive: 'curious', flirty: 'shy', nostalgic: 'smile',
      chefkiss: 'smile', scandalized: 'worried', triumphant: 'smile', skeptical: 'neutral', sheepish: 'shy', wistful: 'smile', grumpy: 'bored', ecstatic: 'smile',
      operatic: 'sing', stagefright: 'worried', moved: 'smile', swoon: 'dreamy', haughty: 'smirk'};
    faceKeys.push([dur * (0.55 + r() * 0.15), drift[target] ?? target]);
  }
  if (!emo && !inp.face && /!/.test(text) && dur > 1.6) faceKeys.splice(1, 0, [0.12, 'surprise'], [0.57, 'neutral']);

  /* --- gaze: base glance, partner glance mid-beat --- */
  const who = role ? -1 : 1;
  const base = -0.4 * side * who;
  const toward = 0.55 * side * who; // looking at the partner
  const lx: Array<[number, number]> = [[0, base]];
  const gaze = inp.gaze ?? (r() < p.glance ? 'partner' : undefined);
  if (gaze === 'camera') lx.push([Math.min(0.3, dur * 0.2), 0]);
  else if (gaze === 'away') lx.push([Math.min(0.4, dur * 0.2), 0.9 * side * who]);
  else if (gaze === 'partner' && dur > 1.2) {
    const g0 = dur * (0.25 + r() * 0.25);
    lx.push([g0, toward], [Math.min(dur - 0.2, g0 + 0.8 + r() * 0.9), base * 0.5]);
  }
  const ly: Array<[number, number]> = [[0, gaze === 'down' ? 0.5 : 0]];

  /* --- listener reaction / head language --- */
  const tilt: Array<[number, number]> = [[0, 0]];
  const q = /\?|\u061f/.test(text);
  const reaction: Reaction = inp.react ?? (role === 1 && r() < p.nodder ? (q ? 'tilt' : 'nod') : q && r() < 0.5 ? 'tilt' : 'none');
  const tR = Math.max(0.2, dur - 0.9 - r() * 0.3);
  if (reaction === 'nod') for (let k = 0; k < 2; k++) { ly.push([tR + k * 0.34, 0.55], [tR + k * 0.34 + 0.15, 0.05]); }
  if (reaction === 'shake') for (let k = 0; k < 3; k++) { lx.push([tR + k * 0.26, base + 0.35], [tR + k * 0.26 + 0.13, base - 0.35]); }
  if (q && dur > 1.2 && reaction !== 'tilt') tilt.push(...SMOOTH(0.35, 0, 0.1 * side, 0.3)); // v19 P1-7: questions tilt the head 3-8 deg toward the partner
  if (reaction === 'tilt') { tilt.push(...SMOOTH(tR, 0, 0.12 * side, 0.25), ...SMOOTH(Math.min(dur - 0.3, tR + 1.2), 0.12 * side, 0, 0.3)); }
  if (reaction === 'gasp') faceKeys.push([tR, 'surprise']);

  /* --- gestures (arms): meaning + emotion + personality; same gesture twice in a row is penalised --- */
  const arms: Array<[number, Arms]> = [[0, 'rest']];
  let g: Arms | undefined = inp.gesture;
  if (!g && (inp.speaking || role === 0) && (inp.speaking ? dur > 0.9 : r() < Math.min(1, p.gestureRate * (o.boost ?? 1)) * 0.6 && dur > 1.4)) { // v19 P1-7: EVERY speaking beat gets a gesture (was a coin flip; audit: statues)
    const w: Partial<Record<Arms, number>> = {hold: 0.6, hip: 0.4, cross: 0.4};
    if (DIGIT.test(text)) w.point = 2.6;
    if (SELF.test(text)) w.hold = 1.8;
    if (GREET.test(text)) w.wave = 3;
    if (emo === 'smug' || emo === 'sly') { w.cross = 2; w.hip = 1.4; }
    if (emo === 'worried' || emo === 'sad' || emo === 'shy') { w.cross = 2; w.hold = 1.2; }
    if (emo === 'happy' || emo === 'laugh' || emo === 'surprised') w.up = 1.8;
    if (SHRUG.test(text)) w.shrug = 3;
    if (emo === 'angry' || emo === 'shout' || ANGRY.test(text)) w.fist = 3;
    if (THINK.test(text) || emo === 'worried') w.think = Math.max(w.think ?? 0, 1.6);
    if (CLAP.test(text)) w.clap = 3.2;
    if (BECKON.test(text)) w.beckon = 2.4;
    if (emo === 'awe' || emo === 'happy') w.clap = Math.max(w.clap ?? 0, 0.5);
    if (HEART.test(text)) w.heart = 2.6;
    if (PURSE.test(text) || q) w.purse = Math.max(w.purse ?? 0, q ? 1.4 : 2.4);
    if (emo === 'worried' || emo === 'sad') w.shrug = (w.shrug ?? 0) + 0.8;
    if (lastGesture) w[lastGesture] = (w[lastGesture] ?? 0) * 0.1;
    const ks = Object.keys(w) as Arms[];
    const tot = ks.reduce((a, k) => a + (w[k] ?? 0), 0);
    let pick = r() * tot;
    g = ks[0];
    for (const k of ks) { pick -= w[k] ?? 0; if (pick <= 0) { g = k; break; } }
  }
  if (g) {
    // v7: a 7-9 s beat held ONE pose for its whole length (then dropped to rest). Long beats now chain 2-3 beat-gestures with a
    // rest/beat between them, never repeating the previous one, like a person who keeps talking with their hands.
    const t0 = Math.min(0.5, dur * 0.25) + r() * 0.3;
    arms.push([t0, g]);
    if (dur > 4.2) {
      const pool: Arms[] = ['hold', 'hip', 'cross', 'purse', 'shrug', 'heart', 'think', 'up'].filter((k) => k !== g) as Arms[];
      let tt = t0 + 1.7 + r() * 0.9, prev: Arms = g, n = 0;
      while (tt < dur - 1.3 && n < 3) {
        arms.push([tt - 0.35, 'rest']);
        const nx = pool[Math.floor(r() * pool.length)] === prev ? pool[(pool.indexOf(prev) + 1) % pool.length] : pool[Math.floor(r() * pool.length)];
        arms.push([tt, nx]); prev = nx; tt += 1.6 + r() * 1.0; n++;
      }
      arms.push([Math.max(0.8, dur - 0.55), 'rest']);
    } else arms.push([Math.max(0.8, dur - 0.55), 'rest']);
  }

  /* --- blinks: irregular intervals, one soon after the cut, one when the gaze moves --- */
  const blinks: number[] = [];
  if (r() < 0.55) blinks.push(0.12 + r() * 0.3);
  let t = (blinks[0] ?? 0) + p.blink[0] * 0.4 + r() * (p.blink[1] - p.blink[0]) * 0.5;
  while (t < dur - 0.2) { blinks.push(t); t += p.blink[0] + r() * (p.blink[1] - p.blink[0]); }
  const g1 = lx[1]?.[0];
  if (g1 !== undefined && g1 > 0.2 && !blinks.some((b) => Math.abs(b - g1) < 0.5)) blinks.push(g1 - 0.05);
  blinks.sort((a, b) => a - b);

  const byT = <T,>(a: Array<[number, T]>) => [...a].sort((x, y) => x[0] - y[0]);
  const out: ActingOut = {
    face: K(byT(faceKeys)),
    arms: K(byT(arms)),
    lookX: K(byT(lx)),
    lookY: K(byT(ly)),
    tilt: K(byT(tilt)),
    blinks,
    gestureUsed: g,
  };
  if (inp.speaking && text) {
    out.talk = [[0, dur]];
    out.mouth = speechEnvelope(text, 0.05, Math.max(0.3, dur - 0.1), seed + role);
  }
  return out;
}
