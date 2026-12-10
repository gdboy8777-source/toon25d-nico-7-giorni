/**
 * Cinematic post pass – this is what makes the 3D+2D layers read as ONE painted film frame:
 *  depth-aware bokeh DOF (uses the real depth buffer, so 2D sprites in 3D blur by distance),
 *  HDR bloom for gold orbs / windows, whip-pan motion blur, chromatic fringe,
 *  grade (tint/contrast/lift), vignette, animated film grain, cinemascope letterbox.
 */
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';

export interface Grade {
  tint: [number, number, number];
  lift: [number, number, number];
  contrast: number;
  exposure: number;
  vignette: number;
  bloom: number;
  grain: number;
  /** 1 = untouched, <1 desaturates (reference mean S≈0.21 – see docs/ANALYSIS.md) */
  saturation: number;
  /** v9: strength 0..1 of the inked line drawn on the 3-D world (depth jumps + creases). 0 = off. Default 0.7 */
  ink?: number;
}
export const DEFAULT_GRADE: Grade = {tint: [0.93, 0.95, 1.06], lift: [0.012, 0.012, 0.03], contrast: 1.08, exposure: 1.0, vignette: 0.55, bloom: 0.55, grain: 0.07, saturation: 1};

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tMid; uniform sampler2D tLo;
uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uAperture;
uniform float uWhip; uniform float uFrame; uniform float uBar; uniform float uVig; uniform float uContrast;
uniform float uExposure; uniform float uBloom; uniform float uGrain; uniform float uFade;
uniform vec3 uTint; uniform vec3 uLift; uniform float uSat; uniform float uInk;
varying vec2 vUv;

// v16: sin()-hash replaced. fract(sin(x)*43758) loses precision on SwiftShader/ANGLE at pixel-scale arguments and prints visible coloured horizontal
// streaks. Interleaved-gradient noise is arithmetic-only, well distributed, and gives stable per-pixel rotations for the DOF disc.
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// pre-filtered colour pyramid: full res (lod 0) -> 1/4 res box (lod ~2) -> 1/8 res wide tent (lod ~4). Built by two tiny passes (see Post below);
// the driver's own generateMipmap on a half-float MSAA target cost ~3 s/frame on the software GL used for rendering.
vec4 tx(vec2 uv, float lod){
  vec4 a = texture2D(tColor, uv);
  if (lod <= 0.01) return a;
  vec4 b = texture2D(tMid, uv);
  if (lod <= 2.0) return mix(a, b, clamp(lod * 0.5, 0.0, 1.0));
  vec4 c = texture2D(tLo, uv);
  return mix(b, c, clamp((lod - 2.0) * 0.5, 0.0, 1.0));
}
float lin(float d){ float z = d*2.0-1.0; return (2.0*uNear*uFar)/(uFar+uNear - z*(uFar-uNear)); }
vec2 cocAt(vec2 uv){
  float d = lin(texture2D(tDepth, uv).x);
  float c = uAperture * abs(d - uFocus) / max(d, 0.05);
  // v8 DEAD ZONE: anything within ~1.8px of the focal plane is perfectly sharp. v7 blurred (44 random taps) every pixel with c>0.7,
  // so a hero standing 3% off the focus point lost its ink edge (the 'ugly blur on the outline').
  c = max(c - 1.8, 0.0);
  c = min(c, 46.0) * (uRes.y / 1080.0);
  return vec2(c, d);
}

