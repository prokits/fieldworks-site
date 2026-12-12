import { Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

/*
 * The house look: the floor drawn as a living section drawing.
 *
 * One full-screen pass after the lighting. It throws the colour away and
 * re-inks the frame:
 *   - tone: luminance mapped onto a paper → graphite ramp, in soft marker bands
 *   - ink: outlines from the depth buffer alone (no normal pass). On a plane
 *     1/z is affine in screen space, so its second difference is zero; it
 *     spikes at silhouettes and creases. That keeps the grazing floor clean
 *     where a first-difference edge detector would ink the whole thing.
 *   - hatch: world-space 45° pen hatching in the shadows. Normals come from the
 *     screen-space derivatives of the reconstructed position, so the strokes
 *     stick to the walls and the floor instead of swimming with the camera.
 *   - accent: the only colour left is signal orange, found by hue, and only
 *     inside the cell in focus. Everything outside it fades back to a ghosted
 *     context drawing.
 *   - haze: the opening aerial shot's neighbourhood fades into the paper with
 *     distance from the plant, so the blocks thin out instead of stopping.
 *
 * Looks (?look=): ink (default) · dither (ordered 3-ink dither) · model (flat
 * grey card model, no texture) · color (the plain render, no drawing pass).
 */

export type LookName = 'ink' | 'dither' | 'model' | 'color'

export const LOOKS: Record<Exclude<LookName, 'color'>, { mode: number; paper: string; ink: string; accent: string; hatch: number; bands: number }> = {
  ink: { mode: 0, paper: '#F3F1EC', ink: '#1B1B1D', accent: '#FF5B1F', hatch: 1, bands: 5 },
  dither: { mode: 1, paper: '#F3F1EC', ink: '#1B1B1D', accent: '#FF5B1F', hatch: 0, bands: 4 },
  model: { mode: 2, paper: '#F3F1EC', ink: '#22252B', accent: '#FF5B1F', hatch: 0, bands: 3 },
}

const fragment = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uMode;
uniform float uBands;
uniform float uHatch;
uniform float uLine;
/* device pixels per CSS pixel, so strokes keep their weight on dense screens */
uniform float uPx;
uniform mat4 uProjInv;
uniform mat4 uCamWorld;
/* x0, x1 of the focus window (world x), feather, ghost strength */
uniform vec4 uFocus;
/* z0, z1 of the focus window (world z); the aerial shot narrows it to the plant's lot */
uniform vec2 uFocusZ;
/* the haze's centre (world x, z), the radius it starts at, the radius everything has faded out by */
uniform vec4 uHaze;

float lin2srgb(float x) { return x <= 0.0031308 ? x * 12.92 : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
vec3 srgb2lin(vec3 c) { return mix(c * 0.0773993808, pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), step(0.04045, c)); }

float invZ(vec2 uv) {
  return 1.0 / max(-getViewZ(readDepth(uv)), 1e-3);
}

vec3 worldPos(vec2 uv, float d) {
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  v /= v.w;
  return (uCamWorld * vec4(v.xyz, 1.0)).xyz;
}

/* soft posterise: n flat-ish bands with smooth risers */
float bands(float x, float n) {
  float y = x * n;
  float i = floor(y);
  float f = fract(y);
  return (i + smoothstep(0.32, 0.68, f)) / n;
}

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

/* anti-aliased stroke at the integers of h, width of a period wide */
float stroke(float h, float width) {
  float w = fwidth(h);
  float d = abs(fract(h) - 0.5);
  return smoothstep(0.5 - width - w, 0.5 - width + w, d);
}

/*
 * 45° hatching pinned to the surface. The pitch snaps to powers of two of the pixel footprint and
 * cross-fades between octaves, so strokes stay ~px pixels apart at any zoom without swimming.
 */
float hatch(vec2 q, float dir, float foot, float px, float width) {
  float lv = log2(max(foot * px, 1e-4));
  float l0 = floor(lv);
  float f = lv - l0;
  float s0 = exp2(l0);
  float c = (q.x + dir * q.y) * 0.70710678;
  return mix(stroke(c / s0, width), stroke(c / (2.0 * s0), width * 0.5), f);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  bool sky = depth >= 0.99999;
  vec3 P = worldPos(uv, depth);

  /* ---------------- focus window ---------------- */
  float inside = smoothstep(uFocus.x - uFocus.z, uFocus.x + uFocus.z, P.x) * (1.0 - smoothstep(uFocus.y - uFocus.z, uFocus.y + uFocus.z, P.x));
  inside *= smoothstep(uFocusZ.x - uFocus.z, uFocusZ.x + uFocus.z, P.z) * (1.0 - smoothstep(uFocusZ.y - uFocus.z, uFocusZ.y + uFocus.z, P.z));
  float ghost = sky ? 0.0 : (1.0 - inside) * uFocus.w;
  /* the haze goes by distance from the plant. The paper beside a block takes the ground behind it, so the
     block's outline fades with the block rather than hanging on in the air */
  vec3 Q = P;
  if (sky) {
    vec3 eye = uCamWorld[3].xyz;
    vec3 ray = P - eye;
    Q = ray.y < 0.0 ? eye - ray * (eye.y / ray.y) : vec3(uHaze.x, 0.0, uHaze.y);
  }
  float haze = smoothstep(uHaze.z, uHaze.w, length(Q.xz - uHaze.xy));

  /* ---------------- tone ---------------- */
  vec3 c = max(inputColor.rgb, 0.0);
  float L = lin2srgb(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0));
  vec3 cs = vec3(lin2srgb(min(c.r, 1.0)), lin2srgb(min(c.g, 1.0)), lin2srgb(min(c.b, 1.0)));
  /* HSV saturation (chroma / value): unlike HSL it stays low for warm near-whites */
  vec3 hcv = RGBToHCV(cs);
  float sat = hcv.y / max(hcv.z, 1e-4);
  float hueD = min(abs(hcv.x - 0.045), abs(hcv.x - 1.045));
  /* a tight hue window keeps cardboard (~31°) out, so the saturation gate can stay low enough to
     still find the arms behind the fences' polycarbonate */
  float accent = smoothstep(0.26, 0.46, sat) * (1.0 - smoothstep(0.018, 0.034, hueD)) * smoothstep(0.08, 0.22, L);

  float t = pow(smoothstep(0.04, 0.9, L), 1.45);
  vec3 paperS = uPaper;
  vec3 inkS = uInk;
  vec3 tone;
  vec2 px = floor(gl_FragCoord.xy / max(floor(uPx * 1.5 + 0.5), 1.0));

  if (uMode < 0.5) {
    /* ink: marker bands, lifted so the shadows stay drawable */
    float tb = bands(t, uBands);
    tb = mix(0.1, 1.0, tb);
    tone = mix(inkS, paperS, tb);
  } else if (uMode < 1.5) {
    /* dither: three inks, ordered 8×8 */
    float th = bayer8(px);
    float lv = t * 2.0;
    float lo = floor(lv);
    float q = lo + step(th, fract(lv));
    vec3 mid = mix(inkS, paperS, 0.62);
    tone = q < 0.5 ? inkS : q < 1.5 ? mid : paperS;
  } else {
    /* model: flat card greys, no texture */
    float tb = bands(t, uBands);
    tone = mix(inkS, paperS, mix(0.42, 1.0, tb));
  }

  /* ---------------- hatching (world space) ---------------- */
  vec3 dx = dFdx(P);
  vec3 dy = dFdy(P);
  vec3 n = normalize(cross(dx, dy));
  vec3 an = abs(n);
  vec2 q = an.y > max(an.x, an.z) ? P.xz : an.z > an.x ? P.xy : P.zy;
  float foot = max(length(dx), length(dy));
  /* strokes are evaluated outside any per-pixel branch: they use fwidth, which is undefined there */
  float dark = 1.0 - t;
  float h1 = hatch(q, 1.0, foot, 5.0 * uPx, 0.13) * smoothstep(0.26, 0.38, dark);
  float h2 = hatch(q, -1.0, foot, 5.0 * uPx, 0.13) * smoothstep(0.58, 0.72, dark);
  float hp = hatch(q, 1.0, foot, 4.0 * uPx, 0.16);
  float solid = sky ? 0.0 : 1.0;
  tone = mix(tone, inkS, max(h1, h2) * 0.42 * uHatch * solid);

  /* section poché: the slab face on the cut plane gets the classic 45° ground hatch */
  float poche = P.y < -0.05 && an.z > 0.8 ? solid : 0.0;
  tone = mix(tone, mix(paperS, inkS, 0.08 + 0.62 * hp), poche);

  /* ---------------- ink lines ---------------- */
  float line = 0.0;
  if (uLine > 0.0) {
    vec2 o = texelSize * max(uPx * 0.8, 1.0);
    float wc = sky ? 1.0 / cameraFar : invZ(uv);
    float wl = invZ(uv - vec2(o.x, 0.0));
    float wr = invZ(uv + vec2(o.x, 0.0));
    float wd = invZ(uv - vec2(0.0, o.y));
    float wu = invZ(uv + vec2(0.0, o.y));
    float wa = invZ(uv + o);
    float wb = invZ(uv - o);
    float we = invZ(uv + vec2(o.x, -o.y));
    float wf = invZ(uv + vec2(-o.x, o.y));
    float lap = abs(wl + wr - 2.0 * wc) + abs(wd + wu - 2.0 * wc) + 0.5 * (abs(wa + wb - 2.0 * wc) + abs(we + wf - 2.0 * wc));
    float e = lap / wc;
    /* creases are thin and grey, silhouettes are full ink */
    float crease = smoothstep(0.0035, 0.012, e);
    float sil = smoothstep(0.04, 0.12, e);
    line = max(crease * 0.55, sil) * uLine;
  }

  vec3 outS = tone;

  /* accent: the original orange, pulled a little toward the brand signal */
  vec3 acc = mix(cs, uAccent * (0.35 + 0.75 * L), 0.35);
  if (uMode > 0.5 && uMode < 1.5) {
    float th = bayer8(px);
    acc = mix(uAccent * 0.55, uAccent, step(th, smoothstep(0.2, 0.8, L)));
  }
  float a = accent * (1.0 - ghost * 0.9);
  outS = mix(outS, acc, a);

  /* ghosted context: lighter, thinner, no hatch weight */
  outS = mix(outS, paperS, ghost * 0.62);
  line *= 1.0 - ghost * 0.55;

  vec3 lineCol = mix(inkS, acc * 0.45, a);
  outS = mix(outS, lineCol, clamp(line, 0.0, 1.0));

  if (sky) outS = mix(paperS, lineCol, clamp(line, 0.0, 1.0));
  outS = mix(outS, paperS, haze);

  outputColor = vec4(srgb2lin(outS), inputColor.a);
}
`

export class LookEffect extends Effect {
  camera: THREE.Camera | null = null
  constructor() {
    super('LookEffect', fragment, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ['uPaper', new THREE.Uniform(new THREE.Vector3())],
        ['uInk', new THREE.Uniform(new THREE.Vector3())],
        ['uAccent', new THREE.Uniform(new THREE.Vector3())],
        ['uMode', new THREE.Uniform(0)],
        ['uBands', new THREE.Uniform(5)],
        ['uHatch', new THREE.Uniform(1)],
        ['uLine', new THREE.Uniform(1)],
        ['uPx', new THREE.Uniform(1)],
        ['uProjInv', new THREE.Uniform(new THREE.Matrix4())],
        ['uCamWorld', new THREE.Uniform(new THREE.Matrix4())],
        ['uFocus', new THREE.Uniform(new THREE.Vector4(-100, 100, 1, 0))],
        ['uFocusZ', new THREE.Uniform(new THREE.Vector2(-1e3, 1e3))],
        ['uHaze', new THREE.Uniform(new THREE.Vector4(0, 0, 1e5, 2e5))],
      ]),
    })
  }

  setLook(name: Exclude<LookName, 'color'>) {
    const l = LOOKS[name]
    const u = this.uniforms
    const srgb = (hex: string, v: THREE.Vector3) => {
      const c = new THREE.Color(hex)
      // the ramp is mixed in sRGB, so store the raw sRGB triple
      c.convertLinearToSRGB()
      v.set(c.r, c.g, c.b)
    }
    srgb(l.paper, u.get('uPaper')!.value)
    srgb(l.ink, u.get('uInk')!.value)
    srgb(l.accent, u.get('uAccent')!.value)
    u.get('uMode')!.value = l.mode
    u.get('uBands')!.value = l.bands
    u.get('uHatch')!.value = l.hatch
  }

  override update() {
    const cam = this.camera
    if (!cam) return
    this.uniforms.get('uProjInv')!.value.copy(cam.projectionMatrixInverse)
    this.uniforms.get('uCamWorld')!.value.copy(cam.matrixWorld)
  }
}
