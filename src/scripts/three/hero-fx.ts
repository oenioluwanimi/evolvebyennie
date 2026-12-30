/**
 * Hero effects — the layers that give the stage speed and transformation:
 *
 *  - Streaks:   fast comets of light racing along the streamlines (same geometry as the line
 *               field, second shader). Their speed and tail length surge with scroll velocity.
 *  - Warp:      3D speed lines that converge into the "e" (tension) or burst out of it (release).
 *  - Particles: the sculpture's own vertices (shared buffer, ~13k points) scattered from its spine
 *               when the metal dissolves between forms — and drawn back in when it re-forms.
 *  - Cage:      a wireframe of the same tube: rings and longitudes that appear as the metal thins.
 *
 * Everything reads the sculpture's live geometry, so particles and cage follow every morph.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  LineSegments,
  NormalBlending,
  Points,
  ShaderMaterial,
  Vector3,
  type Blending,
} from 'three';
import { RADIAL, SAMPLES } from './forms';

export interface FxLook {
  additive: boolean;
  hot: string;
  palette: [string, string, string];
}

export const fxLooks: Record<'dark' | 'light', FxLook> = {
  dark: { additive: true, hot: '#ffffff', palette: ['#c6c9cf', '#f5f1e8', '#d6b4be'] },
  light: { additive: false, hot: '#651d32', palette: ['#651d32', '#111113', '#a8707f'] },
};

const blendOf = (look: FxLook): Blending => (look.additive ? AdditiveBlending : NormalBlending);

/* ── Streaks: shares the line field's vertex shader and varyings ── */
export const streakFragment = /* glsl */ `
  uniform float uTravel;
  uniform float uRush;
  uniform float uDraw;
  uniform float uAdditive;
  uniform vec3 uHot;
  varying float vT;
  varying float vSeed;
  varying vec3 vColor;
  varying float vAlpha;
  float comet(float t, float rate, float off, float len) {
    float head = fract(uTravel * rate + off);
    float k = head - t;
    k += step(k, 0.0);
    return exp(-k / len);
  }
  void main() {
    if (vT > uDraw * 1.3 - vSeed * 0.3) discard;
    float len = 0.016 + uRush * 0.12;
    float c = comet(vT, 0.19 + vSeed * 0.17, vSeed * 3.7, len)
            + comet(vT, 0.31 + vSeed * 0.11, vSeed * 9.1 + 0.5, len * 0.7) * 0.75
            + comet(vT, 0.12 + vSeed * 0.07, vSeed * 5.3 + 0.25, len * 1.4) * 0.55;
    float ends = smoothstep(0.0, 0.04, vT) * smoothstep(1.0, 0.96, vT);
    float a = c * ends * (0.5 + uRush * 1.5);
    vec3 col = mix(vColor, uHot, clamp(c * 0.7, 0.0, 1.0));
    if (uAdditive > 0.5) gl_FragColor = vec4(col * a, a);
    else gl_FragColor = vec4(col, min(1.0, a * 0.8));
  }
`;

/* ── Warp ── */
const warpVertex = /* glsl */ `
  attribute float aEnd;
  attribute vec3 aDir;
  attribute float aSeed;
  uniform float uWarpT;
  uniform float uWarp;
  uniform float uLen;
  uniform float uSign;
  uniform vec3 uCentre;
  varying float vA;
  void main() {
    float life = fract(uWarpT * (0.3 + aSeed * 0.55) + aSeed * 13.7);
    float d = uSign > 0.0 ? life : 1.0 - life;
    float r0 = 0.35 + d * d * 8.5;
    float len = uLen * (0.3 + d * 1.8);
    float r = max(0.25, r0 - aEnd * len * uSign);
    vec3 p = uCentre + aDir * r;
    vA = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.72, life) * uWarp * (1.0 - aEnd) * (0.5 + aSeed);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const warpFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAdditive;
  varying float vA;
  void main() {
    if (uAdditive > 0.5) gl_FragColor = vec4(uColor * vA, vA);
    else gl_FragColor = vec4(uColor, min(1.0, vA));
  }
`;

/* ── Particles (sculpture vertices) ── */
const particleVertex = /* glsl */ `
  attribute vec3 aSpine;
  attribute vec4 aRand;
  uniform float uDisperse;
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uShock;   // xyz = origin in local space
  uniform float uShockT;
  varying float vA;
  varying float vHue;
  void main() {
    vec3 off = position - aSpine;
    vec3 dir = normalize(off + (aRand.xyz - 0.5) * 0.35 + 1e-4);
    float d = uDisperse * (0.35 + aRand.w * 1.65);
    vec3 drift = vec3(sin(uTime * 0.7 + aRand.x * 40.0), cos(uTime * 0.6 + aRand.y * 40.0), sin(uTime * 0.5 + aRand.z * 40.0)) * 0.18;
    vec3 p = position + dir * d * 0.95 + drift * d;
    float a = d * 1.4 * (aRand.x - 0.5);
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    // Shock: a ring of force from the press point.
    vec3 sd = p - uShock;
    float ring = exp(-pow(length(sd) - uShockT * 3.2, 2.0) / 0.08) * (1.0 - smoothstep(0.0, 1.1, uShockT));
    p += normalize(sd + 1e-4) * ring * 0.45;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + aRand.w * 0.9) / -mv.z;
    vA = clamp(uDisperse * 2.2 + ring * 2.0, 0.0, 1.0) * (0.45 + aRand.y * 0.55);
    vHue = aRand.z;
  }
`;
const particleFragment = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uC;
  uniform float uAdditive;
  varying float vA;
  varying float vHue;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float m = smoothstep(0.5, 0.1, length(q));
    vec3 col = vHue < 0.55 ? uA : vHue < 0.85 ? uB : uC;
    float a = vA * m;
    if (a < 0.003) discard;
    if (uAdditive > 0.5) gl_FragColor = vec4(col * a, a);
    else gl_FragColor = vec4(col, a);
  }
