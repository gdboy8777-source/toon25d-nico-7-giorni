/**
 * 2D inked character rig, drawn procedurally with Canvas2D every frame.
 * The result is uploaded as a texture and placed INSIDE the 3D scene (see Actor.tsx),
 * so the 2D drawing gets true perspective, parallax, depth-of-field and scene lighting.
 *
 * Canvas layout (640x960): head centre (320,250) r=150, neck 400, torso 430-690, legs 690-910.
 */
import {n2, clamp, lerp} from './util';

export const CW = 640;
export const CH = 960;
export const INK = '#1c1727';
/** Global ink-weight multiplier. Reference outlines measure ≈3.5 % of head width (agent v1 was ≈2.5 %). */
export const INK_K = 1.7; // v6: 1.35 -> 1.7 (side-by-side with the film: our lines read ~35 % thinner after mip-minification)
export const HX = 320;
export const HY = 250;
export const HR = 150;

export type Face = 'neutral' | 'smirk' | 'sly' | 'smile' | 'laugh' | 'surprise' | 'bored' | 'sad' | 'sleep' | 'sing'
  /** v7 expressions (v6 had 10 and ALIASED shy->smile, worried->sad, smug->smirk, so those feelings could never be shown) */
  | 'angry' | 'worried' | 'awe' | 'wink' | 'cry' | 'shy' | 'disgust' | 'shout' | 'pout' | 'smug'
  /** v8 expressions (manga/anime vocabulary): 18 more faces with their own eyes, mouths and comic effects */
  | 'love' | 'dizzy' | 'terrified' | 'deadpan' | 'excited' | 'embarrassed' | 'proud' | 'confused' | 'relieved' | 'jealous' | 'tired'
  | 'hungry' | 'scheming' | 'determined' | 'joycry' | 'nervous' | 'gasp' | 'gloom'
  /** v9 expressions (anime/manga): 13 more, each with its own eyes / mouth / comic mark */
  | 'cheeky' | 'kiss' | 'awkward' | 'stunned' | 'rage' | 'sob' | 'puppy' | 'evil' | 'suspicious' | 'giggle' | 'dreamy' | 'yum' | 'whistle'
  /** v10 "alive idle" faces: v9 idled on 'neutral' (lid .8 + flat mouth + lid line touching the bead) = every listener looked bored/dead */
  | 'attentive' | 'curious' | 'amused'
  /** v12 faces: eye-roll, panic, star-struck, cringe, mischief, freezing, heroic, blissful (each its own eyes/brows/mouth/FX + body motion + cue) */
  | 'eyeroll' | 'panic' | 'starstruck' | 'cringe' | 'mischief' | 'freezing' | 'heroic' | 'blissful'
  /** v13 faces: Italian-flavoured acting range */
  | 'passionate' | 'offended' | 'tipsy' | 'pensive' | 'flirty' | 'nostalgic'
  /** v14 faces */
  | 'chefkiss' | 'scandalized' | 'triumphant' | 'skeptical' | 'sheepish' | 'wistful' | 'grumpy' | 'ecstatic'
  /** v15 faces: opera-house range (aria, stage fright, moved to tears, swoon, haughty critic) */
  | 'operatic' | 'stagefright' | 'moved' | 'swoon' | 'haughty';
export type Arms = 'rest' | 'wave' | 'cross' | 'hold' | 'point' | 'hip' | 'up'
  /** v5 Italian gesture vocabulary: mano a borsa (pinched hand raised), open-palms shrug, hand on heart */
  | 'purse' | 'shrug' | 'heart'
  /** v7 gestures: chin-stroke (thinking), raised fist (anger / victory), clap, beckon ("vieni qua") */
  | 'think' | 'fist' | 'clap' | 'beckon'
  /** v8: right hand raised to hold a prop (cup, phone ...) */
  | 'propUp';
export type Prop = 'espresso' | 'phone' | 'gelato' | 'pizza' | 'valigia' | 'umbrella' | 'map' | 'flower' | 'camera' | 'baguette' | 'cane' | 'balloon' | 'newspaper' | 'wine';
/** v19 P1-5: 'minimal' = the reference's face language (solid eyes, 1 brow, 1 mouth stroke): no blush, no cheek contour, no under-eye bags, no nose hook */
export const STYLE: {mode: 'minimal' | 'full'} = {mode: 'minimal'};
export type Hair = 'curl' | 'bun' | 'long' | 'spiky' | 'hijab' | 'bob' | 'swoop' | 'shaggy' | 'crop' | 'none';
export type Top = 'hoodie' | 'jacket' | 'cardigan' | 'shirt' | 'sweater' | 'cassock' | 'vest';
export type Hat = 'chef' | 'cop' | 'sun' | 'beret' | 'helmet' | 'beanie' | 'gondolier' | 'carabiniere' | 'tophat';

export interface Look {
  /** v18 face structure: 0 = soft round average face, 1 = sharp jaw / defined chin / cheekbone contour (the 'attractive' read) */
  jaw?: number;
  /** v18 eyebrow thickness multiplier (1 = default) */
  brow?: number;
  /** v18 soft under-eye bags + slightly puffy cheeks (the 'average / tired' read) */
  puffy?: boolean;
  /** v22 CRIT-P2: per-look face variety — base eye width/height + head-width multipliers (hash-derived when omitted) */
  eyeW?: number;
  eyeH?: number;
  headW?: number;
  /** v22 CRIT-P1: always-on eye sparkle — the 'attractive' read of the transformed hero */
  sparkle?: boolean;
  skin?: string;
  hair: Hair;
  hairColor: string;
  top: Top;
  topColor: string;
  inner?: string;
  pants: string;
  female?: boolean;
  blush?: boolean;
  glasses?: boolean;
  backpack?: boolean;
  pencil?: boolean;
  /** v5 accessories (all optional; colours are CSS colours) */
  mustache?: string;
  cap?: string;     // coppola / flat cap
  apron?: string;   // barista / shopkeeper apron over the torso
  scarf?: string;   // sciarpa at the neck
  /** v7 accessories */
  hat?: Hat;
  hatColor?: string;
  beard?: string;     // stubble / short beard colour
  freckles?: boolean;
  sunglasses?: boolean;
  /** v8 */
  bowtie?: string;    // cameriere
  stripes?: string;   // horizontal stripes on the torso (gondoliere)
  prop?: Prop;        // default handheld prop (right hand; valigia = left hand)
  /** body size multiplier (children ~0.72) so a kid is not a scaled-down adult-height clone */
  size?: number;
}

