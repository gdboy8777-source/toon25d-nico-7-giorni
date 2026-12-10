import type {Grade} from './Post';
import type {LightFx} from './characterCanvas';

/**
 * v10 time of day. Every v9 set was baked at dusk (lamps lit, violet fog) so a "Buongiorno" line or a lunch scene looked like 9 pm.
 * The grade + light are re-balanced per beat; geometry stays the same, the lamps' bloom is what gives the evening away, so it is reduced.
 * Multipliers are relative to the set's own grade, so the palette gate (channels/*.json -> grade) still describes the result.
 */
export type Tod = 'day' | 'golden' | 'dusk' | 'night';
const mul = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

export function applyTod(tod: Tod | undefined, g: Grade, l: LightFx): {grade: Grade; light: LightFx} {
  if (!tod || tod === 'dusk') return {grade: g, light: l};
  if (tod === 'day') {
    return {
      // v19: day = the same cold palette lifted ~15 % (was exposure x1.5 + warm tint = "school cartoon"), saturation x0.8
      grade: {...g, exposure: g.exposure * 1.15, tint: g.tint, lift: [0.026, 0.026, 0.034], vignette: g.vignette * 0.8, bloom: g.bloom * 0.6,
        saturation: g.saturation * 0.8, contrast: g.contrast * 0.96, grain: g.grain * 0.8},
      light: {...l, rim: l.rim * 0.5, shade: '#5b4f7e', shadeAmt: l.shadeAmt * 0.55, tint: '#eef0ff'},
    };
  }
  if (tod === 'golden') {
    return {
      grade: {...g, exposure: g.exposure * 1.22, tint: mul(g.tint, [1.05, 0.99, 0.9]), lift: [0.022, 0.016, 0.012], vignette: g.vignette * 0.85, bloom: g.bloom * 0.9, saturation: g.saturation * 0.85},
      light: {...l, rim: l.rim * 0.9, shade: '#4a2a4a', shadeAmt: l.shadeAmt * 0.9, tint: '#ffd9a8'},
    };
  }
  return { // night
    grade: {...g, exposure: g.exposure * 0.82, tint: mul(g.tint, [0.9, 0.95, 1.12]), vignette: g.vignette * 1.05, bloom: g.bloom * 1.2, saturation: g.saturation * 0.82},
    light: {...l, shade: '#0a0c30', shadeAmt: Math.min(0.6, l.shadeAmt * 1.3)},
  };
}