`;

/* ── Cage ── */
const cageVertex = /* glsl */ `
  attribute vec3 aSpine;
  uniform float uWire;
  uniform float uTime;
  varying float vGlow;
  void main() {
    vec3 off = position - aSpine;
    vec3 p = aSpine + off * (1.0 + uWire * 0.55);
    vGlow = 0.55 + 0.45 * sin(aSpine.x * 6.0 + aSpine.y * 4.0 - uTime * 3.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const cageFragment = /* glsl */ `
  uniform float uWire;
  uniform vec3 uColor;
  uniform float uAdditive;
  varying float vGlow;
  void main() {
    float a = uWire * vGlow * 0.85;
    if (a < 0.003) discard;
    if (uAdditive > 0.5) gl_FragColor = vec4(uColor * a, a);
    else gl_FragColor = vec4(uColor, a);
  }
`;

export function createWarp(count = 300) {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 2 * 3);
  const end = new Float32Array(count * 2);
  const dir = new Float32Array(count * 2 * 3);
  const seed = new Float32Array(count * 2);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    // Directions spread around the "e", leaning towards the viewer for perspective.
    const th = Math.random() * Math.PI * 2;
    const z = 0.15 + Math.random() * 0.65;
    v.set(Math.cos(th), Math.sin(th) * 0.8, z).normalize();
    const s = Math.random();
    for (let e = 0; e < 2; e++) {
      const k = i * 2 + e;
      end[k] = e;
      dir.set([v.x, v.y, v.z], k * 3);
      seed[k] = s;
    }
  }
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('aEnd', new BufferAttribute(end, 1));
  geo.setAttribute('aDir', new BufferAttribute(dir, 3));
  geo.setAttribute('aSeed', new BufferAttribute(seed, 1));
  const uniforms = {
    uWarpT: { value: 0 },
    uWarp: { value: 0 },
    uLen: { value: 1.2 },
    uSign: { value: -1 },
    uCentre: { value: new Vector3() },
    uColor: { value: new Color('#f5f1e8') },
    uAdditive: { value: 1 },
  };
  const mat = new ShaderMaterial({ vertexShader: warpVertex, fragmentShader: warpFragment, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const mesh = new LineSegments(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms, mat, geo };
}

export function createParticles(tube: BufferGeometry) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', tube.getAttribute('position'));
  geo.setAttribute('aSpine', tube.getAttribute('aSpine'));
  const n = (tube.getAttribute('position') as BufferAttribute).count;
  const rand = new Float32Array(n * 4);
  for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
  geo.setAttribute('aRand', new BufferAttribute(rand, 4));
  const uniforms = {
    uDisperse: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 22 },
    uShock: { value: new Vector3(99, 99, 99) },
    uShockT: { value: 9 },
    uA: { value: new Color() },
    uB: { value: new Color() },
    uC: { value: new Color() },
    uAdditive: { value: 1 },
  };
  const mat = new ShaderMaterial({ vertexShader: particleVertex, fragmentShader: particleFragment, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const mesh = new Points(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms, mat, geo };
}

export function createCage(tube: BufferGeometry) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', tube.getAttribute('position'));
  geo.setAttribute('aSpine', tube.getAttribute('aSpine'));
  const idx: number[] = [];
  const at = (i: number, j: number) => i * (RADIAL + 1) + j;
  for (let i = 0; i < SAMPLES; i += 9) for (let j = 0; j < RADIAL; j++) idx.push(at(i, j), at(i, j + 1));
  for (let j = 0; j < RADIAL; j += 6) for (let i = 0; i < SAMPLES - 1; i++) idx.push(at(i, j), at(i + 1, j));
  geo.setIndex(idx);
  const uniforms = { uWire: { value: 0 }, uTime: { value: 0 }, uColor: { value: new Color() }, uAdditive: { value: 1 } };
  const mat = new ShaderMaterial({ vertexShader: cageVertex, fragmentShader: cageFragment, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const mesh = new LineSegments(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms, mat, geo };
}

/** Apply a theme to all effect materials at once. */
export function applyFxLook(
  look: FxLook,
  parts: { warp: ReturnType<typeof createWarp>; particles: ReturnType<typeof createParticles>; cage: ReturnType<typeof createCage>; streaks: ShaderMaterial },
) {
  const add = look.additive ? 1 : 0;
  for (const m of [parts.warp.mat, parts.particles.mat, parts.cage.mat, parts.streaks]) {
    m.blending = blendOf(look);
    m.needsUpdate = true;
  }
  parts.warp.uniforms.uAdditive.value = add;
  parts.warp.uniforms.uColor.value.set(look.palette[1]);
  parts.particles.uniforms.uAdditive.value = add;
  parts.particles.uniforms.uA.value.set(look.palette[0]);
  parts.particles.uniforms.uB.value.set(look.palette[1]);
  parts.particles.uniforms.uC.value.set(look.palette[2]);
  parts.cage.uniforms.uAdditive.value = add;
  parts.cage.uniforms.uColor.value.set(look.palette[0]);
  (parts.streaks.uniforms.uAdditive as { value: number }).value = add;
  (parts.streaks.uniforms.uHot as { value: Color }).value.set(look.hot);
}