/** Generic cast presets (change freely – this is a kit, not a story). */
export const LOOKS: Record<string, Look> = {
  /* ===== Nico 7 giorni — v22 CRIT-P1: the transformation must READ on screen. Before: dull skin, flat brow, tired puffy face, zero sparkle.
     After: luminous warm skin, arched brows, sharp jaw + cheekbone contour, always-on eye sparkle. Same person, visibly NEW. ===== */
  nicoBefore: {hair: 'shaggy', jaw: 0, puffy: true, brow: 0.85, skin: '#dfbea6', eyeW: 0.94, eyeH: 0.88, headW: 1.02, hairColor: '#2b2024', top: 'hoodie', topColor: '#59627a', pants: '#2c3350', backpack: true},
  nicoAfter: {hair: 'curl', jaw: 1.35, brow: 1.8, skin: '#f8e2c8', sparkle: true, eyeW: 1.14, eyeH: 1.02, headW: 0.94, hairColor: '#241a1e', top: 'jacket', topColor: '#2b3752', inner: '#59627a', pants: '#232a40', backpack: true}, // v24 Chalamet: full curly mop, narrower face, strong straight brows, almond eyes
  sofia: {hair: 'long', hairColor: '#3a1f1a', top: 'jacket', topColor: '#7a3d72', inner: '#efe6d2', pants: '#2c2f4a', female: true, blush: true},
  leo: {hair: 'spiky', hairColor: '#2a1c14', top: 'hoodie', topColor: '#3f7a6a', pants: '#2b2d3d', backpack: true},
  lorenzo: {hair: 'swoop', hairColor: '#17131a', top: 'jacket', topColor: '#1d2438', inner: '#e8e4f0', pants: '#1f2236'},
  amicaA: {hair: 'bob', hairColor: '#c9a14a', top: 'sweater', topColor: '#c46a82', pants: '#34405e', female: true, blush: true},
  amicaB: {hair: 'bun', hairColor: '#4a2a1e', top: 'cardigan', topColor: '#4a8f8a', inner: '#efe6d2', pants: '#2d3b55', female: true, blush: true, glasses: true},
  primoAnno: {hair: 'bob', hairColor: '#4a3a2e', top: 'sweater', topColor: '#7d8aa2', pants: '#2a2f45', backpack: true, size: 0.95},
  curlKid: {hair: 'curl', hairColor: '#2a2438', top: 'hoodie', topColor: '#e3a020', pants: '#3d5e93', backpack: true},
  bunGirl: {hair: 'bun', hairColor: '#7a4a2c', top: 'jacket', topColor: '#1f8a78', inner: '#e8e0d8', pants: '#2d3b55', female: true, blush: true, pencil: true},
  longGirl: {hair: 'long', hairColor: '#b5612f', top: 'cardigan', topColor: '#d9534a', inner: '#efe6d2', pants: '#4468a0', female: true, blush: true},
  spikyBoy: {hair: 'spiky', hairColor: '#17141f', top: 'hoodie', topColor: '#8c8f9c', pants: '#2b2d3d'},
  blondeGirl: {hair: 'long', hairColor: '#e2c25a', top: 'sweater', topColor: '#8aa05a', pants: '#3a4a6a', female: true, blush: true},
  hijabGirl: {hair: 'hijab', hairColor: '#d4562e', top: 'sweater', topColor: '#d4562e', pants: '#2d3b55', female: true, blush: true},
  hijabDark: {hair: 'hijab', hairColor: '#221f33', top: 'sweater', topColor: '#221f33', pants: '#2d3b55', female: true},
  bobGirl: {hair: 'bob', hairColor: '#2d2433', top: 'sweater', topColor: '#9a7ad0', pants: '#2d3b55', female: true, blush: true},
  swoopBoy: {hair: 'swoop', hairColor: '#4a3022', top: 'shirt', topColor: '#3f5f9e', pants: '#2a2f45'},
  glassesKid: {hair: 'swoop', hairColor: '#6b4a2e', top: 'sweater', topColor: '#6a58b8', pants: '#2a2f45', glasses: true},
  blueBoy: {hair: 'bob', hairColor: '#1d1a26', top: 'jacket', topColor: '#2f5aa8', inner: '#c9c9e0', pants: '#232637'},
  greenKid: {hair: 'swoop', hairColor: '#3a2b24', top: 'sweater', topColor: '#5e9a62', pants: '#2a2f45'},
  /* v4: Bangladeshi-flavoured cast (same pale-ink faces = same art style; only hair / clothes change) */
  bnSchoolGirl: {hair: 'long', hairColor: '#1b1626', top: 'cardigan', topColor: '#2b3a7a', inner: '#f2efe8', pants: '#2a2f55', female: true, blush: true},
  bnSchoolBoy: {hair: 'swoop', hairColor: '#15121c', top: 'shirt', topColor: '#e4e1ee', pants: '#2a3260', backpack: true},
  bnShopkeeper: {hair: 'bob', hairColor: '#2b2530', top: 'shirt', topColor: '#7c8a5a', pants: '#3a3340', glasses: true},
  bnNani: {hair: 'hijab', hairColor: '#e8e4f0', top: 'cardigan', topColor: '#8a3f5a', inner: '#efe6d2', pants: '#3a2f45', female: true},
  bnRickshaw: {hair: 'spiky', hairColor: '#1d1a26', top: 'jacket', topColor: '#c4572b', pants: '#34364a'},
  /* v5: Italian cast (same pale-ink faces; hair / clothes / accessories carry the culture) */
  /* v11 cast: the terrace/aperitivo crowd (every look verified close + wide before commit — audit rule 27/33) */
  itSommelier: {hair: 'swoop', hairColor: '#3a2430', top: 'vest', topColor: '#6a2438', inner: '#f2eee6', pants: '#241f33', bowtie: '#1c1727', mustache: '#3a2430', prop: 'wine'},
  itChitarrista: {hair: 'spiky', hairColor: '#7a4a2c', top: 'jacket', topColor: '#3f5f7a', inner: '#e8e0d8', pants: '#2a2f45', beard: '#4a3022', freckles: true},
  itLavandaia: {hair: 'bun', hairColor: '#8a5a3a', top: 'shirt', topColor: '#e8a05a', pants: '#4a3a5a', female: true, blush: true, apron: '#f2eee6', scarf: '#c4443f'},
  itRagazzaOcchiali: {hair: 'bob', hairColor: '#1f1a2e', top: 'cardigan', topColor: '#d9a34a', inner: '#f2eee6', pants: '#2d3b55', female: true, blush: true, glasses: true, freckles: true},
  itSposo: {hair: 'swoop', hairColor: '#241a22', top: 'vest', topColor: '#2a2f55', inner: '#f6f3fc', pants: '#1f2236', bowtie: '#c4443f', hat: 'tophat', hatColor: '#2a2638'},
  itCapitano: {hair: 'none', hairColor: '#cfcbe0', top: 'sweater', topColor: '#2a3f7a', pants: '#e8e4f0', hat: 'beanie', hatColor: '#1f2f60', beard: '#cfcbe0', stripes: '#f1eef8', size: 1.04},
  itNipotinaLimoni: {hair: 'long', hairColor: '#e2b25a', top: 'sweater', topColor: '#f2cf43', pants: '#3a4a6a', female: true, blush: true, freckles: true, size: 0.74},
  itNonna: {hair: 'bun', hairColor: '#d9d5e6', top: 'cardigan', topColor: '#5d3f6e', inner: '#e8dcc8', pants: '#2f2a3d', female: true, blush: true, glasses: true, scarf: '#c9a14a'},
  itNonno: {hair: 'none', hairColor: '#cfcbd9', top: 'sweater', topColor: '#6b6a4a', pants: '#3a3340', cap: '#6a5a4a', mustache: '#cfcbd9'},
  itBarista: {hair: 'swoop', hairColor: '#1d1620', top: 'shirt', topColor: '#f1eef8', pants: '#2a2630', apron: '#2f3a4a', mustache: '#1d1620'},
  itRagazza: {hair: 'long', hairColor: '#2a1a1e', top: 'jacket', topColor: '#b0443a', inner: '#efe6d2', pants: '#34405e', female: true, blush: true, scarf: '#e6dccb'},
  itRagazzo: {hair: 'swoop', hairColor: '#241a20', top: 'hoodie', topColor: '#2f6fb0', pants: '#2c3350', backpack: true},
  itMamma: {hair: 'bob', hairColor: '#3a2318', top: 'cardigan', topColor: '#7aa05e', inner: '#efe6d2', pants: '#3a3a52', female: true, blush: true},
  itTifoso: {hair: 'spiky', hairColor: '#1a1620', top: 'jacket', topColor: '#2a64c0', pants: '#232637', scarf: '#3fa66a'},
  itNerd: {hair: 'curl', hairColor: '#2b2030', top: 'sweater', topColor: '#a08a3c', pants: '#2a2f45', glasses: true},
  /* v7: ten more Italian characters (same pale-ink faces; silhouettes differ by hat / hair / size / outfit so a crowd never reads as clones) */
  itPrete: {hair: 'none', hairColor: '#cfcbd9', top: 'cassock', topColor: '#26222f', pants: '#26222f', glasses: true},
  itVigile: {hair: 'none', hairColor: '#1d1620', top: 'jacket', topColor: '#27406e', inner: '#dfe3f2', pants: '#1f2438', hat: 'cop', hatColor: '#27406e', mustache: '#1d1620'},
  itPizzaiolo: {hair: 'none', hairColor: '#241a20', top: 'shirt', topColor: '#f4f1fa', pants: '#2a2630', apron: '#b0443a', hat: 'chef', hatColor: '#f6f3fc', mustache: '#241a20'},
  itBimbo: {hair: 'curl', hairColor: '#3a2318', top: 'hoodie', topColor: '#e0b43c', pants: '#3d5e93', freckles: true, size: 0.72},
  itSignora: {hair: 'bob', hairColor: '#e4d6b8', top: 'vest', topColor: '#7b3f55', inner: '#f2efe8', pants: '#2f2a3d', female: true, blush: true, sunglasses: true, scarf: '#d9a35a'},
  itTurista: {hair: 'none', hairColor: '#4a3022', top: 'sweater', topColor: '#5aa0a8', pants: '#8a7f62', hat: 'sun', hatColor: '#d8c27a', sunglasses: true, backpack: true, freckles: true},
  itMotociclista: {hair: 'none', hairColor: '#1d1620', top: 'jacket', topColor: '#26242e', inner: '#c4443f', pants: '#26293a', hat: 'helmet', hatColor: '#c4443f'},
  itPittore: {hair: 'none', hairColor: '#cfcbd9', top: 'sweater', topColor: '#d9d2c0', pants: '#4a4a5e', hat: 'beret', hatColor: '#b0443a', beard: '#8f8a9c', apron: '#e8e2d2'},
  itStudentessa: {hair: 'bun', hairColor: '#3a2318', top: 'cardigan', topColor: '#d0a04a', inner: '#efe6d2', pants: '#34405e', female: true, blush: true, glasses: true, freckles: true, backpack: true},
  itGelataia: {hair: 'long', hairColor: '#8a3a2a', top: 'shirt', topColor: '#f7d3e0', pants: '#3a3a52', female: true, blush: true, apron: '#8fd0c8', hat: 'beanie', hatColor: '#f7d3e0'},
  /* v8: twelve more (props in hand: the cast can now HOLD things) */
  itGondoliere: {hair: 'none', hairColor: '#1d1620', top: 'shirt', topColor: '#f4f1fa', stripes: '#2a3f7a', pants: '#1d1a26', hat: 'gondolier', hatColor: '#e2c779', mustache: '#1d1620', scarf: '#c4443f'},
  itCarabiniere: {hair: 'none', hairColor: '#1d1620', top: 'jacket', topColor: '#1d2438', inner: '#dfe3f2', pants: '#1d2438', hat: 'carabiniere', mustache: '#1d1620'},
  itCameriere: {hair: 'swoop', hairColor: '#1d1620', top: 'shirt', topColor: '#f6f3fc', pants: '#1d1a26', bowtie: '#1d1620', apron: '#eeeaf6', mustache: '#1d1620', prop: 'wine'},
  itSuora: {hair: 'hijab', hairColor: '#1d1a26', top: 'cassock', topColor: '#26222f', pants: '#26222f', female: true, glasses: true},
  itNonnoBastone: {hair: 'none', hairColor: '#cfcbd9', top: 'vest', topColor: '#6a5a4a', inner: '#efe6d2', pants: '#3a3340', cap: '#4a4a5a', mustache: '#cfcbd9', prop: 'cane'},
  itModella: {hair: 'long', hairColor: '#e8d9a0', top: 'jacket', topColor: '#1b1a24', inner: '#f2efe8', pants: '#1b1a24', female: true, sunglasses: true, scarf: '#d0455a', prop: 'phone'},
  itFotoTurista: {hair: 'none', hairColor: '#4a3022', top: 'shirt', topColor: '#e0a24a', pants: '#8a7f62', hat: 'sun', hatColor: '#eadfae', freckles: true, glasses: true, prop: 'camera'},
  itViaggiatore: {hair: 'none', hairColor: '#4a3022', top: 'sweater', topColor: '#5aa89a', pants: '#34405e', hat: 'sun', hatColor: '#e5c872', sunglasses: true, freckles: true, prop: 'valigia'},
  itGelataio: {hair: 'swoop', hairColor: '#2a1a1e', top: 'shirt', topColor: '#f7e3ea', pants: '#3a3a52', apron: '#8fd0c8', hat: 'beanie', hatColor: '#8fd0c8', mustache: '#2a1a1e', prop: 'gelato'},
  itFornaio: {hair: 'none', hairColor: '#cfcbd9', top: 'shirt', topColor: '#f6f3fc', pants: '#3a3340', apron: '#d9c9a8', hat: 'chef', hatColor: '#f6f3fc', mustache: '#cfcbd9', prop: 'baguette'},
  itPoeta: {hair: 'spiky', hairColor: '#2a2030', top: 'sweater', topColor: '#4a3f6e', pants: '#2a2f45', scarf: '#c4443f', beard: '#2a2030', glasses: true, prop: 'newspaper'},
  itBimba: {hair: 'bun', hairColor: '#2a1a1e', top: 'cardigan', topColor: '#e8667a', inner: '#f2efe8', pants: '#3d5e93', female: true, blush: true, freckles: true, size: 0.72},
  itClienteCaffe: {hair: 'swoop', hairColor: '#3a2318', top: 'jacket', topColor: '#7a5a3a', inner: '#e8e0d8', pants: '#2c3350', beard: '#3a2318', prop: 'espresso'},
  itPizzaMan: {hair: 'none', hairColor: '#241a20', top: 'shirt', topColor: '#f4f1fa', pants: '#2a2630', apron: '#b0443a', hat: 'chef', hatColor: '#f6f3fc', mustache: '#241a20', prop: 'pizza'},
  itSignoraFiore: {hair: 'bob', hairColor: '#cfc3b0', top: 'cardigan', topColor: '#c46a82', inner: '#f2efe8', pants: '#2f2a3d', female: true, blush: true, prop: 'flower'},
  itTuristaMappa: {hair: 'curl', hairColor: '#2b2030', top: 'hoodie', topColor: '#d4562e', pants: '#2a2f45', backpack: true, glasses: true, prop: 'map'},
  itOmbrello: {hair: 'bob', hairColor: '#1d1a26', top: 'jacket', topColor: '#3a4a7a', inner: '#e8e0d8', pants: '#232637', prop: 'umbrella'},
  /* v10: twelve more Italian characters + subtle warm skin tones (faces stay pale-ink; only the tint varies so a crowd is not one clone) */
  itPescatore: {hair: 'none', hairColor: '#cfcbd9', top: 'sweater', topColor: '#2f4f7a', stripes: '#e8e4f0', pants: '#4a4a3a', cap: '#2a3550', beard: '#bdb8c8', skin: '#e9dccf'},
  itBarbiere: {hair: 'swoop', hairColor: '#17141f', top: 'vest', topColor: '#3a2f45', inner: '#f2efe8', pants: '#1d1a26', apron: '#e8e2d2', bowtie: '#c4443f', mustache: '#17141f', skin: '#ece2dc'},
  itDJ: {hair: 'none', hairColor: '#1d1620', top: 'hoodie', topColor: '#7a3fc0', pants: '#1f2438', hat: 'beanie', hatColor: '#e8667a', sunglasses: true, prop: 'phone', skin: '#dccdbf'},
  itCuoca: {hair: 'bun', hairColor: '#3a2318', top: 'shirt', topColor: '#f6f3fc', pants: '#2a2630', apron: '#e8e2d2', hat: 'chef', hatColor: '#f6f3fc', female: true, blush: true, freckles: true, skin: '#ede2da'},
  itArchitetto: {hair: 'swoop', hairColor: '#2a2030', top: 'jacket', topColor: '#3a3f4a', inner: '#e8e0d8', pants: '#2a2f45', glasses: true, scarf: '#c9a14a', prop: 'map', skin: '#e8dbd0'},
  itFiorista: {hair: 'long', hairColor: '#6a3a22', top: 'cardigan', topColor: '#7ab08a', inner: '#f2efe8', pants: '#3a3a52', female: true, blush: true, hat: 'beanie', hatColor: '#f3c6d4', prop: 'flower', skin: '#e4d5c7'},
  itSkater: {hair: 'spiky', hairColor: '#1a1620', top: 'hoodie', topColor: '#d4562e', pants: '#2a2f45', backpack: true, freckles: true, skin: '#dacbbd'},
  itVecchina: {hair: 'bun', hairColor: '#e8e4f0', top: 'cardigan', topColor: '#a05a7a', inner: '#efe6d2', pants: '#3a2f45', female: true, blush: true, glasses: true, scarf: '#6a8aa0', prop: 'cane', skin: '#eee6e2'},
  itTassista: {hair: 'none', hairColor: '#1d1620', top: 'shirt', topColor: '#e8d27a', pants: '#2a2630', cap: '#1d1a28', mustache: '#1d1620', sunglasses: true, skin: '#d6c6b8'},
  itScooterGirl: {hair: 'none', hairColor: '#2a1a1e', top: 'jacket', topColor: '#2a6a8a', inner: '#f2efe8', pants: '#2a2f45', female: true, blush: true, hat: 'helmet', hatColor: '#f3d27a', skin: '#e8dbd0'},
  itNerdBimbo: {hair: 'curl', hairColor: '#17141f', top: 'sweater', topColor: '#3fa66a', pants: '#3d5e93', glasses: true, size: 0.74, freckles: true, prop: 'gelato', skin: '#dacbbd'},
  itNonnoPiccione: {hair: 'none', hairColor: '#cfcbd9', top: 'vest', topColor: '#5a6a4a', inner: '#efe6d2', pants: '#3a3340', hat: 'beret', hatColor: '#6a5a4a', mustache: '#cfcbd9', prop: 'newspaper', skin: '#e9dccf'},
  /** v12 cast (Lungomare + more street life) */
  itPescatoreVecchio: {hair: 'none', hairColor: '#4a3022', top: 'sweater', topColor: '#2f4a7a', pants: '#3a3a52', hat: 'beanie', hatColor: '#b8484a', beard: '#cfcad8', skin: '#e3d0bc', stripes: '#f2eee6'},
  itFarista: {hair: 'none', hairColor: '#4a3022', top: 'jacket', topColor: '#e0b43c', inner: '#2f4a7a', pants: '#2a2f45', hat: 'beanie', hatColor: '#2f4a7a', beard: '#d8d4e0', mustache: '#d8d4e0', skin: '#e6d4c2'},
  itPittrice: {hair: 'bun', hairColor: '#8a3a2a', top: 'shirt', topColor: '#f2eee6', pants: '#34405e', female: true, blush: true, freckles: true, hat: 'beret', hatColor: '#2a2f55', apron: '#8fa0c8', pencil: true},
  itViolinista: {hair: 'swoop', hairColor: '#1a1620', top: 'vest', topColor: '#2a2630', inner: '#f2efe8', pants: '#1f1c28', bowtie: '#b8484a', skin: '#e4d3c4'},
  itNuotatrice: {hair: 'bob', hairColor: '#3a2318', top: 'hoodie', topColor: '#2fa6c8', pants: '#34405e', female: true, blush: true, scarf: '#f2cf43', skin: '#e8d6c6'},
  itVigileUrbano: {hair: 'none', hairColor: '#3a2318', top: 'jacket', topColor: '#2f4a7a', inner: '#f2eee6', pants: '#232a45', hat: 'cop', hatColor: '#f2eee6', mustache: '#3a2318'},
  itAdolescente: {hair: 'spiky', hairColor: '#d4562e', top: 'hoodie', topColor: '#7a62c8', pants: '#2a2f45', backpack: true, freckles: true, skin: '#dccdbf'},
  itFotografa: {hair: 'long', hairColor: '#2a1a1e', top: 'jacket', topColor: '#4a6a5a', inner: '#efe6d2', pants: '#34405e', female: true, blush: true, glasses: true, prop: 'camera'},
  /* v14 cast: the people an Italian street actually has (nun, priest, widow in black headscarf, tailor, nonna with a bun, chef, kid, biker, tourist) */
  itNonnaCuoca: {hair: 'bun', hairColor: '#d8d4e4', top: 'cardigan', topColor: '#a8506a', inner: '#efe6d2', pants: '#3a3340', female: true, blush: true, glasses: true, apron: '#f2eee6'},
  itChefStellato: {hair: 'none', hairColor: '#2a1a1e', top: 'jacket', topColor: '#f6f3fc', pants: '#2a2f45', hat: 'chef', hatColor: '#f6f3fc', scarf: '#2a3f7a', mustache: '#2a1a1e', size: 1.03},
  itBambina: {hair: 'bob', hairColor: '#4a2a22', top: 'sweater', topColor: '#e0607a', pants: '#4468a0', female: true, blush: true, freckles: true, size: 0.72},
  itVedova: {hair: 'hijab', hairColor: '#1f1b2a', top: 'cardigan', topColor: '#2a2a38', inner: '#cfcbd9', pants: '#2a2630', female: true, glasses: true},
  itSuoraMadre: {hair: 'hijab', hairColor: '#1f1b2a', top: 'cassock', topColor: '#1f1b2a', inner: '#f6f3fc', pants: '#1f1b2a', female: true, blush: true},
  itDonPeppe: {hair: 'none', hairColor: '#cfcbd9', top: 'cassock', topColor: '#1d1a26', inner: '#f6f3fc', pants: '#1d1a26', glasses: true},
  itBikerBarbuto: {hair: 'spiky', hairColor: '#2a1a1e', top: 'jacket', topColor: '#2a2a34', inner: '#c4443f', pants: '#232637', hat: 'helmet', hatColor: '#c4443f', beard: '#2a1a1e'},
  itTuristaHawaii: {hair: 'swoop', hairColor: '#8a6a3a', top: 'shirt', topColor: '#e8a04a', pants: '#8aa0b8', hat: 'sun', hatColor: '#e8dcb8', sunglasses: true, backpack: true, prop: 'camera'},
  itSarta: {hair: 'bob', hairColor: '#3a2a3a', top: 'vest', topColor: '#6a4a7a', inner: '#f2efe8', pants: '#2a2f45', female: true, glasses: true, scarf: '#e8c04a', pencil: true},
  /* v15 opera-house cast (8) */
  itSoprano: {hair: 'long', hairColor: '#2a1418', top: 'cardigan', topColor: '#8a1c3a', inner: '#f2e6d8', pants: '#3a1a2a', female: true, blush: true, scarf: '#e8c04a'},
  itTenore: {hair: 'swoop', hairColor: '#1c1418', top: 'jacket', topColor: '#1d1a26', inner: '#f6f3fc', pants: '#1d1a26', bowtie: '#c4443f', mustache: '#1c1418'},
  itMaestro: {hair: 'swoop', hairColor: '#e4e0ea', top: 'jacket', topColor: '#14111a', inner: '#f6f3fc', pants: '#14111a', bowtie: '#14111a', glasses: true, size: 1.02},
  itBallerina: {hair: 'bun', hairColor: '#8a5a3a', top: 'sweater', topColor: '#f0c8d4', pants: '#f0c8d4', female: true, blush: true, scarf: '#ffffff'},
  itMacchinista: {hair: 'none', hairColor: '#3a2a2a', top: 'vest', topColor: '#2f3a52', inner: '#c9c1d8', pants: '#2a2a34', hat: 'beanie', hatColor: '#2a2a34', beard: '#3a2a2a', size: 1.04},
  itCritico: {hair: 'none', hairColor: '#cfcbd9', top: 'jacket', topColor: '#2a2438', inner: '#f6f3fc', pants: '#2a2438', hat: 'tophat', hatColor: '#1c1822', glasses: true, mustache: '#9a96a8', bowtie: '#6a2a3a'},
  itImpresario: {hair: 'none', hairColor: '#2a1a1e', top: 'vest', topColor: '#6a1c2a', inner: '#f2e6d8', pants: '#1d1a26', mustache: '#2a1a1e', scarf: '#e8c04a', size: 1.05},
  itSuggeritrice: {hair: 'bob', hairColor: '#b8b0c8', top: 'cardigan', topColor: '#5a4a6a', inner: '#f2efe8', pants: '#2a2f45', female: true, glasses: true, size: 0.98},
  itSindaco: {hair: 'none', hairColor: '#cfc3b0', top: 'vest', topColor: '#7b3f55', inner: '#f2efe8', pants: '#2f2a3d', hat: 'tophat', hatColor: '#2a2630', mustache: '#cfc3b0', bowtie: '#2f8a4a', scarf: '#2f8a4a', skin: '#ecdfd2', size: 1.04},
  bnApu: {hair: 'bun', hairColor: '#241d2e', top: 'jacket', topColor: '#a03e66', inner: '#e8e0d8', pants: '#2d3b55', female: true, blush: true},
};

export interface CharState {
  face: Face;
  lookX: number; // -1..1 (turns the features, fakes a 3/4 view)
  lookY: number;
  armsA: Arms;
  armsB: Arms;
  armsT: number; // blend 0..1
  talk: boolean;
  walk: number | null; // walk phase radians, null = standing
  /** v13: +1 walking screen-right, -1 screen-left (stance foot must move backwards relative to the body) */
  walkDir?: 1 | -1;
  /** v13: seated pose (knees forward, shins down); the actor is dropped by SIT_DROP metres in Actor.tsx */
  sit?: boolean;
  legs: boolean;
  tilt: number; // head tilt radians
  seed: number;
  /** v4 acting channels (all optional => v3 behaviour) */
  faceB?: Face;     // expression we are blending TOWARD (face = from)
  faceT?: number;   // 0..1 blend between face and faceB (numeric params lerp, mouth flips at .5)
  mouth?: number;   // 0..1 jaw opening from the speech envelope (overrides the random flap while talk=true)
  pop?: number;     // v6: 0..1 squash/stretch accent on an expression change (peaks mid-blend)
  /** v7: body yaw, -1..1 (+ = turned toward viewer-right). Independent of the gaze: two people talking stand 3/4 to each other. */
  facing?: number;
  /** v7: speech stress 0..1; non-rest gestures bounce on it (beat gestures) */
  stress?: number;
  /** v8: seconds since the current expression started, shot time, handheld prop */
  since?: number;
  t?: number;
  prop?: Prop;
  /** v15: back of the head (OTS foreground): hair cap over the skull, no face / beard — the film's foreground head is never seen from the front */
  back?: boolean;
  blink?: number;   // 0 = lids shut .. 1 = open; when set it REPLACES the built-in metronome blink
  /** v20 P1-7 overlap: head counter-rotation (radians) so the head LAGS the body sway by ~3 frames instead of being welded to it */
  headLag?: number;
}

/**
 * v6: arm gesture timing. The old `ease.soft` was a plain S-slide: no anticipation, no overshoot, no settle -> every gesture
 * read as a slider moving between two poses.  This curve dips ~12 % back first (anticipation), then overshoots ~6 % and settles.
 * Input u = seconds-since-change / duration (0..1). Output may leave 0..1 on purpose (poses are extrapolated).
 */
export const armCurve = (u: number) => {
  const x = clamp(u);
  if (x >= 1) return 1;
  const A = 0.14, dip = -0.12;
  if (x < A) return dip * Math.sin((x / A) * Math.PI * 0.5);
  const y = (x - A) / (1 - A);
  const c1 = 1.3, c3 = c1 + 1;
  const eb = 1 + c3 * Math.pow(y - 1, 3) + c1 * Math.pow(y - 1, 2);
  return dip + (1 - dip) * eb;
};

/** positive modulo: JS `%` keeps the sign, which made negative seeds hold the eyes wide open (audit v4 B1) */
export const pmod = (x: number, m: number) => ((x % m) + m) % m;

export interface LightFx {
  rim: number; // 0..1 white halo around the silhouette
  shade: string; // colour of the shadow side
  shadeAmt: number; // 0..1
  lightDir: number; // -1 (light from left) .. 1 (from right)
  tint?: string;
}

/* ---------------- ink helpers (line boil) ---------------- */
type P = [number, number];
// v18: the line boil was white-ish noise re-rolled every 2nd frame (15 fps) at 1.4-2.4 px per vertex = the 'jittering characters'. Now a slow continuous drift (<= 0.8 px) so the ink breathes instead of twitching.
const wob = (seed: number, i: number, bt: number, amp: number) => n2('w' + seed, i * 0.83, bt * 0.61) * amp * 0.38;

function blobPath(ctx: CanvasRenderingContext2D, pts: P[], seed: number, bt: number, amp = 1.8) {
  const p = pts.map(([x, y], i) => [x + wob(seed, i, bt, amp), y + wob(seed + 77, i, bt, amp)] as P);
  const n = p.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(p[n - 1], p[0]);
  ctx.beginPath();
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const c = p[i];
    const m = mid(p[i], p[(i + 1) % n]);
    ctx.quadraticCurveTo(c[0], c[1], m[0], m[1]);
  }
  ctx.closePath();
}

const circlePts = (cx: number, cy: number, rx: number, ry: number, n = 36): P[] =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P;
  });

/** v11: egg skull — the upper half is the old circle (hair/hat/cap geometry unchanged), the lower half narrows into a jaw and drops into a chin.
 *  The reference film never draws a compass-perfect circle: every head has a cheek-to-chin taper. */
const eggPts = (cx: number, cy: number, r: number, n = 48, jaw = 0): P[] =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2, sn = Math.sin(a), low = Math.max(0, sn);
    // v18 jaw: 0 = soft round cheeks; 1 = narrower cheeks (taper starts earlier, exponent 1.5) and a longer, squarer-pointed chin
    // v22 CRIT-P1: amplitude up (taper 0.1→0.16, drop 17→26) — the before/after jaw delta was subliminal at render size
    const taper = 0.15 + 0.16 * jaw, tp = 2.2 - 0.8 * jaw, drop = 13 + 26 * jaw;
    return [cx + Math.cos(a) * r * (1 - taper * low ** tp), cy + sn * (r - 2 + drop * low ** (1.6 - 0.35 * jaw))] as P;
  });

/** v11: stable per-look hash so one character always wears the same shoes */
const lookHash = (k: string) => { let h = 7; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; };
const SHOES = ['#e9e6f4', '#3a3550', '#b9473f', '#7a5a3e', '#2f4a7a', '#d8c9a0'];

const polyPts = (corners: P[], sub = 3): P[] => {
  const out: P[] = [];
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % corners.length];
    for (let s = 0; s < sub; s++) out.push([lerp(c[0], d[0], s / sub), lerp(c[1], d[1], s / sub)]);
  });
  return out;
};