void main(){
  vec2 px = 1.0 / uRes;
  vec2 cd = cocAt(vUv);
  float R = cd.x; float D = cd.y;
  // v8 lens fringe: applied at the BASE sample only (per-channel offset toward the frame edge). A first draft mixed raw R/B into the
  // already-blurred colour -> green ghost halos on every out-of-focus character. Fringe is also faded out where the image is blurred.
  vec2 fdir = normalize(vUv - vec2(0.5) + 1e-5);
  float fr = smoothstep(0.35, 0.8, distance(vUv, vec2(0.5))) * 0.0014 * (1.0 - smoothstep(0.0, 6.0, R));
  vec3 col = vec3(tx(vUv + fdir * fr, 0.0).r, tx(vUv, 0.0).g, tx(vUv - fdir * fr, 0.0).b);

  if (R > 0.9) {
    // v16 DOF: the disc is gathered from MIP-FILTERED colour (lod follows the tap spacing) and rotated by a FIXED per-pixel angle. v8-v15 used
    // 44 raw taps + a per-frame random rotation => every blurred background was a field of coloured salt-and-pepper noise that changed every
    // frame (the 'ugly grainy blur' + the file-size explosion). Pre-filtered taps give a smooth bokeh with no noise, and nothing flickers.
    vec3 acc = col; float wsum = 1.0;
    float rot = ign(gl_FragCoord.xy) * 6.2831;
    const int N = 28;
    float lod = log2(max(R * 0.27, 1.0)); // spacing between taps ~ R*sqrt(pi/N)=0.33R; sample slightly sharper than that to keep bokeh edges
    for (int i = 0; i < N; i++) {
      float fi = float(i) + 0.5;
      float r = sqrt(fi / float(N)) * R;
      float a = fi * 2.399963 + rot;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
      vec2 sc = cocAt(uv);
      vec3 s = tx(uv, lod).rgb;
      float w = 1.0;
      // sharp, closer samples must not bleed onto a blurrier background pixel
      if (sc.y < D - 0.08 * D) w = clamp(sc.x / max(r, 1.0), 0.0, 1.0);
      float l = dot(s, vec3(0.299, 0.587, 0.114));
      w *= 1.0 + smoothstep(1.0, 2.6, l) * 3.0;
      acc += s * w; wsum += w;
    }
    col = acc / wsum;
  }

  // v8 unsharp mask on the in-focus plane: keeps the 3px ink line crisp after MSAA resolve + bilinear magnification.
  {
    float sharpW = 1.0 - smoothstep(0.0, 4.0, R);
    if (sharpW > 0.01) {
      vec3 n1 = tx(vUv + vec2(px.x, 0.0), 0.0).rgb + tx(vUv - vec2(px.x, 0.0), 0.0).rgb
              + tx(vUv + vec2(0.0, px.y), 0.0).rgb + tx(vUv - vec2(0.0, px.y), 0.0).rgb;
      vec3 hp = clamp(col - n1 * 0.25, vec3(-0.12), vec3(0.12));
      col += hp * 0.9 * sharpW;
    }
  }

  // v9 WORLD INK: the reference draws a dark line along every edge of the 3-D set (desk, wall/floor, window frames), not only on the
  // characters. Inverse view depth is an affine function over any plane, so its Laplacian is ~0 on flat surfaces and spikes on depth
  // jumps and creases -> a clean toon contour without normals. Faded out where DOF blurs (a razor line over a bokeh = wrong).
  if (uInk > 0.01) {
    float o = max(1.0, 1.15 * uRes.y / 1080.0);
    float ic = 1.0 / lin(texture2D(tDepth, vUv).x);
    float i1 = 1.0 / lin(texture2D(tDepth, vUv + vec2(px.x, 0.0) * o).x);
    float i2 = 1.0 / lin(texture2D(tDepth, vUv - vec2(px.x, 0.0) * o).x);
    float i3 = 1.0 / lin(texture2D(tDepth, vUv + vec2(0.0, px.y) * o).x);
    float i4 = 1.0 / lin(texture2D(tDepth, vUv - vec2(0.0, px.y) * o).x);
    float rel = abs(i1 + i2 + i3 + i4 - 4.0 * ic) / max(ic, 1e-4);
    float e = smoothstep(0.045, 0.16, rel) * (1.0 - smoothstep(2.0, 12.0, R)) * uInk;
    col = mix(col, vec3(0.03, 0.025, 0.06), clamp(e, 0.0, 0.92));
  }

  // whip-pan blur + chromatic split (v16: 28 jittered taps; 16 regular taps printed 16 visible ghost copies of every edge)
  if (uWhip > 0.01) {
    vec3 wacc = vec3(0.0);
    float jit = ign(gl_FragCoord.xy + 17.0);
    for (int i = 0; i < 28; i++) {
      float o = ((float(i) + jit) / 28.0 - 0.5) * uWhip * 0.22;
      float ca = uWhip * 0.012;
      wacc += vec3(tx(vUv + vec2(o + ca, 0.0), 1.0).r, tx(vUv + vec2(o, 0.0), 1.0).g, tx(vUv + vec2(o - ca, 0.0), 1.0).b);
    }
    wacc /= 28.0;
    col = mix(col, wacc, clamp(uWhip * 1.6, 0.0, 1.0));
  }

  // bloom: v16 reads MIP-filtered colour so a small lamp becomes a smooth halo; v15 point-sampled 14 taps on 2 fixed rings = a visible ring of dots
  vec3 glow = vec3(0.0);
  float ba = ign(gl_FragCoord.xy + 5.0) * 6.2831;
  for (int i = 0; i < 10; i++) {
    float a = float(i) * 0.6283 + ba;
    float far = step(5.0, float(i));
    float rr = mix(18.0, 46.0, far) * (uRes.y / 1080.0);
    vec3 s = tx(vUv + vec2(cos(a), sin(a)) * rr * px, mix(3.0, 4.5, far)).rgb;
    glow += max(s - vec3(0.8), 0.0);
  }
  col += glow / 10.0 * uBloom * 2.6 * vec3(1.0, 0.86, 0.6);

  // tone map (extended reinhard) -> display gamma
  col *= uExposure;
  col = col * (1.0 + col / 9.0) / (1.0 + col);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col = (col - 0.5) * uContrast + 0.5;
  col = col * uTint + uLift;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, uSat);

  float dd = distance(vUv, vec2(0.5));
  // v16: vignette was a dead uniform (declared, never used) -> frame edges were flat. Gentle, applied in display space.
  col *= 1.0 - uVig * 0.26 * smoothstep(0.38, 0.9, dd);
  // v16 GRAIN: v15 added +-3.5 % white noise per pixel per frame (hash(uv*res + frame*1.7)). That is what the eye reads as 'dirty texture', and
  // un-compressible noise is why the 20 600-frame film weighed 3.8 GB. Now: a triangular DITHER (+-1.2/255, kills banding in the dark gradients)
  // plus a whisper of luma grain that only changes every 3rd frame ('on threes', like the line boil) and sits in the shadows.
  float f3 = floor(uFrame / 3.0);
  float nA = ign(gl_FragCoord.xy + f3 * 5.588238), nB = ign(gl_FragCoord.yx * 1.37 + 31.0 + f3 * 3.1);
  float tri = nA + nB - 1.0;
  col += tri * (1.2 / 255.0 + uGrain * 0.10 * (1.0 - lum));
  col *= (1.0 - uFade);

  float bar = step(0.5 - uBar, abs(vUv.y - 0.5));
  col *= 1.0 - bar;
  gl_FragColor = vec4(col, 1.0);
}
`;

const DS_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uOff;
varying vec2 vUv;
void main(){
  vec2 o = uTexel * uOff;
  gl_FragColor = 0.25 * (texture2D(tSrc, vUv + vec2(-o.x, -o.y)) + texture2D(tSrc, vUv + vec2(o.x, -o.y))
                       + texture2D(tSrc, vUv + vec2(-o.x, o.y)) + texture2D(tSrc, vUv + vec2(o.x, o.y)));
}
`;