function shape(ctx: CanvasRenderingContext2D, pts: P[], fill: string | CanvasGradient, seed: number, bt: number, lw = 8, amp = 1.8) {
  blobPath(ctx, pts, seed, bt, amp);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw * INK_K;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/** v10: teardrop outline (tip up) */
function dropPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x, y - r * 1.9);
  ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x + r * 0.95, y + r * 0.35);
  ctx.arc(x, y + r * 0.35, r * 0.95, 0, Math.PI, false);
  ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.9); ctx.closePath();
}
/** v10: a tear ribbon — sampled centre line, width tapering w0 -> w1, round end, travelling glints; replaces the v9 flat-bottomed blue rectangles */
function tearStream(ctx: CanvasRenderingContext2D, x0: number, y0: number, len: number, w0: number, w1: number, frame: number, phase: number, sd: number, flare = false) {
  const N = 14, L: P[] = [], R: P[] = [], C: P[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const cx = x0 + sd * Math.sin(t * 2.4) * (flare ? 26 : 12) + Math.sin(t * 7 - frame * 0.3 + phase) * (flare ? 5.5 : 2.4) * (0.35 + t);
    const cy = y0 + t * len;
    const hw = (w0 + (w1 - w0) * Math.pow(t, 0.8)) / 2 * (1 + (flare ? 0.14 : 0.05) * Math.sin(t * 11 - frame * 0.45 + phase));
    L.push([cx - hw, cy]); R.push([cx + hw, cy]); C.push([cx, cy]);
  }
  const end = C[N], hwEnd = (w1) / 2;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(L[i][0], L[i][1]);
  ctx.arc(end[0], end[1], hwEnd, Math.PI, 0, true);
  for (let i = N; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
  g.addColorStop(0, 'rgba(210,238,255,0.95)'); g.addColorStop(0.65, 'rgba(150,200,250,0.82)'); g.addColorStop(1, 'rgba(120,180,246,0.45)');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(38,66,138,0.85)'; ctx.stroke();
  // glossy streak + travelling glints
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(3, w1 * 0.22);
  ctx.beginPath(); for (let i = 1; i < N - 1; i++) { const p = [L[i][0] + (R[i][0] - L[i][0]) * 0.28, L[i][1]]; if (i === 1) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); } ctx.stroke();
  for (let k = 0; k < 2; k++) { const ph = ((frame * 0.035 + k * 0.5 + phase * 0.1) % 1); const i = Math.min(N - 1, Math.floor(ph * N)); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(C[i][0] + 2, C[i][1], 3.2, 6.5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/* v10 HANDS: v9 drew every hand as a bare circle + thumb stub (no fingers); now a palm + 4 fingers + thumb, oriented along the forearm */
type HandPose = 'open' | 'flat' | 'fist' | 'point' | 'relaxed' | 'pinch';
const HAND_OF: Partial<Record<Arms, HandPose>> = {
  wave: 'open', up: 'open', shrug: 'open', heart: 'open', clap: 'flat', point: 'point', fist: 'fist', hip: 'fist', propUp: 'fist', purse: 'pinch',
  think: 'relaxed', hold: 'relaxed', cross: 'relaxed', beckon: 'relaxed', rest: 'relaxed',
};
function drawHand(ctx: CanvasRenderingContext2D, elbow: P, hand: P, pose: HandPose, skin: string, right: boolean, frame: number, seed: number) {
  const ang = Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]);
  const ts = right ? 1 : -1; // thumb side (inner side of the hand)
  const caps: Array<[number, number, number, number, number]> = [];
  const blobs: Array<[number, number, number, number]> = [[20, 0, 25, 27]];
  const sway = Math.sin(frame * 0.07 + seed) * 0.05;
  const ys = [-24, -8, 8, 24];
  const len = [24, 30, 30, 23];
  if (pose === 'open' || pose === 'flat') {
    const fan = pose === 'open' ? 0.2 : 0.04;
    ys.forEach((y, i) => { const a = (i - 1.5) * fan + sway; caps.push([36, y, 36 + Math.cos(a) * (len[i] + 8), y + Math.sin(a) * (len[i] + 8), 12]); });
    caps.push([14, ts * 20, 14 + 20, ts * (20 + (pose === 'open' ? 26 : 12)), 13]);
  } else if (pose === 'fist') {
    ys.forEach((y) => blobs.push([40, y * 0.92, 11, 11]));
    caps.push([26, ts * 20, 50, ts * 6, 12]);
  } else if (pose === 'point') {
    caps.push([36, ts * 17, 36 + 50, ts * 17 + Math.sin(frame * 0.09 + seed) * 2, 12]);
    [5, -7, -19].forEach((y) => blobs.push([38, ts * y, 10, 10]));
    caps.push([26, ts * 28, 46, ts * 20, 12]);
  } else if (pose === 'pinch') {
    ys.forEach((y, i) => caps.push([36, y, 62, y * 0.14 + ts * 2, 11 - i * 0.2]));
    caps.push([24, ts * 26, 60, ts * 5, 12]);
  } else { // relaxed: fingers together, slightly curled, thumb laid along the palm
    ys.forEach((y, i) => caps.push([36, y, 36 + len[i] * 0.78, y * 0.92 + sway * 60 * (i - 1.5) * 0.15, 12]));
    caps.push([14, ts * 25, 40, ts * 25, 12]);
  }
  ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(ang); ctx.translate(-10, 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const INKW = 5.5;
  ctx.strokeStyle = INK; ctx.fillStyle = INK;
  caps.forEach(([x1, y1, x2, y2, w]) => { ctx.lineWidth = w + INKW * 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
  blobs.forEach(([x, y, rx, ry]) => { ctx.beginPath(); ctx.ellipse(x, y, rx + INKW, ry + INKW, 0, 0, Math.PI * 2); ctx.fill(); });
  ctx.strokeStyle = skin; ctx.fillStyle = skin;
  caps.forEach(([x1, y1, x2, y2, w]) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
  blobs.forEach(([x, y, rx, ry]) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); });
  // knuckle crease so a flat palm reads as a hand, not a pad
  ctx.strokeStyle = 'rgba(40,24,50,0.28)'; ctx.lineWidth = 3;
  if (pose !== 'fist') { ctx.beginPath(); ctx.moveTo(34, -20); ctx.quadraticCurveTo(38, 0, 34, 20); ctx.stroke(); }
  ctx.restore();
}

function limb(ctx: CanvasRenderingContext2D, pts: P[], width: number, fill: string, bt: number, seed: number, hi = true) {
  const p = pts.map(([x, y], i) => [x + wob(seed, i, bt, 1.4), y + wob(seed + 5, i, bt, 1.4)] as P);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const m: P = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
      ctx.quadraticCurveTo(p[i][0], p[i][1], i === p.length - 2 ? p[i + 1][0] : m[0], i === p.length - 2 ? p[i + 1][1] : m[1]);
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 14 * INK_K;
  ctx.stroke();
  path();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  if (hi) {
    ctx.save();
    ctx.translate(-width * 0.2, 0);
    path();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(4, width * 0.16);
    ctx.stroke();
    ctx.restore();
  }
}

const shadeCol = (c: string, a: number) => {
  // darken/lighten hex by factor a (<1 darker)
  const n = parseInt(c.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * a), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * a), 0, 255);
  const b = clamp(Math.round((n & 255) * a), 0, 255);
  return `rgb(${r},${g},${b})`;
};

/* ---------------- poses ---------------- */
const SL: P = [236, 458];
const SR: P = [404, 458];
const ARMS: Record<Arms, {l: P[]; r: P[]}> = {
  rest: {l: [SL, [200, 560], [210, 655]], r: [SR, [440, 560], [430, 655]]},
  propUp: {l: [SL, [200, 560], [210, 655]], r: [SR, [456, 540], [404, 520]]},
  hold: {l: [SL, [205, 570], [285, 610]], r: [SR, [435, 570], [355, 610]]},
  cross: {l: [SL, [212, 560], [340, 585]], r: [SR, [428, 560], [300, 560]]},
  wave: {l: [SL, [200, 560], [210, 655]], r: [SR, [490, 430], [510, 320]]},
  point: {l: [SL, [200, 560], [210, 655]], r: [SR, [490, 470], [590, 460]]},
  hip: {l: [SL, [200, 560], [210, 655]], r: [SR, [500, 540], [430, 625]]},
  up: {l: [SL, [160, 400], [150, 300]], r: [SR, [480, 400], [490, 300]]},
  purse: {l: [SL, [200, 560], [210, 655]], r: [SR, [478, 520], [452, 410]]},
  shrug: {l: [SL, [150, 540], [96, 452]], r: [SR, [490, 540], [544, 452]]},
  heart: {l: [SL, [200, 560], [210, 655]], r: [SR, [450, 540], [350, 505]]},
  think: {l: [SL, [200, 560], [210, 655]], r: [SR, [452, 540], [374, 454]]},
  fist: {l: [SL, [200, 560], [210, 655]], r: [SR, [494, 440], [506, 352]]},
  clap: {l: [SL, [214, 560], [296, 520]], r: [SR, [426, 560], [344, 520]]},
  beckon: {l: [SL, [200, 560], [210, 655]], r: [SR, [500, 520], [566, 470]]},
};
const lerpPts = (a: P[], b: P[], t: number): P[] => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)] as P);

/* ---------------- expressions ---------------- */
interface Ex {
  lid: number; browY: number; tilt: number; browR?: number;
  mouth: 'flat' | 'smile' | 'smirk' | 'frown' | 'o' | 'laugh' | 'wavy' | 'grimace' | 'wail' | 'shout' | 'pout' | 'grin' | 'drool' | 'yawn' | 'clench' | 'lopsided' | 'tongue' | 'kiss' | 'cat';
  /** v8 eye style (default = black bead) */
  eyes?: 'heart' | 'spiral' | 'tiny' | 'dot' | 'star' | 'side' | 'fire' | 'blank' | 'puppy' | 'slit' | 'roll';
  /** v8 comic effects drawn around the head */
  fx?: Array<'hearts' | 'sparkles' | 'question' | 'shock' | 'gloom' | 'stars' | 'bags' | 'exhale' | 'glint' | 'zzz' | 'notes' | 'exclaim' | 'steam' | 'petals' | 'sweatdrop'>;
  closed?: 'up' | 'down';
  /** v7: 1 = right eye shut (wink), -1 = left */
  wink?: 1 | -1;
  sparkle?: boolean; tears?: boolean; sweat?: boolean; vein?: boolean;
  /** v9 anime waterfall tears */
  streams?: boolean;
  /** extra blush 0..1 even for characters without cheeks painted */
  flush?: number;
}
const FACES: Record<Face, Ex> = {
  neutral: {lid: 0.96, browY: -2, tilt: 0, mouth: 'flat'},
  attentive: {lid: 1.0, browY: -5, tilt: -0.05, mouth: 'flat'},
  curious: {lid: 1.05, browY: -8, tilt: 0, browR: -14, mouth: 'smirk'},
  amused: {lid: 0.92, browY: -6, tilt: -0.1, mouth: 'smile', flush: 0.15},
  smirk: {lid: 0.72, browY: 0, tilt: 0.05, browR: -9, mouth: 'smirk'},
  sly: {lid: 0.58, browY: 2, tilt: 0.28, mouth: 'smirk', eyes: 'side'}, // v12: sideways glance, no longer a twin of smirk/smug
  smile: {lid: 0.88, browY: -4, tilt: -0.05, mouth: 'smile'},
  laugh: {lid: 0, browY: -6, tilt: -0.1, mouth: 'laugh', closed: 'up'},
  surprise: {lid: 1.15, browY: -20, tilt: -0.08, mouth: 'o'},
  bored: {lid: 0.48, browY: 4, tilt: 0.06, mouth: 'flat'},
  sad: {lid: 0.7, browY: 0, tilt: -0.34, mouth: 'frown'},
  sleep: {lid: 0, browY: 4, tilt: -0.04, mouth: 'flat', closed: 'down'},
  sing: {lid: 0.85, browY: -4, tilt: -0.06, mouth: 'o'},
  angry: {lid: 0.5, browY: 3, tilt: 0.5, mouth: 'grimace', vein: true},
  worried: {lid: 0.98, browY: -9, tilt: -0.55, mouth: 'wavy', sweat: true},
  awe: {lid: 1.2, browY: -18, tilt: -0.12, mouth: 'o', sparkle: true},
  wink: {lid: 0.85, browY: -3, tilt: -0.04, mouth: 'smirk', wink: 1},
  cry: {lid: 0.55, browY: 2, tilt: -0.6, mouth: 'wail', tears: true},
  shy: {lid: 0.7, browY: -2, tilt: -0.22, mouth: 'wavy', flush: 1},
  disgust: {lid: 0.46, browY: 4, tilt: 0.3, browR: -6, mouth: 'grimace'},
  shout: {lid: 0.7, browY: -6, tilt: 0.32, mouth: 'shout'},
  pout: {lid: 0.66, browY: 1, tilt: 0.22, mouth: 'pout', flush: 0.45},
  smug: {lid: 0.5, browY: -3, tilt: 0.12, browR: -8, mouth: 'smirk', fx: ['glint']}, // v12: was a twin of 'smirk'
  love: {lid: 1, browY: -8, tilt: -0.15, mouth: 'smile', eyes: 'heart', flush: 0.9, fx: ['hearts']},
  dizzy: {lid: 1, browY: 2, tilt: -0.3, mouth: 'wavy', eyes: 'spiral', fx: ['stars']},
  terrified: {lid: 1.2, browY: -20, tilt: -0.6, mouth: 'wail', eyes: 'tiny', sweat: true, fx: ['shock', 'gloom']},
  deadpan: {lid: 0.62, browY: 0, tilt: 0, mouth: 'flat', eyes: 'dot'},
  excited: {lid: 1.1, browY: -14, tilt: -0.12, mouth: 'grin', eyes: 'star', flush: 0.5, fx: ['sparkles']},
  embarrassed: {lid: 0.6, browY: -2, tilt: -0.3, mouth: 'lopsided', flush: 1, sweat: true},
  proud: {lid: 0, browY: -8, tilt: -0.06, mouth: 'smirk', closed: 'up', flush: 0.25, fx: ['sparkles']},
  confused: {lid: 0.9, browY: -6, tilt: 0, browR: -16, mouth: 'wavy', fx: ['question']},
  relieved: {lid: 0, browY: -2, tilt: -0.3, mouth: 'smile', closed: 'down', fx: ['exhale']},
  jealous: {lid: 0.5, browY: 2, tilt: 0.35, mouth: 'pout', eyes: 'side', flush: 0.15},
  tired: {lid: 0.5, browY: 5, tilt: -0.1, mouth: 'yawn', fx: ['bags']},
  hungry: {lid: 1, browY: -6, tilt: -0.15, mouth: 'drool', eyes: 'star'},
  scheming: {lid: 0.55, browY: 3, tilt: 0.45, mouth: 'grin', fx: ['glint']},
  determined: {lid: 0.8, browY: 4, tilt: 0.55, mouth: 'clench', eyes: 'fire'},
  joycry: {lid: 0, browY: -8, tilt: -0.4, mouth: 'laugh', closed: 'up', tears: true},
  nervous: {lid: 0.95, browY: -8, tilt: -0.4, mouth: 'clench', sweat: true},
  gasp: {lid: 1.25, browY: -22, tilt: -0.1, mouth: 'o', eyes: 'tiny', fx: ['exclaim']},
  gloom: {lid: 0.5, browY: 6, tilt: -0.3, mouth: 'frown', fx: ['gloom']},
  // v9
  cheeky: {lid: 0.85, browY: -5, tilt: -0.08, mouth: 'tongue', wink: 1, flush: 0.3},
  kiss: {lid: 0.8, browY: -4, tilt: -0.12, mouth: 'kiss', flush: 0.7, fx: ['hearts']},
  awkward: {lid: 0.8, browY: -6, tilt: -0.35, browR: -4, mouth: 'lopsided', sweat: true, eyes: 'side', fx: ['gloom']},
  stunned: {lid: 1, browY: -12, tilt: 0, mouth: 'flat', eyes: 'blank', fx: ['shock']},
  rage: {lid: 0.5, browY: 6, tilt: 0.7, mouth: 'shout', eyes: 'slit', vein: true, fx: ['steam']},
  sob: {lid: 0.5, browY: 3, tilt: -0.7, mouth: 'wail', tears: true, streams: true},
  puppy: {lid: 1.2, browY: -12, tilt: -0.55, mouth: 'cat', eyes: 'puppy', flush: 0.3},
  evil: {lid: 0.55, browY: 4, tilt: 0.65, mouth: 'grin', eyes: 'dot', fx: ['glint']},
  suspicious: {lid: 0.4, browY: 3, tilt: 0.2, browR: -10, mouth: 'flat', eyes: 'side'},
  giggle: {lid: 0, browY: -6, tilt: -0.12, mouth: 'cat', closed: 'up', flush: 0.8, fx: ['sparkles']},
  dreamy: {lid: 0.6, browY: -6, tilt: -0.2, mouth: 'smile', eyes: 'star', flush: 0.55, fx: ['petals']},
  yum: {lid: 0, browY: -4, tilt: -0.2, mouth: 'cat', closed: 'up', flush: 0.5, fx: ['sparkles']},
  /** v12 */
  eyeroll: {lid: 0.62, browY: -3, tilt: 0.05, browR: -12, mouth: 'flat', eyes: 'roll'},
  panic: {lid: 1.25, browY: -22, tilt: -0.65, mouth: 'shout', eyes: 'tiny', sweat: true, fx: ['shock']},
  starstruck: {lid: 1.2, browY: -18, tilt: -0.1, mouth: 'o', eyes: 'star', flush: 0.6, fx: ['sparkles']},
  cringe: {lid: 0.55, browY: -6, tilt: -0.45, browR: 6, mouth: 'clench', sweat: true, flush: 0.3},
  mischief: {lid: 0.66, browY: -10, tilt: 0.4, browR: -18, mouth: 'cat', flush: 0.2, fx: ['glint']},
  freezing: {lid: 0.75, browY: -2, tilt: -0.3, mouth: 'clench', flush: 0.35, fx: ['exhale']},
  heroic: {lid: 0.78, browY: -8, tilt: 0.3, mouth: 'smirk', flush: 0.1, fx: ['glint', 'sparkles']},
  blissful: {lid: 0, browY: -6, tilt: -0.25, mouth: 'smile', closed: 'up', flush: 0.9, fx: ['hearts']},
  /** v13 */
  passionate: {lid: 1.0, browY: -12, tilt: 0.45, browR: -4, mouth: 'grin', eyes: 'fire', flush: 0.5, fx: ['sparkles']},      // "Ma come!" — the whole face argues
  offended: {lid: 0.55, browY: -4, tilt: 0.28, browR: -10, mouth: 'pout', eyes: 'side', flush: 0.55, fx: ['steam']},          // chin up, eyes away: "Come ti permetti?"
  tipsy: {lid: 0.42, browY: -3, tilt: -0.1, mouth: 'lopsided', eyes: 'side', flush: 1, fx: ['stars']},                         // brindisi
  pensive: {lid: 0.8, browY: -9, tilt: -0.2, browR: -14, mouth: 'flat', eyes: 'side', fx: ['question']},                       // "Mah… chissà"
  flirty: {lid: 0.55, browY: -6, tilt: 0.1, mouth: 'smirk', wink: 1, flush: 0.55, fx: ['hearts']},
  nostalgic: {lid: 0.4, browY: -5, tilt: -0.3, mouth: 'smile', eyes: 'side', flush: 0.35, fx: ['petals']},
  /** v14 */
  chefkiss: {lid: 0, browY: -8, tilt: -0.15, mouth: 'kiss', closed: 'up', flush: 0.6, fx: ['sparkles', 'hearts']},               // "Perfetto!" fingertips-to-lips
  scandalized: {lid: 1.2, browY: -22, tilt: -0.25, browR: -8, mouth: 'o', eyes: 'tiny', sweat: true, flush: 0.2, fx: ['exclaim', 'shock']},
  triumphant: {lid: 0, browY: -11, tilt: 0.22, mouth: 'grin', closed: 'up', flush: 0.35, fx: ['sparkles', 'glint']},
  skeptical: {lid: 0.68, browY: 2, tilt: 0.12, browR: -22, mouth: 'lopsided', eyes: 'side'},                                     // one brow up, "davvero?"
  sheepish: {lid: 0.8, browY: -9, tilt: -0.38, mouth: 'wavy', sweat: true, flush: 0.75, fx: ['sweatdrop']},                      // "scusa..."
  wistful: {lid: 0.5, browY: -8, tilt: -0.42, mouth: 'smile', tears: true, flush: 0.3, eyes: 'side'},                           // bittersweet: smiling AND wet-eyed
  grumpy: {lid: 0.45, browY: 3, tilt: 0.52, mouth: 'frown', vein: true, fx: ['bags']},
  /** v15 */
  operatic: {lid: 0, browY: -17, tilt: -0.32, mouth: 'shout', closed: 'up', flush: 0.3, fx: ['notes', 'sparkles', 'glint']},            // full-chest aria, eyes shut, brows lifted
  stagefright: {lid: 1.1, browY: -14, tilt: -0.55, mouth: 'grimace', eyes: 'tiny', sweat: true, flush: 0.1, fx: ['sweatdrop', 'gloom']},   // frozen in the wings
  moved: {lid: 0.3, browY: -10, tilt: -0.5, mouth: 'wavy', eyes: 'puppy', tears: true, streams: true, flush: 0.55, fx: ['sparkles']},      // commosso: lip trembling, eyes brimming
  swoon: {lid: 0, browY: -12, tilt: -0.4, mouth: 'o', closed: 'down', flush: 0.5, fx: ['stars', 'exhale']},                             // the back-of-hand-to-forehead faint
  haughty: {lid: 0.36, browY: -4, tilt: 0.2, browR: -24, mouth: 'smirk', eyes: 'slit', fx: ['glint']},                                     // the critic: chin up, nose in the air
  ecstatic: {lid: 0, browY: -13, tilt: -0.1, mouth: 'laugh', closed: 'up', tears: true, flush: 0.85, fx: ['sparkles', 'hearts']},
  whistle: {lid: 0.7, browY: -3, tilt: -0.05, mouth: 'kiss', eyes: 'side', fx: ['notes']},
};
// sleeping / singing get their own comic marks
FACES.sleep.fx = ['zzz']; FACES.sing.fx = ['notes']; FACES.sad.fx = ['gloom'];
export const FACE_NAMES = Object.keys(FACES) as Face[];

/* ---------------- v8 small shape helpers ---------------- */
function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}
function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, pts: number) {
  ctx.beginPath();
  const n = pts * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * (pts === 4 ? 0.28 : 0.45) : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 6) => {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
};
/** v8 handheld props. (x,y) = the hand; props are drawn UNDER the fist so the hand grips them. 'valigia' hangs from the LEFT hand. */
function drawProp(ctx: CanvasRenderingContext2D, prop: Prop, x: number, y: number, frame: number, look: Look) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (prop) {
    case 'espresso': {
      ctx.beginPath(); ctx.ellipse(x, y + 8, 44, 11, 0, 0, Math.PI * 2); ctx.fillStyle = '#f1eef8'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      rr(ctx, x - 26, y - 34, 52, 42, 12, '#f6f3fc', 6);
      ctx.beginPath(); ctx.arc(x + 30, y - 14, 15, -1.2, 1.2); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#5a3524'; ctx.beginPath(); ctx.ellipse(x, y - 33, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5;
      for (let i = 0; i < 2; i++) { const ph = (frame * 0.7 + i * 20) % 40; ctx.globalAlpha = 1 - ph / 40; ctx.beginPath(); ctx.moveTo(x - 8 + i * 16, y - 40 - ph); ctx.quadraticCurveTo(x - 16 + i * 16 + Math.sin(ph * 0.3) * 6, y - 52 - ph, x - 8 + i * 16, y - 62 - ph); ctx.stroke(); }
      break; }
    case 'phone': {
      ctx.save(); ctx.translate(x + 4, y - 18); ctx.rotate(0.14);
      rr(ctx, -19, -44, 38, 72, 8, '#1d1a28', 6); ctx.fillStyle = `rgba(140,200,255,${0.8 + Math.sin(frame * 0.2) * 0.1})`; ctx.beginPath(); ctx.roundRect(-14, -38, 28, 56, 4); ctx.fill();
      ctx.restore(); break; }
    case 'gelato': {
      ctx.beginPath(); ctx.moveTo(x - 20, y - 8); ctx.lineTo(x + 20, y - 8); ctx.lineTo(x, y + 52); ctx.closePath(); ctx.fillStyle = '#e6b66a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,70,20,0.5)'; ctx.beginPath(); ctx.moveTo(x - 12, y - 6); ctx.lineTo(x + 6, y + 30); ctx.moveTo(x + 12, y - 6); ctx.lineTo(x - 6, y + 30); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 26, 27, 0, Math.PI * 2); ctx.fillStyle = '#f7a8c4'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 4, y - 62, 22, 0, Math.PI * 2); ctx.fillStyle = '#9fe0cf'; ctx.fill(); ctx.stroke();
      break; }
    case 'pizza': {
      ctx.beginPath(); ctx.moveTo(x - 38, y - 70); ctx.quadraticCurveTo(x, y - 84, x + 38, y - 70); ctx.lineTo(x + 4, y + 6); ctx.closePath(); ctx.fillStyle = '#efb347'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 38, y - 70); ctx.quadraticCurveTo(x, y - 84, x + 38, y - 70); ctx.lineWidth = 14; ctx.strokeStyle = '#c98a35'; ctx.stroke();
      [[x - 14, y - 50], [x + 12, y - 40], [x - 2, y - 20]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fillStyle = '#c4443f'; ctx.fill(); });
      ctx.strokeStyle = 'rgba(255,240,180,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 26, y - 62); ctx.quadraticCurveTo(x - 20, y - 20, x - 4, y - 4); ctx.stroke();
      break; }
    case 'valigia': {
      ctx.beginPath(); ctx.moveTo(x - 6, y + 10); ctx.lineTo(x - 6, y + 34); ctx.moveTo(x + 6, y + 10); ctx.lineTo(x + 6, y + 34); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      rr(ctx, x - 50, y + 30, 100, 76, 10, '#9a5a3a', 7);
      ctx.strokeStyle = '#d9a35a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 50, y + 56); ctx.lineTo(x + 50, y + 56); ctx.moveTo(x - 50, y + 80); ctx.lineTo(x + 50, y + 80); ctx.stroke();
      rr(ctx, x - 9, y + 62, 18, 14, 4, '#e8c25a', 4);
      break; }
    case 'umbrella': {
      ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + 4, y + 70); ctx.lineTo(x + 20, y - 150); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 6, y + 10); ctx.quadraticCurveTo(x + 6, y - 40, x + 18, y - 150); ctx.lineTo(x + 30, y - 150); ctx.quadraticCurveTo(x + 36, y - 40, x + 10, y + 10); ctx.closePath(); ctx.fillStyle = look.topColor || '#b0443a'; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - 6, y + 82, 12, 0.3, Math.PI * 1.1); ctx.lineWidth = 10; ctx.stroke();
      break; }
    case 'map': {
      ctx.save(); ctx.translate(x + 6, y - 26); ctx.rotate(-0.1);
      rr(ctx, -46, -40, 92, 80, 4, '#efe2b8', 6); ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-15, -40); ctx.lineTo(-15, 40); ctx.moveTo(16, -40); ctx.lineTo(16, 40); ctx.stroke();
      ctx.strokeStyle = '#c4443f'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(-36, 24); ctx.quadraticCurveTo(-4, -30, 34, -8); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore(); break; }
    case 'flower': {
      ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x + 4, y - 74); ctx.stroke(); ctx.strokeStyle = '#4f9a58'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x + 4, y - 74); ctx.stroke();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; ctx.beginPath(); ctx.arc(x + 4 + Math.cos(a) * 17, y - 88 + Math.sin(a) * 17, 13, 0, Math.PI * 2); ctx.fillStyle = '#e8506a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x + 4, y - 88, 11, 0, Math.PI * 2); ctx.fillStyle = '#f2c230'; ctx.fill(); ctx.stroke();
      break; }
    case 'camera': {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 30, y - 50); ctx.quadraticCurveTo(x - 60, y - 120, x - 100, y - 70); ctx.stroke();
      rr(ctx, x - 44, y - 52, 88, 60, 10, '#3a3648', 6); rr(ctx, x - 22, y - 62, 30, 14, 4, '#524d66', 5);
      ctx.beginPath(); ctx.arc(x, y - 22, 20, 0, Math.PI * 2); ctx.fillStyle = '#15121f'; ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); ctx.beginPath(); ctx.arc(x - 6, y - 28, 6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(160,200,255,0.8)'; ctx.fill();
      break; }
    case 'baguette': {
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.42);
      rr(ctx, -15, -170, 30, 190, 15, '#d9a24e', 7); ctx.strokeStyle = 'rgba(120,70,20,0.55)'; ctx.lineWidth = 4;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-8, -150 + i * 32); ctx.lineTo(8, -138 + i * 32); ctx.stroke(); }
      ctx.restore(); break; }
    case 'cane': {
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + 6, y + 220); ctx.stroke(); ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + 6, y + 220); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(x + 14, y - 4, 16, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x + 14, y - 4, 16, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      break; }
    case 'balloon': {
      const sw = Math.sin(frame * 0.05) * 8;
      ctx.strokeStyle = 'rgba(40,30,60,0.8)'; ctx.lineWidth = 3; const bx = Math.max(x + 96, 520); // v8 fix: the balloon floated BEHIND the head (props are drawn before the head) -> it floats beside it
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 30 + sw, y - 120, bx + sw * 1.5, y - 250); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx + sw * 1.5, y - 296, 40, 50, 0.1, 0, Math.PI * 2); ctx.fillStyle = '#e24a5a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(bx - 16 + sw * 1.5, y - 314, 9, 15, 0.5, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'newspaper': {
      ctx.save(); ctx.translate(x + 2, y - 30); ctx.rotate(0.12);
      rr(ctx, -42, -56, 84, 92, 3, '#e8e2d2', 6); ctx.fillStyle = 'rgba(40,30,50,0.65)'; ctx.fillRect(-32, -46, 64, 9);
      ctx.strokeStyle = 'rgba(40,30,50,0.45)'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-32, -26 + i * 11); ctx.lineTo(32, -26 + i * 11); ctx.stroke(); }
      ctx.restore(); break; }
    case 'wine': {
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 36); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 16, y + 4); ctx.lineTo(x + 16, y + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 24, y - 92); ctx.quadraticCurveTo(x - 26, y - 40, x, y - 36); ctx.quadraticCurveTo(x + 26, y - 40, x + 24, y - 92); ctx.closePath(); ctx.fillStyle = 'rgba(245,242,255,0.85)'; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 24, y - 66); ctx.quadraticCurveTo(x, y - 60, x + 24, y - 66); ctx.quadraticCurveTo(x + 24, y - 40, x, y - 37); ctx.quadraticCurveTo(x - 24, y - 40, x - 24, y - 66); ctx.fillStyle = '#8a1f3a'; ctx.fill();
      break; }
  }
  ctx.restore();
}
const LEFT_PROPS: Prop[] = ['valigia'];

/* ---------------- main ---------------- */
let rimCv: HTMLCanvasElement | null = null;

/**
 * v13 (animator audit M1): the OPEN talking mouth used to be one black 15 px oval for EVERY emotion — a smiling person speaking showed an "o",
 * an angry or sad one too, and wail/shout/grimace were overwritten while talking. Since most of a dialogue film is people talking, that single
 * oval was the cheapest-looking thing on screen. The open mouth now keeps the emotion's shape family, with teeth + tongue, scaled by the jaw envelope.
 */
/** v20 P1-5: real speech visemes. Four mouth shapes (wide e/a · round o/u · closed m/b · lower-lip f/v) cycle at syllable rate;
 *  the CYCLE ORDER is seeded per speaker, so two people talking never flap the same sequence (audit: "identical o mouths"). */
const VISEME_ORDER = [[0, 1, 2, 3], [1, 3, 0, 2], [2, 0, 3, 1], [3, 2, 1, 0], [0, 2, 1, 3], [1, 0, 3, 2]];
function talkMouth(ctx: CanvasRenderingContext2D, kind: string, o: number, my: number, frame: number, seed = 0, res = 1) {
  const DARK = '#2b1a26';
  // per-speaker viseme cycle: index changes roughly every 4-5 frames (syllable rate), jittered by the seed
  const perm = VISEME_ORDER[Math.abs(seed) % VISEME_ORDER.length];
  const vi = perm[Math.floor(frame * 0.24 + Math.abs(seed) * 1.7) % 4];
  const sh = (ly: number, ry: number, lx: number, rx: number, topMid: number, D: number) => {
    const cy = (ly + ry) / 2;
    ctx.beginPath(); ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo((lx + rx) / 2, 2 * topMid - cy, rx, ry);
    ctx.quadraticCurveTo((lx + rx) / 2, 2 * (topMid + D) - cy, lx, ly);
    ctx.closePath();
  };
  const finish = (teeth: number, tongueY: number, tongueW: number) => {
    ctx.fillStyle = DARK; ctx.fill();
    ctx.save(); ctx.clip();
    if (tongueW > 0) { ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, tongueY, tongueW, 9 + o * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
    // v20d: the old teeth block (40+ px tall) filled most small mouths WHITE — what was left was just the lip stroke around it,
    // reading as a "black ring / double lips". Teeth are now a thin strip at the TOP of the mouth only.
    // v23 D2: teeth fade toward grey at crowd res — at res < 0.6 the pure-white block read as a bright BOX on distant faces.
    // v24: teeth strip scaled to the mouth + skipped on small mouths — a 30 px strip on a 15 px "o" mouth filled the WHOLE mouth
    // white = the "white donut" around the tongue (user arrow). Only a real open mouth shows teeth.
    if (teeth > 0 && o > 9) { const tH = Math.min(30 + Math.min(12, o * 0.8), o * 0.55); ctx.fillStyle = `rgba(248,245,255,${(0.5 + 0.5 * Math.min(1, res * 1.5)).toFixed(2)})`; ctx.fillRect(-60, my - 40, 120, tH); }
    ctx.restore();
    ctx.strokeStyle = '#1a1030'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.stroke(); // v18: lip line 4 px (was the 7 px face-ink = a fat black ring round every open mouth)
  };
  const wob = Math.sin(frame * 0.7) * 1.2;
  // shared viseme drawer: 0 wide e/a · 1 round o/u · 2 closed m/b · 3 lower-lip f/v (m0 = mouth centre with the emotion's corner lift)
  const viseme = (vi2: number, m0: number, w0: number) => {
    if (vi2 === 2) {
      sh(m0, m0, -w0 * 0.8, w0 * 0.8, m0 - 1, 1.2 + o * 0.12);
      finish(0, 0, 0);
    } else if (vi2 === 3) {
      sh(m0 - 1, m0 + 1, -w0 * 0.7, w0 * 0.7, m0, 2.5 + o * 0.3);
      finish(6, m0 + 4 + o * 0.2, w0 * 0.3);
    } else if (vi2 === 1) {
      sh(m0, m0, -w0 * 0.42, w0 * 0.42, m0, 3.5 + o * 0.95);
      finish(o > 11 ? 3 : 0, m0 + 8 + o * 0.5, w0 * 0.34);
    } else {
      sh(m0, m0, -w0, w0, m0 + 1, 2.8 + o * 0.8);
      finish(o > 9 ? 4 : 0, m0 + 9 + o * 0.35, w0 * 0.5);
    }
  };
  if (kind === 'smile' || kind === 'grin' || kind === 'cat' || kind === 'tongue' || kind === 'kiss') {
    viseme(vi, my - 6, 22 + o * 0.4);
  } else if (kind === 'smirk' || kind === 'lopsided') {
    ctx.save(); ctx.translate(3, 0); viseme(vi, my - 2, 21 + o * 0.32); ctx.restore();
  } else if (kind === 'frown' || kind === 'wail' || kind === 'wavy') {
    viseme(vi, my + 9, 19 + o * 0.28);
  } else if (kind === 'grimace' || kind === 'clench') {
    // v21 A2: the hard-cornered trapezoid read as a BLACK SQUARE stuck on the face (f13020) — rounded corners like every other mouth.
    const w = 27 + o * 0.15, h = 6 + o * 1.0;
    ctx.beginPath(); ctx.roundRect(-w, my - 2, 2 * w, h, 6);
    finish(7, my + 8 + h * 0.5, 0);
    ctx.save(); ctx.strokeStyle = '#1a1030'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w + 6, my + 4 + h * 0.45); ctx.lineTo(w - 6, my + 4 + h * 0.45); ctx.stroke(); ctx.restore();
  } else if (kind === 'shout') {
    ctx.beginPath(); ctx.ellipse(0, my + 8, 30 + wob, 12 + o * 1.0, 0, 0, Math.PI * 2);
    finish(6, my + 14 + o * 0.7, 20);
  } else if (kind === 'pout') {
    ctx.beginPath(); ctx.ellipse(0, my + 2, 9, 3 + o * 0.65, 0, 0, Math.PI * 2);
    finish(0, my + 6, 0);
  } else if (kind === 'o' || kind === 'drool' || kind === 'yawn') {
    ctx.beginPath(); ctx.ellipse(0, my + 4, 12 + o * 0.12, 5 + o * 0.95, 0, 0, Math.PI * 2);
    finish(0, my + 10 + o * 0.7, 8);
  } else { // flat / neutral: the seeded 4-viseme speech cycle (v20 P1-5: no more one-shape talking)
    viseme(vi, my + 1, 16 + o * 0.35);
  }
}