export interface PostProps {
  focus: number;
  aperture: number;
  whip: number;
  frame: number;
  fade: number;
  bar: number;
  grade: Grade;
}

export const Post: React.FC<PostProps> = ({focus, aperture, whip, frame, fade, bar, grade}) => {
  const {gl, size, camera} = useThree();
  const w = Math.round(size.width);
  const h = Math.round(size.height);

  const rig = useMemo(() => {
    const depthTexture = new THREE.DepthTexture(w, h);
    depthTexture.type = THREE.UnsignedIntType;
    const rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4, depthTexture, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter});
    const lw = Math.ceil(w / 4), lh = Math.ceil(h / 4), sw = Math.ceil(w / 8), sh = Math.ceil(h / 8);
    const mk = (x: number, y: number) => new THREE.WebGLRenderTarget(x, y, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false});
    const rtMid = mk(lw, lh), rtLo = mk(sw, sh);
    const dsMat = (src: THREE.Texture, tw: number, th: number, off: number) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: DS_FRAG, depthTest: false, depthWrite: false,
      uniforms: {tSrc: {value: src}, uTexel: {value: new THREE.Vector2(1 / tw, 1 / th)}, uOff: {value: off}},
    });
    const dsMid = dsMat(rt.texture, w, h, 1.0);   // 4 bilinear taps at +-1 source px = 4x4 box
    const dsLo = dsMat(rtMid.texture, lw, lh, 1.0); // from the 1/4 level: 4x4 box of it = wide soft tent at 1/8 res
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: {value: rt.texture}, tDepth: {value: depthTexture}, tMid: {value: rtMid.texture}, tLo: {value: rtLo.texture},
        uRes: {value: new THREE.Vector2(w, h)}, uNear: {value: 0.1}, uFar: {value: 80},
        uFocus: {value: 5}, uAperture: {value: 0}, uWhip: {value: 0}, uFrame: {value: 0}, uBar: {value: 0.063},
        uVig: {value: 0.5}, uContrast: {value: 1}, uExposure: {value: 1}, uBloom: {value: 0.5}, uGrain: {value: 0.06}, uFade: {value: 0},
        uSat: {value: 1}, uInk: {value: 0.7}, uTint: {value: new THREE.Vector3(1, 1, 1)}, uLift: {value: new THREE.Vector3(0, 0, 0)},
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const dsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dsMid);
    dsQuad.frustumCulled = false;
    const dsScene = new THREE.Scene();
    dsScene.add(dsQuad);
    return {rt, rtMid, rtLo, dsMid, dsLo, dsQuad, dsScene, mat, scene, cam};
  }, [w, h]);

  useLayoutEffect(() => () => { rig.rt.dispose(); rig.rt.depthTexture?.dispose(); rig.rtMid.dispose(); rig.rtLo.dispose(); rig.dsMid.dispose(); rig.dsLo.dispose(); rig.mat.dispose(); }, [rig]);

  const u = rig.mat.uniforms;
  u.uFocus.value = focus; u.uAperture.value = aperture; u.uWhip.value = whip; u.uFrame.value = frame; u.uBar.value = bar; u.uFade.value = fade;
  u.uVig.value = grade.vignette; u.uContrast.value = grade.contrast; u.uExposure.value = grade.exposure; u.uBloom.value = grade.bloom; u.uGrain.value = grade.grain;
  u.uInk.value = grade.ink ?? 0.7; u.uSat.value = grade.saturation; u.uTint.value.set(...grade.tint); u.uLift.value.set(...grade.lift);

  useFrame(({scene}) => {
    const cam = camera as THREE.PerspectiveCamera;
    u.uNear.value = cam.near; u.uFar.value = cam.far;
    const prevTM = gl.toneMapping;
    gl.toneMapping = THREE.NoToneMapping;
    gl.setRenderTarget(rig.rt);
    gl.clear();
    gl.render(scene, camera);
    // colour pyramid for the DOF / bloom / whip taps (two tiny passes)
    rig.dsQuad.material = rig.dsMid; gl.setRenderTarget(rig.rtMid); gl.render(rig.dsScene, rig.cam);
    rig.dsQuad.material = rig.dsLo; gl.setRenderTarget(rig.rtLo); gl.render(rig.dsScene, rig.cam);
    gl.setRenderTarget(null);
    gl.clear();
    gl.render(rig.scene, rig.cam);
    gl.toneMapping = prevTM;
  }, 1);

  return null;
};