export function drawCharacter(canvas: HTMLCanvasElement, look: Look, s: CharState, frame: number, fx: LightFx, res: number) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(res, 0, 0, res, 0, 0);

  s = {...s, seed: Math.abs(Math.round(s.seed)) % 100003};
  const bt = frame * 0.16 + s.seed * 13; // v18: continuous slow drift (was "on twos": 15 fps re-rolled noise = jitter)
  const sd = s.seed * 31;
  // v22 CRIT-P3: the old paper-white '#efeaf8' base turned into a LAVENDER CORPSE under every cool light. Warm skin ladder,
  // hash-derived per look so a crowd shows tonal variety; explicit `look.skin` still wins.
  const SKIN_LADDER = ['#f2dcc6', '#eac9ae', '#f6e4d2', '#dcb696', '#f0d4b8', '#e2c0a4'];
  const skin = look.skin ?? SKIN_LADDER[lookHash(look.hairColor + look.topColor) % SKIN_LADDER.length];
  const breath = Math.sin(frame * 0.075 + s.seed) * 0.016;
  // v23 B1: motion triples showed byte-identical poses 7-13 frames apart ("frozen puppets") — the idle channels were too slow/small
  // to read. Faster bob (0.045→0.075), stronger sway (0.025→0.05), and a talk-driven head nod at viseme rate so dialogue beats breathe.
  const bob = Math.sin(frame * 0.075 + s.seed * 2) * 5 + (s.talk ? Math.sin(frame * 0.38 + s.seed) * 3.4 : 0);
  const sway = n2('sw' + s.seed, frame * 0.022, 0) * 0.05 + s.tilt;

  /* legs */
  if (s.sit) {
    // v13 P1: SEATED. Front view: thighs are foreshortened (short capsule toward the lens), knees poke out, shins drop to the floor. The Actor drops the sprite
    // by SIT_DROP so the hips land on the seat; feet are drawn 64 px higher so the soles still touch the floor after the drop.
    [[272, -1], [368, 1]].forEach(([hx, sg], i) => {
      const kx = hx + sg * 16, ky = 726, fy = 820, fx0 = hx + sg * 12, dir = sg;
      limb(ctx, [[hx, 676], [kx, ky]], 46, look.pants, bt, sd + i * 3, false);
      limb(ctx, [[kx, ky], [fx0, fy]], 40, look.pants, bt, sd + 5 + i * 3, false);
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.ellipse(kx - sg * 6, ky - 4, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); // knee-cap light
      const sc = SHOES[lookHash(look.pants + look.topColor) % SHOES.length];
      shape(ctx, polyPts([[fx0 - 30 * dir, fy + 0], [fx0 + 14 * dir, fy + 0], [fx0 + 40 * dir, fy + 20], [fx0 + 46 * dir, fy + 34], [fx0 - 30 * dir, fy + 34]], 2), sc, sd + 9 + i, bt, 7, 1);
      shape(ctx, polyPts([[fx0 - 32 * dir, fy + 28], [fx0 + 47 * dir, fy + 28], [fx0 + 47 * dir, fy + 40], [fx0 - 32 * dir, fy + 40]], 2), '#f6f4ff', sd + 19 + i, bt, 6, 0.8);
    });
  } else if (s.legs) {
    const ph = s.walk ?? 0;
    const moving = s.walk !== null;
    // v13 W1: stride was +-34 px (7 cm) at a fixed 9 rad/s whatever the walking speed => feet skated. Amplitude is now 54 px and the phase
    // comes from DISTANCE travelled (Actor.actorPose), so the stance foot moves back at ~the body speed.
    // W2: the foot is airborne while it swings FORWARD (cos>0 here); v12 lifted it at the sine extreme (90 deg off) and ignored the walking
    // direction, so a character walking screen-left had its feet slide the wrong way (moonwalk).
    const sw = moving ? Math.sin(ph) * 54 * (s.walkDir ?? 1) : 0;
    const lift = (o: number) => (moving ? Math.max(0, Math.cos(ph + o)) * 30 : 0);
    const legs: Array<[number, number, number]> = [[272, sw, 0], [368, -sw, Math.PI]];
    legs.forEach(([hx, d, o], i) => {
      // v24: fy 884→918 — the soles now reach the sprite's ground line (old shoes stopped 36 px above = "everyone floats").
      // Slightly longer shins too: stubby legs made standing figures read as sitting on invisible stools ("vaschhe keno").
      const fy = 918 - lift(o);
      limb(ctx, [[hx, 680], [hx + d * 0.5, 795], [hx + d, fy]], 42, look.pants, bt, sd + i * 3, false);
      { // v11 sneaker: upper + toe cap + white sole + laces (v10 was a white ellipse blob = 'cheap' feet)
        const sc = SHOES[lookHash(look.pants + look.topColor) % SHOES.length], fx0 = hx + d, dir = i === 0 ? -1 : 1;
        shape(ctx, polyPts([[fx0 - 30 * dir, fy + 0], [fx0 + 14 * dir, fy + 0], [fx0 + 40 * dir, fy + 20], [fx0 + 46 * dir, fy + 34], [fx0 - 30 * dir, fy + 34]], 2), sc, sd + 9 + i, bt, 7, 1);
        shape(ctx, polyPts([[fx0 - 32 * dir, fy + 28], [fx0 + 47 * dir, fy + 28], [fx0 + 47 * dir, fy + 40], [fx0 - 32 * dir, fy + 40]], 2), '#f6f4ff', sd + 19 + i, bt, 6, 0.8);
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(fx0 + (6 + k * 11) * dir, fy + 6 + k * 5); ctx.lineTo(fx0 + (16 + k * 11) * dir, fy + 12 + k * 5); ctx.stroke(); }
        ctx.restore();
      }
    });
  }

  /* back hair */
  const backHair = () => {
    const hc = look.hairColor;
    if (look.hair === 'long') {
      shape(ctx, polyPts([[160, 220], [138, 420], [150, 610], [320, 600], [490, 610], [502, 420], [480, 220]], 3), hc, sd + 1, bt, 8, 2.2);
    } else if (look.hair === 'bob') {
      shape(ctx, polyPts([[160, 215], [150, 370], [196, 386], [320, 330], [444, 386], [490, 370], [480, 215]], 3), hc, sd + 1, bt, 8, 2);
    } else if (look.hair === 'bun') {
      shape(ctx, circlePts(405, 112, 40, 38, 18), hc, sd + 2, bt, 8, 1.4);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(388, 118); ctx.lineTo(452, 56); ctx.stroke();
      if (look.pencil) {
        ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(388, 118); ctx.lineTo(452, 56); ctx.stroke();
        ctx.strokeStyle = '#f08a8a'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(446, 62); ctx.lineTo(454, 54); ctx.stroke();
      }
      ctx.restore();
    } else if (look.hair === 'hijab') {
      shape(ctx, polyPts([[150, 200], [320, 70], [490, 200], [520, 420], [500, 600], [140, 600], [120, 420]], 3), hc, sd + 1, bt, 8, 2);
    }
  };

  /* body */
  const body = () => {
    const tc = look.topColor;
    ctx.save();
    // v6: body turns with the gaze (3/4 view): torso narrows and slides toward the look direction. The old rig turned only the
    // features, so two characters 'facing each other' still had square-on shoulders to the lens.
    const turn = clamp((s.facing ?? 0) + s.lookX * 0.5, -1, 1);
    ctx.translate(HX + turn * 30, 0);
    ctx.scale(1 - 0.3 * Math.abs(turn), 1);
    ctx.translate(-HX, 0);
    ctx.translate(HX, 690);
    ctx.scale(1, 1 + breath);
    ctx.translate(-HX, -690);
    // arms behind torso: left (viewer-left)
    const prop = s.prop ?? look.prop;
    const rightProp = !!prop && !LEFT_PROPS.includes(prop) && prop !== 'cane' && prop !== 'umbrella' && prop !== 'balloon';
    const holdPose = (a: Arms): Arms => (a === 'rest' && rightProp && s.walk === null ? 'propUp' : a);
    const pa = ARMS[holdPose(s.armsA)];
    const pb = ARMS[holdPose(s.armsB)];
    const t = clamp(s.armsT);
    const idle = Math.sin(frame * 0.05 + s.seed) * 4;
    const L = lerpPts(pa.l, pb.l, t).map(([x, y], i) => [x, y + (i > 0 ? idle : 0)] as P);
    const R = lerpPts(pa.r, pb.r, t).map(([x, y], i) => [x, y + (i > 0 ? -idle : 0)] as P);
    // v8 walking: opposite arm swing (v7 arms hung dead while the legs walked) + shoulders ride the footfalls
    if (s.walk !== null && s.armsB === 'rest' && s.armsA === 'rest') {
      const sw = Math.sin(s.walk) * 30;
      if (!LEFT_PROPS.includes(prop as Prop)) { L[1][0] += -sw * 0.5; L[2][0] += -sw; L[2][1] -= Math.abs(sw) * 0.18; }
      if (!rightProp) { R[1][0] += sw * 0.5; R[2][0] += sw; R[2][1] -= Math.abs(sw) * 0.18; }
    }
    // v8 shoulders breathe: the whole arm chain lifts a few px on the inhale (was: only the torso scaled)
    L[0][1] -= breath * 120; R[0][1] -= breath * 120;
    if (s.armsB === 'wave' && t > 0.5) R[2] = [R[2][0] + Math.sin(frame * 0.5) * 22, R[2][1]];
    if (s.armsB === 'clap' && t > 0.5) { const c = Math.abs(Math.sin(frame * 0.55)) * 34; L[2] = [L[2][0] - c, L[2][1]]; R[2] = [R[2][0] + c, R[2][1]]; }
    if (s.armsB === 'beckon' && t > 0.5) R[2] = [R[2][0] - Math.max(0, Math.sin(frame * 0.4)) * 30, R[2][1] + Math.sin(frame * 0.4) * 10];
    // v7 beat gestures: a held pose used to freeze like a statue; the hand now punches down on every stressed syllable
    if (s.stress && s.armsB !== 'rest') {
      const b = clamp(s.stress) * 16;
      L.forEach((pt, i) => { if (i > 0 && s.armsB !== 'think') pt[1] -= b * (i === 2 ? 0.6 : 0.3); });
      R.forEach((pt, i) => { if (i > 0) pt[1] -= b * (i === 2 ? 1 : 0.5); });
    }
    limb(ctx, L, 52, tc, bt, sd + 20);
    if (prop && LEFT_PROPS.includes(prop)) drawProp(ctx, prop, L[2][0], L[2][1], frame, look);
    const handPose = (a: Arms, hasProp: boolean): HandPose => (hasProp ? 'fist' : HAND_OF[a] ?? 'relaxed');
    const hpA = t > 0.5 ? s.armsB : s.armsA;
    drawHand(ctx, L[1], L[2], handPose((['up', 'shrug', 'clap', 'hold', 'cross'] as Arms[]).includes(hpA) ? hpA : 'rest', !!prop && LEFT_PROPS.includes(prop)), skin, false, frame, s.seed);

    // torso
    shape(ctx, polyPts([[222, 432], [418, 432], [436, 696], [204, 696]], 3), tc, sd + 30, bt, 9, 2);
    if (look.stripes) { // v8 breton stripes clipped to the torso
      ctx.save(); ctx.beginPath(); ctx.moveTo(224, 434); ctx.lineTo(416, 434); ctx.lineTo(434, 694); ctx.lineTo(206, 694); ctx.closePath(); ctx.clip();
      ctx.fillStyle = look.stripes; for (let yy = 452; yy < 700; yy += 44) ctx.fillRect(190, yy, 260, 20);
      ctx.restore();
    }
    const dark = shadeCol(tc.startsWith('#') ? tc : '#888888', 0.78);
    if (look.top === 'hoodie') {
      shape(ctx, polyPts([[246, 590], [394, 590], [410, 672], [230, 672]], 3), dark, sd + 31, bt, 7, 1.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(300, 440); ctx.lineTo(296, 520); ctx.moveTo(342, 440); ctx.lineTo(346, 520); ctx.stroke();
      shape(ctx, circlePts(HX, 428, 82, 30, 22), dark, sd + 32, bt, 8, 1.2);
    } else if (look.top === 'jacket' || look.top === 'cardigan' || look.top === 'vest') {
      const inner = look.inner ?? '#e8e0d8';
      shape(ctx, polyPts([[282, 432], [358, 432], [320, 580]], 3), inner, sd + 33, bt, 6, 1);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(282, 432); ctx.lineTo(318, 584); ctx.moveTo(358, 432); ctx.lineTo(322, 584); ctx.stroke();
      if (look.top === 'cardigan') {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(302 + i * 3, 450 + i * 22); ctx.lineTo(338 - i * 3, 450 + i * 22); ctx.stroke(); }
      }
    } else if (look.top === 'shirt') {
      shape(ctx, polyPts([[284, 430], [356, 430], [320, 480]], 3), '#f2f0fa', sd + 34, bt, 6, 1);
    } else {
      shape(ctx, circlePts(HX, 430, 60, 22, 18), dark, sd + 35, bt, 7, 1);
    }
    if (look.top === 'cassock') {
      if (s.legs) shape(ctx, polyPts([[204, 680], [436, 680], [474, 884], [166, 884]], 3), tc, sd + 39, bt, 8, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(HX, 480 + i * 30, 5, 0, Math.PI * 2); ctx.fill(); }
      shape(ctx, polyPts([[298, 424], [342, 424], [338, 470], [302, 470]], 2), '#f6f3fc', sd + 43, bt, 6, 0.8); // white collar tab
    }
    if (look.apron) {
      shape(ctx, polyPts([[246, 548], [394, 548], [420, 694], [220, 694]], 3), look.apron, sd + 36, bt, 7, 1.4);
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(262, 548); ctx.lineTo(284, 440); ctx.moveTo(378, 548); ctx.lineTo(356, 440); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(290, 640); ctx.lineTo(350, 640); ctx.stroke();
    }
    if (look.scarf) {
      shape(ctx, circlePts(HX, 440, 74, 26, 18), look.scarf, sd + 37, bt, 8, 1.2);
      shape(ctx, polyPts([[336, 450], [372, 450], [378, 560], [346, 568]], 3), look.scarf, sd + 38, bt, 7, 1.2);
    }
    if (look.backpack) {
      ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(250, 436); ctx.lineTo(398, 680); ctx.stroke();
      ctx.strokeStyle = '#3a3550'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(250, 436); ctx.lineTo(398, 680); ctx.stroke();
    }
    // right arm in front of torso
    limb(ctx, R, 52, tc, bt, sd + 40);
    if (prop && !LEFT_PROPS.includes(prop)) drawProp(ctx, prop, R[2][0], R[2][1], frame, look);
    if (look.bowtie) { // drawn here so it sits on the collar in front of the torso
      ctx.save(); ctx.fillStyle = look.bowtie; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(HX, 452); ctx.lineTo(HX - 34, 436); ctx.lineTo(HX - 34, 468); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(HX, 452); ctx.lineTo(HX + 34, 436); ctx.lineTo(HX + 34, 468); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(HX, 452, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    drawHand(ctx, R[1], R[2], handPose(holdPose(hpA), !!prop && !LEFT_PROPS.includes(prop)), skin, true, frame, s.seed + 3);
    ctx.restore();
  };

  /* head */
  const head = () => {
    ctx.save();
    // v6 overlapping action: head squashes on an expression change (pop), drags opposite to an arm swing, nods on speech stress
    const pop = s.pop ?? 0;
    const armMove = s.armsA !== s.armsB ? Math.sin(clamp(s.armsT) * Math.PI) : 0;
    const nod = (s.mouth ?? 0) * 4;
    ctx.translate(HX, 410);
    ctx.scale(1 + pop * 0.03, 1 - pop * 0.045);
    const speakSway = s.talk ? Math.sin(frame * 0.085 + s.seed) * 0.014 + Math.sin(frame * 0.23 + s.seed * 3) * 0.006 : 0; // v18: talking heads move (was a frozen skull with a flapping mouth)
    ctx.rotate(sway - armMove * 0.03 + speakSway + (s.headLag ?? 0)); // v20 P1-7: the head LAGS the body sway (overlap), it is not welded to it
    ctx.translate(-HX + (s.talk ? Math.sin(frame * 0.06 + s.seed) * 3 : 0), -410 + bob + nod);
    // neck
    { // v11 neck: tapered column that flares into the trapezius, chin cast shadow, collar ring (v10 = flat rectangle box on top of the collar)
      const caps = look.top === 'jacket' || look.top === 'cardigan' || look.top === 'vest' || look.top === 'cassock';
      const nb = caps ? 440 : 452;
      const ng = ctx.createLinearGradient(0, 380, 0, nb); ng.addColorStop(0, shadeCol('#bdb6dc', 1)); ng.addColorStop(0.5, '#d6d0ea'); ng.addColorStop(1, '#cfc8e6');
      if (!caps) { // back of the collar (half ellipse behind the neck)
        const tcb = look.topColor.startsWith('#') ? look.topColor : '#888888';
        ctx.save(); ctx.fillStyle = shadeCol(tcb, 0.7); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(HX, nb - 8, 58, 26, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      shape(ctx, polyPts([[301, 380], [339, 380], [350, nb - 6], [352, nb], [288, nb], [290, nb - 6]], 2), ng, sd + 50, bt, 7, 1);
      ctx.save(); ctx.fillStyle = 'rgba(70,50,130,0.30)'; ctx.beginPath(); ctx.ellipse(HX, 418, 24, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (!caps) {
        const tc2 = look.topColor.startsWith('#') ? look.topColor : '#888888';
        // v19 P1-6: no closed outlined ring under the chin. Collar = front V (the neck shows through the V) + the back of the collar peeking over the shoulders
        const cc = shadeCol(tc2, look.top === 'shirt' ? 1.05 : 0.8);
        shape(ctx, polyPts([[HX - 70, nb - 2], [HX - 44, nb - 14], [HX - 16, nb - 12], [HX, nb + 14], [HX + 16, nb - 12], [HX + 44, nb - 14], [HX + 70, nb - 2], [HX + 66, nb + 20], [HX, nb + 26], [HX - 66, nb + 20]], 3), cc, sd + 54, bt, 7, 1);
        if (look.top === 'sweater') { ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 3; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(HX + k * 24, nb - 22); ctx.lineTo(HX + k * 26, nb + 8); ctx.stroke(); } ctx.restore(); }
      }
    }
    // ears
    shape(ctx, circlePts(HX - HR + 4, HY + 26, 24, 28, 14), skin, sd + 51, bt, 7, 1);
    shape(ctx, circlePts(HX + HR - 4, HY + 26, 24, 28, 14), skin, sd + 52, bt, 7, 1);
    // skull
    const g = ctx.createRadialGradient(HX - 50, HY - 60, 20, HX, HY, HR + 10);
    g.addColorStop(0, '#fbf9ff');
    g.addColorStop(0.55, skin);
    g.addColorStop(1, shadeCol(skin, 0.82)); // v22 CRIT-P3: edge stop was hardcoded lavender '#c9c3e2' — it poisoned every warm skin at the silhouette
    shape(ctx, eggPts(HX, HY, HR * (look.headW ?? 1), 48, look.jaw ?? 0), g, sd + 53, bt, 10, 2.4);
    if ((look.jaw ?? 0) > 0.4 && !s.back && STYLE.mode !== 'minimal') { // v18 cheekbone + jawline contour (soft violet, inside the ink line): the structure of a model's face
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(88,64,150,0.32)'; ctx.lineWidth = 15;
      [-1, 1].forEach((sg) => { ctx.beginPath(); ctx.moveTo(HX + sg * (HR - 30), HY + 18); ctx.quadraticCurveTo(HX + sg * (HR - 46), HY + 96, HX + sg * 44, HY + HR + 8); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 11; // cheekbone highlight
      [-1, 1].forEach((sg) => { ctx.beginPath(); ctx.moveTo(HX + sg * 100, HY + 6); ctx.quadraticCurveTo(HX + sg * 78, HY + 20, HX + sg * 64, HY + 22); ctx.stroke(); });
      ctx.restore();
    }
    if (look.puffy && !s.back && STYLE.mode !== 'minimal') { // v18 'average' read: soft under-eye bags
      ctx.save(); ctx.strokeStyle = 'rgba(110,84,150,0.26)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      [-1, 1].forEach((sg) => { ctx.beginPath(); ctx.moveTo(HX + sg * 30, HY + 34); ctx.quadraticCurveTo(HX + sg * 54, HY + 46, HX + sg * 80, HY + 34); ctx.stroke(); });
      ctx.restore();
    }

    if (s.back) drawBackOfHead(); else drawHairFront();
    if (look.beard && !s.back) {
      // v11 fuller beard: sideburn-to-chin mass following the new jaw, open mouth window (v10 = thin strap that read as a face mask)
      {
        const bn = look.beard.startsWith('#') ? parseInt(look.beard.slice(1), 16) : 0x444444;
        const lum = (((bn >> 16) & 255) * 0.3 + ((bn >> 8) & 255) * 0.59 + (bn & 255) * 0.11) / 255;
        // light (grey/white) beards wrap the mouth fully like a real beard; dark stubble keeps a mouth window so the ink mouth stays readable
        // v14 (B1): the light-beard branch ([312,306,...]) put the beard's top edge THROUGH the mouth -> the ink mouth floated on a grey face-mask. Both now keep the mouth window; light beards only start a hair higher.
        const ty = lum > 0.55 ? [330, 342, 346, 342, 330] : [338, 350, 344, 350, 338];
        shape(ctx, polyPts([[198, 296], [212, 366], [256, 406], [320, 424], [384, 406], [428, 366], [442, 296], [424, ty[0]], [376, ty[1]], [320, ty[2]], [264, ty[3]], [216, ty[4]]], 3), look.beard, sd + 60, bt, 7, 1.2);
      }
    }
    if (!s.back) drawFace();
    drawHat();
    ctx.restore();
  };

  /* v7 hats (head space: centre HX,HY radius HR, crown at y = 100) */
  const drawHat = () => {
    const h = look.hat; if (!h) return;
    const hc = look.hatColor ?? '#d9d2c0';
    const dk = shadeCol(hc.startsWith('#') ? hc : '#888888', 0.72);
    const stroke = () => { ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); };
    const fillPath = (c: string) => { ctx.fillStyle = c; ctx.fill(); stroke(); };
    ctx.save();
    // v8 secondary motion: the hat lags the head (spring), lifts on an expression pop and bounces on speech stress
    const lag = Math.sin(frame * 0.09 + s.seed) * 0.012 - (s.pop ?? 0) * 0.07 - (s.stress ?? 0) * 0.02;
    ctx.translate(HX, HY - 40); ctx.rotate(lag); ctx.translate(-HX, -(HY - 40) - (s.pop ?? 0) * 10 - (s.stress ?? 0) * 3);
    if (h === 'chef') {
      [[246, 82, 46], [320, 56, 54], [394, 82, 46]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillPath(hc); });
      ctx.beginPath(); ctx.roundRect(226, 96, 188, 52, 10); fillPath(hc);
      ctx.strokeStyle = 'rgba(40,30,70,0.16)'; ctx.lineWidth = 4;
      [270, 320, 370].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 106); ctx.lineTo(x, 140); ctx.stroke(); });
    } else if (h === 'cop') {
      ctx.beginPath(); ctx.moveTo(178, 156); ctx.quadraticCurveTo(176, 56, 320, 56); ctx.quadraticCurveTo(464, 56, 462, 156); ctx.closePath(); fillPath(hc);
      ctx.beginPath(); ctx.ellipse(320, 160, 168, 24, 0, 0, Math.PI * 2); fillPath(dk);
      ctx.beginPath(); ctx.arc(320, 112, 15, 0, Math.PI * 2); ctx.fillStyle = '#e8c25a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (h === 'sun') {
      ctx.beginPath(); ctx.moveTo(214, 134); ctx.quadraticCurveTo(220, 40, 320, 40); ctx.quadraticCurveTo(420, 40, 426, 134); ctx.closePath(); fillPath(hc);
      ctx.beginPath(); ctx.ellipse(320, 138, 206, 30, 0, 0, Math.PI * 2); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(218, 104, 204, 26, 6); fillPath(look.topColor);
    } else if (h === 'beret') {
      ctx.save(); ctx.translate(312, 112); ctx.rotate(-0.12);
      ctx.beginPath(); ctx.ellipse(0, 0, 158, 54, 0, 0, Math.PI * 2); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(-8, -78, 20, 30, 6); fillPath(dk);
      ctx.restore();
    } else if (h === 'helmet') {
      ctx.beginPath(); ctx.moveTo(160, 214); ctx.quadraticCurveTo(150, 40, 320, 40); ctx.quadraticCurveTo(490, 40, 480, 214); ctx.lineTo(160, 214); ctx.closePath(); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(172, 150, 296, 56, 18); ctx.fillStyle = '#1d1a28'; ctx.fill(); stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.roundRect(196, 160, 120, 10, 5); ctx.fill();
      ctx.fillStyle = '#f1eef8'; ctx.beginPath(); ctx.roundRect(300, 52, 40, 92, 8); ctx.fill();
    } else if (h === 'gondolier') {
      ctx.beginPath(); ctx.ellipse(320, 138, 206, 30, 0, 0, Math.PI * 2); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(236, 62, 168, 82, 12); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(236, 104, 168, 26, 4); ctx.fillStyle = '#c4443f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,90,30,0.4)'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(250 + i * 28, 70); ctx.lineTo(250 + i * 28, 100); ctx.stroke(); }
    } else if (h === 'carabiniere') {
      ctx.beginPath(); ctx.moveTo(178, 156); ctx.quadraticCurveTo(176, 56, 320, 56); ctx.quadraticCurveTo(464, 56, 462, 156); ctx.closePath(); fillPath('#1c2236');
      ctx.beginPath(); ctx.roundRect(180, 116, 280, 20, 4); ctx.fillStyle = '#c4443f'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(320, 160, 170, 24, 0, 0, Math.PI * 2); fillPath('#11141f');
      ctx.beginPath(); ctx.arc(320, 96, 16, 0, Math.PI * 2); ctx.fillStyle = '#d9d6e4'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (h === 'tophat') {
      ctx.beginPath(); ctx.ellipse(320, 128, 190, 28, 0, 0, Math.PI * 2); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(232, -44, 176, 180, 12); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(232, 86, 176, 28, 4); ctx.fillStyle = '#c4443f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    } else if (h === 'beanie') {
      ctx.beginPath(); ctx.moveTo(172, 176); ctx.quadraticCurveTo(168, 46, 320, 46); ctx.quadraticCurveTo(472, 46, 468, 176); ctx.closePath(); fillPath(hc);
      ctx.beginPath(); ctx.roundRect(166, 148, 308, 46, 20); fillPath(dk);
      ctx.beginPath(); ctx.arc(320, 36, 26, 0, Math.PI * 2); fillPath('#ffffff');
    }
    ctx.restore();
  };

  /** v15: the back of a head. A full hair cap (egg-shaped, a touch larger than the skull), a parting swirl + strands that radiate from a crown point,
   *  a soft shine and a nape shadow. Bald looks get a skin-toned scalp with a few stubble flecks. */
  const drawBackOfHead = () => {
    const bald = look.hair === 'none';
    const base = bald ? (skin.startsWith('#') ? skin : '#d8d2ea') : look.hairColor;
    const hc = base.startsWith('#') ? base : '#4a3a35';
    const g2 = ctx.createRadialGradient(HX - 46, HY - 70, 10, HX, HY + 10, HR + 20);
    g2.addColorStop(0, shadeCol(hc, bald ? 1.06 : 1.45)); g2.addColorStop(0.55, hc); g2.addColorStop(1, shadeCol(hc, 0.66));
    shape(ctx, eggPts(HX, HY + 4, HR + 5, 48), g2, sd + 70, bt, 10, 2.2);
    // v22 CRIT-P4: the OTS back-head was a featureless BLACK BALL in blur. Ears break the circle + a cool rim light separates it from the set.
    // v23 R3: ears 15×23 → 12×19 (big-Mickey read on tight close-ups)
    if (!bald) {
      [-1, 1].forEach((sg) => {
        ctx.fillStyle = shadeCol(hc, 0.78);
        // v24: ears 12×19 → 10×15, tucked closer — at XCU the round discs at the head sides read as big-Mickey ears (user frames)
        ctx.beginPath(); ctx.ellipse(HX + sg * (HR - 3), HY + 30, 10, 15, sg * 0.3, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.strokeStyle = 'rgba(186,202,255,0.55)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(HX, HY + 4, HR + 2, Math.PI * 1.02, Math.PI * 1.52); ctx.stroke();
    ctx.save();
    ctx.lineCap = 'round';
    // strands radiating from the crown whorl
    const cx = HX + 18, cy = HY - 70;
    ctx.strokeStyle = bald ? 'rgba(60,45,90,0.10)' : 'rgba(10,5,25,0.30)'; ctx.lineWidth = 5;
    for (let k = 0; k < 9; k++) {
      const a0 = (k / 9) * Math.PI * 2 + 0.3;
      const r1 = 30 + (k % 3) * 8, r2 = 118 + (k % 4) * 10;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1 * 0.8);
      ctx.quadraticCurveTo(cx + Math.cos(a0 + 0.5) * (r1 + r2) * 0.5, cy + Math.sin(a0 + 0.5) * (r1 + r2) * 0.45, HX + Math.cos(a0) * r2 * 1.05, HY + 10 + Math.sin(a0) * r2 * 0.9);
      ctx.stroke();
    }
    // whorl (the film's hero has a signature curl: it reads from behind too)
    ctx.strokeStyle = 'rgba(10,5,25,0.55)'; ctx.lineWidth = 6;
    ctx.beginPath();
    for (let a = 0; a < 9.5; a += 0.3) { const rr = 3 + a * 3.2; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.85; if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    // shine arc
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(HX - 10, HY - 8, HR - 38, Math.PI * 1.12, Math.PI * 1.42); ctx.stroke();
    // nape shadow
    const ng2 = ctx.createLinearGradient(0, HY + HR - 70, 0, HY + HR + 8);
    ng2.addColorStop(0, 'rgba(0,0,0,0)'); ng2.addColorStop(1, 'rgba(20,10,40,0.38)');
    ctx.fillStyle = ng2; ctx.beginPath(); ctx.ellipse(HX, HY + HR - 30, HR - 22, 52, 0, 0, Math.PI); ctx.fill();
    ctx.restore();
  };

  const drawHairFront = () => {
    const hc = look.hairColor;
    const arcTop = (extra: number) => {
      ctx.beginPath();
      ctx.arc(HX, HY, HR + extra, Math.PI + 0.1, Math.PI * 2 - 0.1);
    };
    /** v11: hair is no longer one flat cap — strands that follow the skull + an anime shine band, clipped to the hair silhouette (the reference has bang lines and a hair highlight) */
    const hairDetail = (strands = true) => {
      ctx.save(); ctx.clip();
      // v20 P1-5: the strand ticks used to read as purple scratches across the forehead (the audit's f249); minimal mode keeps none,
      // full mode keeps them SHORT so they can never reach the fringe edge / skin.
      if (strands && STYLE.mode !== 'minimal') {
        ctx.strokeStyle = 'rgba(18,8,36,0.34)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        for (let i = -4; i <= 4; i++) {
          ctx.beginPath(); ctx.moveTo(HX + i * 9, HY - HR - 4);
          ctx.quadraticCurveTo(HX + i * 26, HY - HR + 20, HX + i * 38, HY - 118 + Math.abs(i) * 5); ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 15; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(HX, HY + 6, HR - 28, Math.PI + 0.42, Math.PI + 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(HX, HY + 6, HR - 44, Math.PI + 0.5, Math.PI + 0.95); ctx.stroke();
      ctx.restore();
    };
    const finishHair = (fringe: () => void, strands = true) => {
      arcTop(2);
      fringe();
      ctx.closePath();
      ctx.fillStyle = hc; ctx.fill();
      ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      hairDetail(strands);
    };
    const sx = HX + (HR + 2) * Math.cos(Math.PI * 2 - 0.1);
    const sy = HY + (HR + 2) * Math.sin(Math.PI * 2 - 0.1);
    const ex = HX + (HR + 2) * Math.cos(Math.PI + 0.1);
    const ey = HY + (HR + 2) * Math.sin(Math.PI + 0.1);
    switch (look.hair) {
      case 'curl':
        // v20 FIX: this style drew ONLY the curl wire -> every 'curl' character (curlKid, itNerd, itBimbo …) was a BALD head with a
        // floating antenna. Now a real mop of hair (fringe + sides) with the signature ahoge ATTACHED at the crown, thick and looped.
        // v24 (user: "ekta curl thakbenah — shobchul curly, Timothée Chalamet moto"): a FULL curly mop — dense scalloped curls
        // across the crown, curl volume over the temples/ears, inner C-curl texture. The single antenna ahoge is GONE.
        finishHair(() => { const N = 11; for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N; const x0 = sx + (ex - sx) * t0, x1 = sx + (ex - sx) * t1; const y0 = sy - 96 * Math.sin(Math.PI * t0) - 10, y1 = sy - 96 * Math.sin(Math.PI * t1) - 10; ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 26 + ((k * 7) % 3) * 6, x1, y1); } }, false);
        ctx.save();
        ctx.fillStyle = hc; ctx.strokeStyle = INK; ctx.lineWidth = 8 * INK_K; ctx.lineJoin = 'round';
        [[-1, HX - 96], [1, HX + 96]].forEach(([sg, cx]) => {
          ctx.beginPath();
          for (let k = 0; k < 5; k++) { const a = Math.PI * (0.62 + k * 0.19), r = 40 + (k % 2) * 8; ctx.arc(cx + Math.cos(a) * 26 * (sg as number), sy - 6 + Math.sin(a) * 30, r, 0, Math.PI * 2); }
          ctx.fill(); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) { const cx = HX - 78 + k * 31, cy = sy - 74 - (k % 2) * 14; ctx.beginPath(); ctx.arc(cx, cy, 13, Math.PI * 0.15, Math.PI * 1.25); ctx.stroke(); }
        ctx.restore();
        break;
      case 'bun':
        finishHair(() => { ctx.quadraticCurveTo(HX + 90, HY - 66, HX + 10, HY - 92); ctx.quadraticCurveTo(HX - 90, HY - 70, ex, ey + 8); });
        break;
      case 'long':
        finishHair(() => { ctx.quadraticCurveTo(HX + 110, HY - 60, HX, HY - 86); ctx.quadraticCurveTo(HX - 110, HY - 60, ex, ey + 18); }, false);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(HX + i * 34, HY - HR + 14); ctx.lineTo(HX + i * 42, HY - 92 + Math.abs(i) * 6); ctx.stroke(); }
        break;
      case 'bob':
        finishHair(() => { ctx.lineTo(HX + HR - 6, HY + 40); ctx.quadraticCurveTo(HX + 50, HY - 80, HX - 50, HY - 74); ctx.quadraticCurveTo(HX - 130, HY - 60, HX - HR + 6, HY + 40); });
        break;
      case 'shaggy': // v18 'average' Nico: a big, heavy mop — covers the ears, hangs over the forehead in uneven tufts (lots of hair = unstyled)
        arcTop(20);
        ctx.lineTo(HX + HR + 20, HY + 86); ctx.lineTo(HX + HR - 14, HY + 46);
        for (let k = 0; k <= 8; k++) { const fx = HX + HR - 24 - k * ((2 * HR - 48) / 8); ctx.lineTo(fx, HY - 58 + (k % 2 ? 22 : -4) + Math.sin(k * 1.7) * 9); }
        ctx.lineTo(HX - HR + 14, HY + 46); ctx.lineTo(HX - HR - 20, HY + 86);
        ctx.closePath(); ctx.fillStyle = hc; ctx.fill();
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
        hairDetail(true);
        break;
      case 'crop': // v18 'attractive' Nico: short tapered sides, clean high hairline, textured quiff — far LESS hair than before
        arcTop(1);
        ctx.lineTo(sx - 8, sy + 38);
        ctx.quadraticCurveTo(HX + 118, HY - 84, HX + 48, HY - 96);
        ctx.quadraticCurveTo(HX - 20, HY - 126, HX - 70, HY - 104);
        ctx.quadraticCurveTo(HX - 118, HY - 74, ex + 8, ey + 38);
        ctx.closePath(); ctx.fillStyle = hc; ctx.fill();
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.arc(HX, HY, HR + 1, Math.PI + 0.1, Math.PI * 2 - 0.1); ctx.lineTo(sx - 8, sy + 38); ctx.quadraticCurveTo(HX + 118, HY - 84, HX + 48, HY - 96); ctx.quadraticCurveTo(HX - 20, HY - 126, HX - 70, HY - 104); ctx.quadraticCurveTo(HX - 118, HY - 74, ex + 8, ey + 38); ctx.closePath();
        ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(HX + k * 20, HY - HR + 6); ctx.quadraticCurveTo(HX + k * 26 + 14, HY - HR + 40, HX + k * 34 + 30, HY - 98); ctx.stroke(); }
        ctx.restore();
        hairDetail(false);
        break;
      case 'swoop':
        finishHair(() => { ctx.quadraticCurveTo(HX + 100, HY - 40, HX - 20, HY - 70); ctx.quadraticCurveTo(HX - 100, HY - 60, ex, ey + 10); });
        break;
      case 'spiky': {
        ctx.beginPath();
        // v22 CRIT-P5: HR+62 spikes on 9 points read as a PAPER CROWN. More, shorter, curved spikes now.
        const n = 13;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI + 0.12 + (i / n) * (Math.PI - 0.24);
          const r = i % 2 === 0 ? HR + 4 : HR + 26 + (i % 4) * 5;
          const x = HX + Math.cos(a) * r, y = HY + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(HX + HR - 20, HY - 50); ctx.quadraticCurveTo(HX, HY - 100, HX - HR + 20, HY - 50);
        ctx.closePath(); ctx.fillStyle = hc; ctx.fill();
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
        hairDetail(false);
        break;
      }
      case 'hijab':
        ctx.beginPath();
        ctx.ellipse(HX, HY + 4, HR + 24, HR + 28, 0, 0, Math.PI * 2);
        ctx.ellipse(HX, HY + 20, HR - 34, HR - 40, 0, 0, Math.PI * 2, true);
        ctx.fillStyle = hc; ctx.fill('evenodd');
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.stroke();
        break;
      default: break;
    }
    if (look.cap) {
      // coppola: flat wide cap with a short brim, sits on the upper skull
      ctx.beginPath();
      ctx.moveTo(HX - HR - 4, HY - 40);
      ctx.quadraticCurveTo(HX - HR + 6, HY - 128, HX - 20, HY - 138);
      ctx.quadraticCurveTo(HX + 90, HY - 142, HX + HR + 16, HY - 78);
      ctx.quadraticCurveTo(HX + HR + 40, HY - 52, HX + HR - 6, HY - 40);
      ctx.quadraticCurveTo(HX, HY - 62, HX - HR - 4, HY - 40);
      ctx.closePath();
      ctx.fillStyle = look.cap; ctx.fill();
      ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(HX - 40, HY - 132); ctx.quadraticCurveTo(HX + 20, HY - 100, HX + 100, HY - 100); ctx.stroke();
    }
  };

  const drawFace = () => {
    const exA = FACES[s.face];
    const exB = FACES[s.faceB ?? s.face];
    const ft = clamp(s.faceT ?? 0);
    const pick = ft < 0.5 ? exA : exB;
    const ex: Ex = ft <= 0 ? exA : {
      lid: lerp(exA.lid, exB.lid, ft), browY: lerp(exA.browY, exB.browY, ft), tilt: lerp(exA.tilt, exB.tilt, ft),
      browR: lerp(exA.browR ?? 0, exB.browR ?? 0, ft), mouth: pick.mouth, closed: pick.closed,
      wink: pick.wink, sparkle: pick.sparkle, tears: pick.tears, sweat: pick.sweat, vein: pick.vein, streams: pick.streams, eyes: pick.eyes, fx: pick.fx,
      flush: lerp(exA.flush ?? 0, exB.flush ?? 0, ft),
    };
    // v7: head yaw = gaze + body facing; features may travel further (3/4 -> near profile) and the face narrows more
    // v8 micro-saccades: the eyes of a living person never rest on one pixel; tiny jumps every ~0.6-1.3 s
    const micro = n2('ms' + s.seed, Math.floor(frame / 31), 0) * 0.07;
    const lk = clamp(s.lookX + (s.facing ?? 0) + micro, -1.5, 1.5);
    const ox = lk * 46;
    const oy = s.lookY * 20 + 8;
    ctx.save();
    ctx.translate(HX + ox, HY + oy);
    ctx.scale(1 - Math.min(Math.abs(lk), 1.5) * 0.2, 1);
    // blink — v23 B2: lid floor 0.42 — worried/tired faces used to render the eyes as CLOSED ARCS on pivotal beats (decision,
    // countdown, reject): the bead now stays ≥ 40% visible outside the actual 5-frame blink dip, and the emotion lives in brow/mouth.
    const bp = pmod(frame + s.seed * 47, 118);
    const blink = s.blink !== undefined ? clamp(s.blink) : bp < 5 ? Math.abs(bp - 2.5) / 2.5 : 1;
    // v24: explicitly-closed faces (sleep/laugh/proud/…) keep a CLEAN closed arc — the v23 0.42 floor used to force them into a
    // flat half-bead with sparkle debris under the lid ("shobar chokh shada"). The floor only guards PARTIALLY-open faces.
    const lid = ex.lid <= 0.02 ? 0 : (blink < 0.6 ? ex.lid : Math.max(ex.lid, 0.42)) * blink;
    const flush = ex.flush ?? 0;
    // v22 CRIT-P1/P2: per-look eye variety + the hero's always-on 'attractive' sparkle (hash-derived = one stable face per look)
    const hf = lookHash(look.hairColor + look.topColor + 'eyes');
    let eyeW = look.eyeW ?? [1, 1.18, 0.86, 1.06][hf % 4];
    let eyeH = look.eyeH ?? [1, 0.82, 1.16, 0.94][(hf >> 2) % 4];
    { const p = eyeW * eyeH; if (p < 0.88) { const k = Math.sqrt(0.88 / p); eyeW *= k; eyeH *= k; } } // v23 R2: never tiny-wide AND tiny-tall together ("frog eyes")
    const spark = ex.sparkle || !!look.sparkle;
    if (STYLE.mode === 'minimal' ? flush > 0.5 : (look.blush || flush > 0.02)) {
      ctx.fillStyle = `rgba(255,110,145,${STYLE.mode === 'minimal' ? 0.16 + flush * 0.16 : (look.blush ? 0.42 : 0.12) + flush * 0.34})`;
      [[-92, 44], [92, 44]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x, y, 24 + flush * 6, 14 + flush * 3, 0, 0, Math.PI * 2); ctx.fill(); });
      if (flush > 0.5 && STYLE.mode !== 'minimal') { // comic hatch lines on the cheeks (v20: out in minimal — they read as scratches)
        ctx.strokeStyle = 'rgba(214,60,100,0.55)'; ctx.lineWidth = 4;
        [-92, 92].forEach((x) => { for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 12 - 5, 52); ctx.lineTo(x + k * 12 + 5, 34); ctx.stroke(); } });
      }
    }
    if (look.freckles) {
      ctx.fillStyle = 'rgba(150,100,110,0.55)';
      [[-84, 36], [-70, 46], [-98, 48], [84, 36], [98, 48], [70, 46], [-60, 40], [60, 40]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); });
    }
    // v22 CRIT-P2: a whisper of a nose (bridge shadow + nostril hint) — "no nose at all" was half of the same-face read
    if (STYLE.mode !== 'minimal') {
      ctx.strokeStyle = 'rgba(120,88,140,0.26)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lk * 3 - 3, 16); ctx.quadraticCurveTo(lk * 3 - 8, 30, lk * 3 + 7, 33); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // eyes
    [-1, 1].forEach((side) => {
      const x = side * 54;
      const y = 0;
      const winkShut = ex.wink === side;
      if (lid < 0.16 || winkShut) {
        ctx.lineWidth = 8;
        ctx.beginPath();
        if (ex.closed === 'up' || winkShut) { ctx.moveTo(x - 24, y + 6); ctx.quadraticCurveTo(x, y - 20, x + 24, y + 6); }
        else { ctx.moveTo(x - 24, y - 4); ctx.quadraticCurveTo(x, y + 18, x + 24, y - 4); }
        ctx.stroke();
      } else if (ex.eyes) {
        const cy = y + 6;
        const ex0 = x + lk * 3;
        if (ex.eyes === 'heart') { const k = 1 + Math.sin(frame * 0.35) * 0.1; heartPath(ctx, ex0, cy, 24 * k); ctx.fillStyle = '#ff3f6f'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ex0 - 9, cy - 8, 4, 0, Math.PI * 2); ctx.fill(); }
        else if (ex.eyes === 'spiral') { ctx.lineWidth = 5; ctx.beginPath(); const rot = frame * 0.45 * side; for (let i = 0; i <= 44; i++) { const a = i * 0.46 + rot, r = i * 0.64; const px = ex0 + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
        else if (ex.eyes === 'tiny') { const jx = Math.sin(frame * 1.7 + side) * 1.5; ctx.fillStyle = '#fbfaff'; ctx.beginPath(); ctx.ellipse(ex0, cy, 23, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex0 + jx, cy, 8.5, 0, Math.PI * 2); ctx.fill(); } // v24: pupil 4.8→8.5 — the pinprick pupil on a big white eye read as "shada chokh"
        else if (ex.eyes === 'dot') { ctx.beginPath(); ctx.arc(ex0, cy + 2, 5.6, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 24, cy - 10); ctx.lineTo(x + 24, cy - 10); ctx.stroke(); }
        else if (ex.eyes === 'star') { ctx.fillStyle = INK; // v12 FIX: v11 left fillStyle='#fff' from the left eye's star, so the RIGHT eye's bead was filled WHITE (hungry/excited/dreamy)
          // v12: bigger bead + violet iris ring + crisp sparkle (v11: 13x17 bead with an 11 px white star = a white blob that read as a hole in the face)
          ctx.beginPath(); ctx.ellipse(ex0, cy, 19, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#7a62c8'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(ex0, cy + 1, 14.5, 18.5, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#fff'; starPath(ctx, ex0 + 4, cy - 6, 10 + Math.sin(frame * 0.4 + side) * 1.6, 4); ctx.fill(); ctx.beginPath(); ctx.arc(ex0 - 7, cy + 9, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(ex0 + 8, cy + 11, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x - 26, cy - 22); ctx.quadraticCurveTo(x, cy - 34, x + 26, cy - 22); ctx.stroke(); }
        else if (ex.eyes === 'side') { ctx.beginPath(); ctx.ellipse(x + 15, cy + 2, 9, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 24, cy - 7); ctx.lineTo(x + 26, cy - 7); ctx.stroke(); }
        else if (ex.eyes === 'blank') { ctx.fillStyle = '#fbfaff'; ctx.beginPath(); ctx.ellipse(ex0, cy, 24, 27, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex0 + lk * 2, cy + 2, 7.5, 0, Math.PI * 2); ctx.fill(); } // v24: stunned eyes got a small pupil — pure-white blanks = horror-movie eyes
        else if (ex.eyes === 'puppy') { const sh = Math.sin(frame * 0.18 + side) * 1.5; ctx.beginPath(); ctx.ellipse(ex0, cy + 2, 17, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(ex0 + 6 + sh, cy - 7, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(ex0 - 6, cy + 9 + sh, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; }
        else if (ex.eyes === 'roll') { // v12 eye-roll: the pupil circles up and over once (0.9 s), then stays high
          const ph0 = clamp((s.since ?? 9) / 0.9), ph = ph0 * ph0 * (3 - 2 * ph0), an = Math.PI * 0.75 + ph * Math.PI; // v14 (A1): old end angle was 2pi = pupil parked on the RIGHT edge, the doc said 'stays high'. Now down-left -> left -> UP and stays up-right.
          ctx.fillStyle = '#fbfaff'; ctx.beginPath(); ctx.ellipse(ex0, cy, 19, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex0 + Math.cos(an) * 8, cy + Math.sin(an) * 8, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 24, cy - 10); ctx.quadraticCurveTo(x, cy - 16, x + 24, cy - 10); ctx.stroke(); }
        else if (ex.eyes === 'slit') { ctx.beginPath(); ctx.ellipse(ex0, cy + 3, 9, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x - side * 26, cy - 16 - 6); ctx.lineTo(x + side * 26, cy - 4); ctx.stroke(); }
        else { ctx.beginPath(); ctx.ellipse(ex0, cy, 10.5, 14, 0, 0, Math.PI * 2); ctx.fill();
          if (STYLE.mode !== 'minimal') { ctx.strokeStyle = '#ff9a2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(ex0, cy, 17, 21, 0, 0, Math.PI * 2); ctx.stroke(); } // v20 P1-5: the orange iris ring is gone in minimal mode (solid bead = the reference language)
          ctx.strokeStyle = INK; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ex0 + 3, cy - 5, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 24, cy - 14); ctx.quadraticCurveTo(x, cy - 20, x + 24, cy - 10 + (side > 0 ? 0 : 0)); ctx.stroke(); }
      } else {
        const eh = Math.max(5.5, 13 * Math.min(lid, 1.2)); // v23 B2: floor 4→5.5 — the bead never disappears behind the lid
        const lidOpen = clamp((lid - 0.45) / 0.55); // v10: the lid line floats ABOVE an open bead (v9 pinned it to the bead = permanently half-asleep)
        const cy = y + 6;
        ctx.beginPath();
        ctx.ellipse(x + lk * 3, cy, (look.female ? 11 : 9.5) * (spark ? 1.5 : 1) * eyeW, (look.female ? eh * 1.12 : eh) * (spark ? 1.2 : 1) * eyeH, 0, 0, Math.PI * 2);
        ctx.fill();
        // glossy specular dot (reference: black bead eyes with a white highlight)
        // v24: ONE small highlight, only on clearly-open eyes (the old 2-dot spark cluster under half-closed lids read as WHITE EYES)
        if (eh > 8 && lid > 0.5) {
          ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath(); ctx.arc(x + lk * 3 + 3.5, cy - eh * 0.35, spark ? 4.4 : 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x - 24, cy - eh + 3 - lidOpen * 7);
        ctx.quadraticCurveTo(x, cy - eh - 7 - lidOpen * 8, x + 24, cy - eh + 3 - lidOpen * 7);
        ctx.stroke();
      }
      if (look.female) {
        // v20 P1-5: minimal = ONE 2 px lash tick at the outer corner (the reference language); full style keeps the 3-lash fan
        if (STYLE.mode === 'minimal') {
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(x + side * 24, y - 4); ctx.lineTo(x + side * 24 + side * 10, y - 10); ctx.stroke();
        } else {
          ctx.lineWidth = 4;
          const ox2 = side * 24;
          for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + ox2, y - 4 + k * 3); ctx.lineTo(x + ox2 + side * 12, y - 12 + k * 4 - 2); ctx.stroke(); }
        }
      }
    });
    // brows
    ctx.lineWidth = 7;
    [-1, 1].forEach((side) => {
      const x = side * 54;
      const y = -46 + ex.browY + (side === 1 && ex.browR ? ex.browR : 0) - (s.stress ? clamp(s.stress) * 6 : 0);
      const inner = ex.tilt * 34; // + = inner end down (sly/angry), - = inner end up (sad)
      // v11 tapered brow (lens shape, thick in the middle, pointed ends) — v10 was a uniform 7 px wire
      const tw = (look.female ? 5.2 : 8.2) * (look.brow ?? 1), bx0 = x - side * 27, by0 = y + inner, bx1 = x + side * 27, by1 = y - inner * 0.4;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.quadraticCurveTo(x, y - 9 - tw * 1.1, bx1, by1);
      ctx.quadraticCurveTo(x, y - 9 + tw * 0.7, bx0, by0);
      ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
    });
    // mouth (v12: shifts with the turn like the eyes do, v11 left it glued to the centre line = flat sticker on a 3/4 head)
    ctx.save(); ctx.translate(lk * 7, 0);
    const my = 72;
    ctx.lineWidth = 7;
    const talkOpen = s.talk ? (s.mouth !== undefined ? 3 + clamp(s.mouth) * 17 : 5 + Math.abs(Math.sin(frame * 0.85)) * 15) : 0;
    ctx.beginPath();
    if (talkOpen > 0 && ex.mouth !== 'laugh') {
      talkMouth(ctx, ex.mouth, talkOpen, my, frame, s.seed, res); // v20: seeded viseme cycle — two speakers never share a sequence
    } else if (ex.mouth === 'flat') { ctx.moveTo(-16, my); ctx.lineTo(16, my + 1); ctx.stroke(); }
    else if (ex.mouth === 'smile') { ctx.moveTo(-30, my - 6); ctx.quadraticCurveTo(0, my + 26, 30, my - 6); ctx.stroke(); }
    else if (ex.mouth === 'smirk') { ctx.moveTo(-20, my + 2); ctx.quadraticCurveTo(8, my + 16, 34, my - 12); ctx.stroke(); }
    else if (ex.mouth === 'frown') { ctx.moveTo(-24, my + 10); ctx.quadraticCurveTo(0, my - 10, 24, my + 10); ctx.stroke(); }
    else if (ex.mouth === 'o') { ctx.ellipse(0, my + 4, 13, 17, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke(); }
    else if (ex.mouth === 'wavy') { ctx.moveTo(-26, my + 2); for (let k = 1; k <= 4; k++) ctx.lineTo(-26 + k * 13, my + 2 + (k % 2 ? -7 : 5) + Math.sin(frame * 0.5 + k) * 1.5); ctx.stroke(); }
    else if (ex.mouth === 'grimace') {
      ctx.moveTo(-30, my - 4); ctx.lineTo(30, my - 4); ctx.lineTo(26, my + 18); ctx.lineTo(-26, my + 18); ctx.closePath();
      ctx.fillStyle = `rgba(246,243,252,${(0.55 + 0.45 * Math.min(1, res * 1.5)).toFixed(2)})`; ctx.fill(); ctx.stroke(); // v23 D2: teeth box softens at crowd res
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, my + 7); ctx.lineTo(30, my + 7); [-10, 10].forEach((x) => { ctx.moveTo(x, my - 4); ctx.lineTo(x, my + 18); }); ctx.stroke();
    }
    else if (ex.mouth === 'wail') {
      const o = 6 + Math.abs(Math.sin(frame * 0.6)) * 8;
      ctx.moveTo(-34, my + 26); ctx.quadraticCurveTo(0, my - 22 - o, 34, my + 26); ctx.quadraticCurveTo(0, my + 10, -34, my + 26);
      ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
    }
    else if (ex.mouth === 'shout') {
      const o = 22 + Math.abs(Math.sin(frame * 0.8)) * 10;
      ctx.ellipse(0, my + 10, 34, o, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, my + 10 + o * 0.55, 20, o * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    else if (ex.mouth === 'grin' || ex.mouth === 'drool') {
      ctx.moveTo(-34, my - 6); ctx.lineTo(34, my - 6); ctx.quadraticCurveTo(28, my + 32, 0, my + 34); ctx.quadraticCurveTo(-28, my + 32, -34, my - 6); ctx.closePath();
      ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6f3fc'; ctx.beginPath(); ctx.roundRect(-29, my - 4, 58, 11, 4); ctx.fill();
      ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, my + 26, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (ex.mouth === 'drool') { const dl = 14 + ((frame * 0.7) % 30); ctx.fillStyle = 'rgba(190,225,255,0.95)'; ctx.strokeStyle = 'rgba(60,90,160,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, my + 28); ctx.quadraticCurveTo(26, my + 30 + dl, 20, my + 34 + dl); ctx.quadraticCurveTo(14, my + 30 + dl, 22, my + 28); ctx.fill(); ctx.stroke(); }
    }
    else if (ex.mouth === 'yawn') { const o = 26 + Math.sin(frame * 0.12) * 5; ctx.ellipse(0, my + 10, 20, o, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, my + 10 + o * 0.5, 13, o * 0.38, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (ex.mouth === 'clench') {
      ctx.moveTo(-32, my - 2); ctx.quadraticCurveTo(0, my - 8, 32, my - 2); ctx.lineTo(27, my + 17); ctx.quadraticCurveTo(0, my + 24, -27, my + 17); ctx.closePath();
      ctx.fillStyle = '#f6f3fc'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, my + 8); ctx.quadraticCurveTo(0, my + 12, 30, my + 8); [-12, 0, 12].forEach((x) => { ctx.moveTo(x, my - 4); ctx.lineTo(x, my + 20); }); ctx.stroke();
    }
    else if (ex.mouth === 'lopsided') { ctx.moveTo(-24, my + 6); ctx.quadraticCurveTo(-4, my - 8, 10, my + 6); ctx.quadraticCurveTo(24, my + 14, 32, my - 6); ctx.stroke(); }
    else if (ex.mouth === 'tongue') {
      ctx.moveTo(-30, my - 6); ctx.quadraticCurveTo(0, my + 28, 30, my - 6); ctx.closePath();
      ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      const wag = Math.sin(frame * 0.3) * 3;
      ctx.fillStyle = '#ee6c86'; ctx.beginPath(); ctx.moveTo(-8, my + 8); ctx.quadraticCurveTo(-10, my + 38, 6 + wag, my + 36); ctx.quadraticCurveTo(20, my + 34, 16, my + 10); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4 + wag * 0.5, my + 14); ctx.lineTo(5 + wag * 0.5, my + 28); ctx.lineWidth = 3; ctx.stroke();
    }
    else if (ex.mouth === 'kiss') {
      const k = 1 + Math.sin(frame * 0.25) * 0.08;
      ctx.ellipse(0, my + 4, 9 * k, 11 * k, 0, 0, Math.PI * 2); ctx.fillStyle = '#d65a78'; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, my + 4); ctx.lineTo(6, my + 4); ctx.lineWidth = 3; ctx.stroke();
    }
    else if (ex.mouth === 'cat') { // anime ':3' mouth
      ctx.moveTo(-24, my - 2); ctx.quadraticCurveTo(-12, my + 14, 0, my - 2); ctx.quadraticCurveTo(12, my + 14, 24, my - 2); ctx.stroke();
    }
    else if (ex.mouth === 'pout') { ctx.moveTo(-14, my + 2); ctx.quadraticCurveTo(0, my - 8, 14, my + 2); ctx.quadraticCurveTo(0, my + 12, -14, my + 2); ctx.stroke(); }
    else if (ex.mouth === 'laugh') {
      const o = 8 + Math.abs(Math.sin(frame * 0.7)) * 12;
      ctx.moveTo(-40, my - 14); ctx.lineTo(40, my - 14); ctx.quadraticCurveTo(34, my + 14 + o, 0, my + 18 + o); ctx.quadraticCurveTo(-34, my + 14 + o, -40, my - 14);
      ctx.closePath(); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, my + 14 + o, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (look.mustache) {
      ctx.fillStyle = look.mustache; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.save(); ctx.translate(0, -9); // v14 (B2): lifted onto the lip line - it used to sit ON the mouth (y 66 vs mouth y 72) and hide every open vowel
      ctx.beginPath();
      ctx.moveTo(0, 50);
      ctx.quadraticCurveTo(-26, 38, -52, 58); ctx.quadraticCurveTo(-30, 66, 0, 58);
      ctx.quadraticCurveTo(30, 66, 52, 58); ctx.quadraticCurveTo(26, 38, 0, 50);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    if (look.glasses) {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillStyle = 'rgba(255,255,255,0.12)';
      [-54, 54].forEach((x) => { ctx.beginPath(); ctx.arc(x, 2, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(-20, -2); ctx.quadraticCurveTo(0, -12, 20, -2); ctx.stroke();
    }
    if (look.sunglasses) {
      ctx.fillStyle = '#16121f'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
      // v7: strong feelings (tears, sparkle, wink, sweat, vein) push the sunglasses up onto the forehead so the eyes can act
      const up = ex.tears || ex.sparkle || ex.wink || ex.sweat || ex.vein ? -96 : 0;
      [-54, 54].forEach((x) => { ctx.beginPath(); ctx.roundRect(x - 40, -22 + up, 80, 54, 22); ctx.fill(); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(-14, -6 + up); ctx.lineTo(14, -6 + up); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-70, -6 + up, 6, 11, 0.5, 0, Math.PI * 2); ctx.ellipse(38, -6 + up, 6, 11, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // v7 nose nub: appears only once the head turns (front view stays nose-less like the film, 3/4 and profile gain a bridge)
    const nz = clamp((Math.abs(lk) - 0.45) / 0.5);
    if (nz > 0.02 && STYLE.mode !== 'minimal') {
      const sg = Math.sign(lk) || 1;
      ctx.save(); ctx.globalAlpha = nz; ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(sg * 3, 20); ctx.quadraticCurveTo(sg * (12 + nz * 9), 36, sg * 4, 46); ctx.stroke(); ctx.restore();
    }
    if (ex.tears && !ex.streams) { // v10: tapered, wobbling, glossy tear trails + a bead that runs down + drops that fall off the chin
      [-1, 1].forEach((sd2) => {
        tearStream(ctx, sd2 * 54 + sd2 * 8, 26, 96, 15, 6, frame, sd2 > 0 ? 1.3 : 0, sd2);
        const ph = ((frame * 2.6 + (sd2 > 0 ? 24 : 0)) % 90) / 90;
        const bx = sd2 * 62 + sd2 * ph * 6, by = 36 + ph * 118;
        ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, ph * 1.15));
        dropPath(ctx, bx, by, 8 + (1 - ph) * 3); ctx.fillStyle = 'rgba(190,232,255,0.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,70,140,0.85)'; ctx.stroke();
        ctx.restore();
      });
    }
    if (ex.streams) { // anime waterfall tears: two flowing ribbons that run past the chin and splash
      [-1, 1].forEach((sd2) => {
        tearStream(ctx, sd2 * 54 + sd2 * 2, 22, 150, 36, 12, frame, sd2 > 0 ? 2.1 : 0, sd2, true);
        for (let k = 0; k < 3; k++) { // splash droplets leaving the end of the ribbon
          const ph = ((frame * 0.9 + k * 21 + (sd2 > 0 ? 9 : 0)) % 63) / 63;
          ctx.save(); ctx.globalAlpha = 1 - ph;
          dropPath(ctx, sd2 * (74 + k * 12) + sd2 * ph * 26, 176 + ph * 52 - Math.sin(ph * Math.PI) * 18, 7 + (1 - ph) * 3);
          ctx.fillStyle = 'rgba(176,222,255,0.92)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,70,140,0.8)'; ctx.stroke(); ctx.restore();
        }
      });
    }
    if (ex.sweat) {
      ctx.fillStyle = 'rgba(170,220,255,0.95)'; ctx.strokeStyle = 'rgba(40,70,140,0.8)'; ctx.lineWidth = 4;
      const dy = Math.sin(frame * 0.12) * 4;
      ctx.beginPath(); ctx.moveTo(122, -64 + dy); ctx.quadraticCurveTo(142, -22 + dy, 122, -6 + dy); ctx.quadraticCurveTo(100, -22 + dy, 122, -64 + dy); ctx.fill(); ctx.stroke();
    }
    if (ex.vein) {
      ctx.strokeStyle = '#d63c4a'; ctx.lineWidth = 7;
      const k = 1 + Math.sin(frame * 0.5) * 0.08;
      ctx.save(); ctx.translate(-104, -86); ctx.scale(k, k);
      [[-12, -4, -2, -4, -4, -14], [12, -4, 2, -4, 4, -14], [-12, 4, -2, 4, -4, 14], [12, 4, 2, 4, 4, 14]].forEach(([a, b, c, d, e, f]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(c, d, e, f); ctx.stroke(); });
      ctx.restore();
    }
    ctx.restore();
    // v8 comic effects, faded in/out with the expression blend
    const ftt = clamp(s.faceT ?? 0);
    if (ftt <= 0) drawFx(exA, 1, ox, oy); else { drawFx(exA, 1 - ftt, ox, oy); drawFx(exB, ftt, ox, oy); }
  };

  const drawFx = (ex: Ex, a: number, ox: number, oy: number) => {
    if (!ex.fx || a < 0.02) return;
    const age = s.since ?? 9;
    const pulse = clamp(age / 0.18); // pop-in
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ex.fx.forEach((f) => {
      if (f === 'hearts') {
        for (let i = 0; i < 3; i++) { const ph = ((frame * 0.55 + i * 30) % 90) / 90; const x = HX + 70 + i * 44 - 40 + Math.sin(ph * 6 + i) * 12, y = HY - HR + 10 - ph * 100; ctx.globalAlpha = a * Math.sin(Math.PI * ph); heartPath(ctx, x, y, 11 + (1 - ph) * 9); ctx.fillStyle = '#ff5c8a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); }
      } else if (f === 'sparkles') {
        [[HX - HR + 6, HY - HR + 36], [HX + HR + 4, HY - HR + 8], [HX + HR + 30, HY + 20], [HX - HR - 18, HY + 6]].forEach(([x, y], i) => { const k = (9 + 8 * Math.abs(Math.sin(frame * 0.22 + i * 1.9))) * pulse; starPath(ctx, x, y, k, 4); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); });
      } else if (f === 'question' || f === 'exclaim') {
        ctx.save(); ctx.translate(HX + HR - 6, HY - HR - 10 - Math.sin(Math.PI * clamp(age / 0.4)) * 14); ctx.rotate(0.22); ctx.scale(pulse, pulse);
        ctx.font = '900 96px "Montserrat", "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.strokeText(f === 'question' ? '?' : '!', 0, 0); ctx.fillStyle = f === 'question' ? '#fff3b0' : '#ff7a6a'; ctx.fillText(f === 'question' ? '?' : '!', 0, 0); ctx.restore();
      } else if (f === 'shock') {
        ctx.strokeStyle = INK; ctx.lineWidth = 8; const e = 0.6 + 0.4 * Math.abs(Math.sin(frame * 0.5));
        for (let i = 0; i < 7; i++) { const an = Math.PI * (1.12 + (i / 6) * 0.76); const r0 = HR + 22, r1 = HR + 22 + 34 * e * pulse; ctx.beginPath(); ctx.moveTo(HX + Math.cos(an) * r0, HY + Math.sin(an) * r0); ctx.lineTo(HX + Math.cos(an) * r1, HY + Math.sin(an) * r1); ctx.stroke(); }
      } else if (f === 'gloom' && STYLE.mode !== 'minimal') {
        // v20 P1-5 FIX: these 6 violet strokes drew ACROSS the forehead and read as "purple tick marks / scars" on the skin
        // (audit f249 — misattributed to hair strands; they are the gloom FX). Minimal face language has none.
        ctx.strokeStyle = 'rgba(70,56,120,0.85)'; ctx.lineWidth = 7;
        [[-96, 30], [-58, 52], [-18, 38], [24, 58], [64, 36], [100, 48]].forEach(([dx, len], i) => { const l = len * pulse * (0.9 + 0.1 * Math.sin(frame * 0.2 + i)); ctx.beginPath(); ctx.moveTo(HX + ox * 0.5 + dx, HY - HR + 36); ctx.lineTo(HX + ox * 0.5 + dx, HY - HR + 36 + l); ctx.stroke(); });
      } else if (f === 'stars') {
        for (let i = 0; i < 3; i++) { const an = frame * 0.14 + i * 2.094; starPath(ctx, HX + Math.cos(an) * 96, HY - HR - 14 + Math.sin(an) * 20, 13, 5); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
      } else if (f === 'bags' && STYLE.mode !== 'minimal') { // v20: under-eye bags are out of the minimal language (audit P1-5)
        ctx.strokeStyle = 'rgba(90,70,140,0.7)'; ctx.lineWidth = 5; [-1, 1].forEach((sd2) => { ctx.beginPath(); ctx.arc(HX + ox + sd2 * 54, HY + oy + 24, 24, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); });
      } else if (f === 'exhale') {
        for (let i = 0; i < 3; i++) { const ph = ((frame * 0.5 + i * 14) % 42) / 42; ctx.globalAlpha = a * (1 - ph) * 0.9; ctx.fillStyle = '#f4f1fc'; ctx.strokeStyle = 'rgba(40,30,70,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(HX + ox + 56 + ph * 80, HY + oy + 84 - ph * 18, 10 + ph * 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      } else if (f === 'glint') {
        [-1, 1].forEach((sd2) => { const k = 6 + 7 * Math.max(0, Math.sin(frame * 0.16 + (sd2 > 0 ? 1 : 0))); starPath(ctx, HX + ox + sd2 * 54 - 7, HY + oy - 2, k, 4); ctx.fillStyle = '#fff'; ctx.fill(); });
      } else if (f === 'steam') {
        [-1, 1].forEach((sd2) => { for (let i = 0; i < 3; i++) { const ph = ((frame * 0.7 + i * 14 + (sd2 > 0 ? 7 : 0)) % 42) / 42; ctx.globalAlpha = a * (1 - ph); ctx.fillStyle = '#f4f1fc'; ctx.strokeStyle = 'rgba(40,30,70,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(HX + ox + sd2 * (HR + 8 + ph * 26), HY + oy - 20 - ph * 70, 10 + ph * 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } });
      } else if (f === 'petals') { // v12: petals drift down BESIDE the head (v11 scattered them over the face: they read as pimples)
        for (let i = 0; i < 7; i++) { const sd2 = i % 2 ? 1 : -1, ph = ((frame * 0.45 + i * 15) % 100) / 100; const x = HX + sd2 * (HR + 18 + (i % 3) * 20 + Math.sin(ph * 7 + i) * 12), y = HY - HR * 0.7 + ph * 300; ctx.globalAlpha = a * Math.sin(Math.PI * ph) * 0.95; ctx.save(); ctx.translate(x, y); ctx.rotate(ph * 6 + i); ctx.fillStyle = i % 2 ? '#ffb7cf' : '#ff8fb4'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
      } else if (f === 'sweatdrop') {
        ctx.fillStyle = 'rgba(170,220,255,0.95)'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(HX + HR - 4, HY - HR + 30); ctx.quadraticCurveTo(HX + HR + 20, HY - HR + 70, HX + HR - 4, HY - HR + 86); ctx.quadraticCurveTo(HX + HR - 28, HY - HR + 70, HX + HR - 4, HY - HR + 30); ctx.fill(); ctx.stroke();
      } else if (f === 'zzz') {
        for (let i = 0; i < 3; i++) { const ph = ((frame * 0.4 + i * 26) % 78) / 78; ctx.save(); ctx.globalAlpha = a * Math.sin(Math.PI * ph); ctx.translate(HX + HR - 20 + ph * 60, HY - HR + 30 - ph * 90); ctx.font = `900 ${34 + i * 12}px "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.strokeText('Z', 0, 0); ctx.fillStyle = '#d8e4ff'; ctx.fillText('Z', 0, 0); ctx.restore(); }
      } else if (f === 'notes') {
        for (let i = 0; i < 2; i++) { const ph = ((frame * 0.5 + i * 36) % 72) / 72; const x = HX + HR - 10 + ph * 70 + i * 20, y = HY - HR + 40 - ph * 80; ctx.globalAlpha = a * Math.sin(Math.PI * ph); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, 13, 9, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 11, y - 2); ctx.lineTo(x + 11, y - 46); ctx.quadraticCurveTo(x + 30, y - 38, x + 24, y - 20); ctx.stroke(); }
      }
    });
    ctx.restore();
  };

  backHair();
  body();
  head();

  /* ---- scene-light integration (the "2D lives in 3D light" trick) ---- */
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  if (fx.shadeAmt > 0) {
    const w = canvas.width, h = canvas.height;
    const gr = ctx.createLinearGradient(fx.lightDir >= 0 ? w * 0.75 : w * 0.25, h * 0.1, fx.lightDir >= 0 ? w * 0.15 : w * 0.85, h * 0.7);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, fx.shade);
    ctx.globalAlpha = fx.shadeAmt;
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = fx.shadeAmt * 0.6;
    const gv = ctx.createLinearGradient(0, h * 0.35, 0, h);
    gv.addColorStop(0, 'rgba(0,0,0,0)');
    gv.addColorStop(1, fx.shade);
    ctx.fillStyle = gv;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // v13 (animator audit R1): warm INNER rim light on the lit edge. The reference film has an orange edge-light on every character that stands in
  // lamp light; `LightFx.rim` was a dead field since v9 (the white halo was removed, nothing replaced it) so characters looked pasted on.
  // The rim is the silhouette minus the silhouette shifted away from the light, composited source-atop => it never leaves the outline (rule 35 holds).
  if (fx.rim > 0 && fx.lightDir !== 0) {
    const w = canvas.width, h = canvas.height;
    const rc = (rimCv ??= document.createElement('canvas'));
    if (rc.width !== w || rc.height !== h) { rc.width = w; rc.height = h; }
    const rx = rc.getContext('2d')!;
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.globalAlpha = 1; rx.clearRect(0, 0, w, h);
    // v16: the v13 strip sat ON the outermost 8 px of the silhouette = painted over the ink line, which read as an orange ghost outline
    // OUTSIDE the black line. The strip is now moved INWARD past the ink stroke (INK_PX), 4 px wide, so the black contour stays intact.
    // v17: INK_PX 9 -> 17, RW 4.5 -> 7. At 1:1 the 4.5 px strip still straddled the INNER edge of the ~14 px ink stroke: a broken tan sliver that
    // appears/disappears along the contour (hair, ear, jaw) and reads as a doubled outline. Now it sits fully inside the fill.
    const ld = Math.sign(fx.lightDir), INK_PX = 13, RW = 9; // v17b: 17/7 sat fully inside the fill and read as hard tan STRIPES on legs/sleeves/hair -> soft blurred inner glow (below)
    rx.drawImage(canvas, -ld * INK_PX * res, 0.6 * INK_PX * res);
    rx.globalCompositeOperation = 'destination-out';
    rx.drawImage(canvas, -ld * (INK_PX + RW) * res, (0.6 * INK_PX + 2) * res);
    rx.globalCompositeOperation = 'source-in';
    rx.fillStyle = fx.tint && fx.tint !== '#ffffff' ? fx.tint : '#ffab57'; rx.fillRect(0, 0, w, h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = Math.min(0.66, fx.rim * 1.05);
    ctx.filter = `blur(${(3.2 * res).toFixed(1)}px)`; ctx.globalAlpha = Math.min(0.42, fx.rim * 0.7); // soft inner rim-light, never a hard line
    ctx.drawImage(rc, 0, 0); ctx.filter = 'none'; ctx.restore();
  }
  // v20 P1-8: soft PALE OUTER HALO — the competitor's ink language (thick dark line + ~6 px pale glow around the silhouette). The v9
  // 'paper sticker' ring was a hard white border painted ON the edge; this is a blurred glow that lives strictly OUTSIDE the ink line,
  // composited under the sprite so the fill and the contour stay untouched.
  {
    const w = canvas.width, h = canvas.height;
    const rc = (rimCv ??= document.createElement('canvas'));
    if (rc.width !== w || rc.height !== h) { rc.width = w; rc.height = h; }
    const rx = rc.getContext('2d')!;
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.globalAlpha = 1;
    rx.clearRect(0, 0, w, h);
    rx.filter = `blur(${(2.8 * res).toFixed(1)}px)`;
    rx.drawImage(canvas, 0, 0);
    rx.filter = 'none';
    rx.globalCompositeOperation = 'destination-out'; // carve the crisp silhouette out of the blur -> only the outer ring remains
    rx.drawImage(canvas, 0, 0);
    rx.globalCompositeOperation = 'source-in';
    rx.fillStyle = 'rgba(228,234,255,1)';
    rx.fillRect(0, 0, w, h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-over'; ctx.globalAlpha = 0.55;
    ctx.drawImage(rc, 0, 0); ctx.restore();
  }
}
