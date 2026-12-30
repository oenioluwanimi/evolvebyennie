/**
 * The homepage hero stage. One WebGL scene, three layers that belong to each other:
 *
 *  1. The signature sculpture — the monogram "e" in liquid chrome. One stroke of metal tells
 *     the studio's story: the e (identity) becomes a cube (structure), a heart (empathy) and a
 *     butterfly (metamorphosis), then returns to the e (see forms.ts). Its surface ripples more
 *     as the cursor approaches.
 *  2. The current — hairline streamlines of flow parting around the sculpture, three tilted
 *     orbits with travelling highlights, all pushed aside by the cursor on a spring. As the
 *     hero scrolls away, every line is drawn into a slow spiral around the "e".
 *  3. A glass prism — a refractive bar drifting in front of the sculpture, so the metal is
 *     seen bending through it (physical transmission with slight dispersion).
 *
 * Opening, two versions:
 *  - full (first homepage visit in a session): a ~2.6 s film. The e condenses from particles at
 *    the centre of the frame in low light while the camera drifts in; light sweeps its chrome;
 *    the speed lines surge and race; then the e spins as it travels to its place on the right,
 *    the field draws itself around it, the glass arrives and the speed settles. It runs on the
 *    wall clock (so it ends on time even on a slow device), reports beats to the page (which
 *    assembles the hero's text on cue) and can be skipped at any moment.
 *  - short: the original entrance. The lines draw on, the metal pours in and settles, the glass
 *    slides in.
 *
 * Budget: one draw call for all lines, DPR capped, renders only on screen and in a visible
 * tab, adaptive quality (drops resolution, then the glass) and full disposal.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FLOW_LEVELS, streamline } from '@/lib/art/flow';
import { blendForms, createForms, createTubeGeometry, flap, writeTube, SAMPLES, type Form, type FormName } from './forms';
import type { GpuTier } from './capability';
import { warmUp } from './warm';
import { studioScene } from './studio';
import { applyFxLook, createCage, createParticles, createWarp, fxLooks, streakFragment } from './hero-fx';
import { velocity } from '../velocity';

type Theme = 'dark' | 'light';
export type IntroBeat = 'assemble' | 'settled' | 'slow';

export interface HeroSceneOptions {
  canvas: HTMLCanvasElement;
  theme: Theme;
  /** 0..1 — how far the hero has scrolled away. */
  getProgress: () => number;
  /** Fired with the form now being shown, for the caption. */
  onForm?: (form: FormName) => void;
  onReady?: () => void;
  /** 'full' plays the cinematic opening; 'short' (default) the original entrance. */
  intro?: 'full' | 'short';
  /** Beats of the full opening: when the page should assemble, when it has settled, or that
   *  the device is too slow for it (the page then finishes the entrance itself). */
  onBeat?: (beat: IntroBeat) => void;
  tier?: GpuTier;
}

const looks = {
  dark: {
    metal: '#e4e6ea', roughness: 0.12, iridescence: 0.3, exposure: 1,
    lights: ['#f5f1e8', '#d6b4be'],
    lines: { blend: 'add', colors: ['#c6c9cf', '#f5f1e8', '#d6b4be'], alpha: [0.5, 0.32, 0.62] },
    glass: '#f3e6ea',
    atmos: { bg: '#111113', glow: '#651d32', glowAlpha: 0.36, lift: '#c6c9cf', liftAlpha: 0.07 },
  },
  light: {
    metal: '#8a2846', roughness: 0.1, iridescence: 0.25, exposure: 1.1,
    lights: ['#ffffff', '#d6b4be'],
    lines: { blend: 'normal', colors: ['#651d32', '#111113', '#a8707f'], alpha: [0.3, 0.16, 0.36] },
    glass: '#ffffff',
    atmos: { bg: '#f5f1e8', glow: '#651d32', glowAlpha: 0.16, lift: '#c6c9cf', liftAlpha: 0.04 },
  },
} as const;

/*
 * Atmosphere — the hero's burgundy light, painted inside the scene rather than behind a
 * transparent canvas. That way the glass refracts the real backdrop (three.js clears the
 * transmission buffer to white when the canvas is transparent).
 */
const atmosVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const atmosFragment = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uGlow;
  uniform vec3 uLift;
  uniform float uGlowA;
  uniform float uLiftA;
  uniform float uAspect;
  uniform float uTime;
  uniform float uIn;
  uniform vec2 uFocus;
  varying vec2 vUv;
  float pool(vec2 uv, vec2 c, vec2 r) { vec2 d = (uv - c) / r; return 1.0 - smoothstep(0.0, 1.0, length(d)); }
  void main() {
    vec2 uv = vUv;
    float breathe = 1.0 + sin(uTime * 0.45) * 0.04;
    vec3 col = uBg;
    col = mix(col, uGlow, uGlowA * uIn * pool(uv, uFocus, vec2(0.36, 0.5) * breathe));
    col = mix(col, uGlow, uGlowA * 0.65 * uIn * pool(uv, vec2(0.96, 0.0), vec2(0.6, 0.55)));
    col = mix(col, uLift, uLiftA * pool(uv, vec2(0.04, 1.0), vec2(0.5, 0.6)));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/* ── Line field shader ── */
const lineVertex = /* glsl */ `
  attribute vec3 aSpiral;
  attribute float aT;
  attribute float aSeed;
  attribute vec3 aColor;
  attribute float aAlpha;
  uniform float uTime;
  uniform float uSpiral;
  uniform vec2 uPointer;
  uniform vec2 uVel;
  uniform float uPower;
  uniform vec3 uCentre;
  uniform float uRush;
  uniform vec2 uShockO;
  uniform float uShockT;
  varying float vT;
  varying float vSeed;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // The current breathes: slow, out-of-phase undulation per line.
    p.y += sin(p.x * 0.7 + uTime * 0.32 + aSeed * 6.283) * (0.05 + uRush * 0.12);
    p.z += sin(p.x * 0.45 - uTime * 0.22 + aSeed * 3.1) * 0.16;

    // Scroll: each line is drawn into the spiral, staggered so the change ripples through.
    float s = clamp(uSpiral * 1.45 - aSeed * 0.45, 0.0, 1.0);
    s = s * s * (3.0 - 2.0 * s);
    vec3 sp = aSpiral - uCentre;
    float a = uTime * 0.08 + uSpiral * 1.4;
    sp.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * sp.xy;
    p = mix(p, sp + uCentre, s);

    // Cursor field: lines part around the pointer and are dragged by its wake.
    vec2 d = p.xy - uPointer;
    float f = exp(-dot(d, d) / 0.6);
    p.xy += normalize(d + 1e-4) * f * 0.38 * uPower + uVel * f * 0.9;
    p.z += f * 0.35 * uPower;

    // Press: a shock ring travels outwards through the field.
    vec2 sd = p.xy - uShockO;
    float ring = exp(-pow(length(sd) - uShockT * 5.5, 2.0) / 0.12) * (1.0 - smoothstep(0.0, 1.4, uShockT));
    p.xy += normalize(sd + 1e-4) * ring * 0.42;
    p.z += ring * 0.5;

    vT = aT; vSeed = aSeed; vColor = aColor; vAlpha = aAlpha * (1.0 - s * 0.25);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const lineFragment = /* glsl */ `
  uniform float uTime;
  uniform float uDraw;
  uniform float uAdditive;
  varying float vT;
  varying float vSeed;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // Draw-on: each line is revealed along its length, slightly staggered.
    float reveal = uDraw * 1.3 - vSeed * 0.3;
    if (vT > reveal) discard;
    float ends = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.94, vT);
    // A travelling highlight with a soft tail, like light running along a wire.
    float head = fract(uTime * (0.028 + vSeed * 0.03) + vSeed * 7.13);
    float k = head - vT;
    k += step(k, 0.0);
    float comet = exp(-k * 26.0);
    float tip = smoothstep(reveal, reveal - 0.04, vT);
    float alpha = vAlpha * ends * (0.62 + comet * 2.4) * tip;
    if (uAdditive > 0.5) gl_FragColor = vec4(vColor * alpha, alpha);
    else gl_FragColor = vec4(vColor, min(1.0, alpha));
  }
`;

export function createHeroScene({ canvas, theme, getProgress, onForm, onReady, intro: introMode = 'short', onBeat, tier = 'high' }: HeroSceneOptions) {
  const small = window.matchMedia('(max-width: 760px)').matches;
  const low = tier === 'low';
  // Lighter on modest hardware: a lower resolution ceiling, and no refractive glass (the
  // transmission pass renders the whole scene a second time).
  let dprCap = low ? 1.25 : small ? 1.5 : 1.75;
  // Opaque canvas: the atmosphere is part of the scene (see atmosFragment).
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCap));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.transmissionResolutionScale = 0.75;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const HH = 10 * Math.tan((15 * Math.PI) / 180); // visible half-height at z = 0

  /* Environment */
  const pmrem = new PMREMGenerator(renderer);
  let envTexture: Texture | null = null;
  const buildEnvironment = (t: Theme) => {
    const studio = studioScene(t);
    const next = pmrem.fromScene(studio, 0.04).texture;
    studio.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as MeshBasicMaterial).dispose();
      }
    });
    envTexture?.dispose();
    envTexture = next;
    scene.environment = next;
  };

  /* Sculpture */
  const forms = createForms();
  const work: Form = { points: new Float32Array(SAMPLES * 3), thick: 1, aspect: 1, twist: 0, taper: [0, 0] };
  // The butterfly's wings beat: its points are re-posed into this buffer every frame it shows.
  const flatButterfly = forms.butterfly.points;
  const posedButterfly: Form = { ...forms.butterfly, points: new Float32Array(flatButterfly) };
  const formOf = (name: FormName) => (name === 'butterfly' ? posedButterfly : forms[name]);
  const tubeGeo = createTubeGeometry();
  writeTube(tubeGeo, forms.letter);
  const metal = new MeshPhysicalMaterial({
    metalness: 1,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    iridescence: 0.5,
    iridescenceIOR: 1.6,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 620,
    envMapIntensity: 1.35,
    side: DoubleSide,
  });
  const metalUniforms = { uTime: { value: 0 }, uFlow: { value: 6 }, uThin: { value: 1 } };
  metal.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = metalUniforms.uTime;
    shader.uniforms.uFlow = metalUniforms.uFlow;
    shader.uniforms.uThin = metalUniforms.uThin;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uFlow;\nuniform float uThin;\nattribute vec3 aSpine;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      transformed = mix(transformed, aSpine, uThin);
      float w = sin(transformed.x * 2.6 + uTime * 0.9) * 0.035 + sin(transformed.y * 3.4 - uTime * 1.2) * 0.03 + sin(transformed.z * 4.0 + uTime * 0.7) * 0.02;
      transformed += objectNormal * w * uFlow;`,
    );
  };
  const sculpture = new Mesh(tubeGeo, metal);
  sculpture.frustumCulled = false;
  const sculptGroup = new Group();
  sculptGroup.add(sculpture);
  const stage = new Group();
  stage.add(sculptGroup);
  scene.add(stage);

  // Transformation layers that live on the sculpture's own geometry.
  const particles = createParticles(tubeGeo);
  const cage = createCage(tubeGeo);
  sculptGroup.add(particles.mesh, cage.mesh);
  const warp = createWarp(small || low ? 160 : 320);
  scene.add(warp.mesh);

  const lightA = new PointLight(0xffffff, 18, 30);
  lightA.position.set(-3.5, 2.5, 3.5);
  const lightB = new PointLight(0xffffff, 20, 30);
  lightB.position.set(3.8, -2.2, 2.4);
  scene.add(lightA, lightB);

  /* Glass prism — skipped on small screens, where it would crowd the composition and the GPU. */
  let glassOn = !small && !low;
  const glassGeo = new RoundedBoxGeometry(0.44, 2.9, 0.34, 6, 0.12);
  const glass = new MeshPhysicalMaterial({
    metalness: 0,
    roughness: 0.05,
    transmission: 1,
    thickness: 0.9,
    ior: 1.48,
    dispersion: 3,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
    specularIntensity: 1,
  });
  const prism = new Mesh(glassGeo, glass);
  prism.visible = glassOn;
  stage.add(prism);

  /* Atmosphere plane, fixed to the camera and sized to fill the frame. */
  const atmosUniforms = {
    uBg: { value: new Color() },
    uGlow: { value: new Color() },
    uLift: { value: new Color() },
    uGlowA: { value: 0.4 },
    uLiftA: { value: 0.05 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uIn: { value: 1 }, // the CSS layer beneath already brought the light in
    uFocus: { value: new Vector2(0.7, 0.54) },
  };
  const atmosGeo = new PlaneGeometry(1, 1);
  const atmosMat = new ShaderMaterial({ vertexShader: atmosVertex, fragmentShader: atmosFragment, uniforms: atmosUniforms, depthWrite: false });
  const atmos = new Mesh(atmosGeo, atmosMat);
  atmos.position.z = -40;
  atmos.renderOrder = -1;
  atmos.frustumCulled = false;
  camera.add(atmos);
  scene.add(camera);

  /* Line field */
  const lineGeo = new BufferGeometry();
  const lineUniforms = {
    uTime: { value: 0 },
    uSpiral: { value: 0 },
    uDraw: { value: 0 },
    uAdditive: { value: 1 },
    uPointer: { value: new Vector2(99, 99) },
    uVel: { value: new Vector2() },
    uPower: { value: 0.3 },
    uCentre: { value: new Vector3() },
    uRush: { value: 0 },
    uShockO: { value: new Vector2(99, 99) },
    uShockT: { value: 9 },
  };
  const lineMat = new ShaderMaterial({ vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: lineUniforms, depthWrite: false });
  const lines = new LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  scene.add(lines);

  // Streaks: a second pass over the same geometry — only the racing light, no wire.
  const streakUniforms = { ...lineUniforms, uTravel: { value: 0 }, uHot: { value: new Color('#ffffff') } };
  const streakMat = new ShaderMaterial({ vertexShader: lineVertex, fragmentShader: streakFragment, uniforms: streakUniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const streaks = new LineSegments(lineGeo, streakMat);
  streaks.frustumCulled = false;
  streaks.renderOrder = 2;
  scene.add(streaks);

  let lineLook: (typeof looks)[Theme]['lines'] = looks[theme].lines;
  let layoutState = { cx: 0, cy: 0, scale: 1, wh: 1 };
  let introFrom = { x: 0, y: 0, s: 1 };
  let baseIridescence: number = looks[theme].iridescence;

  const buildLines = () => {
    const { cx, cy, scale, wh } = layoutState;
    const R0 = scale * 1.38;
    const strands: { pts: [number, number, number][]; color: number }[] = [];
    // Streamlines across the whole stage, parting around the sculpture.
    FLOW_LEVELS.forEach((level, k) => {
      const pts = streamline(level * R0, R0, -wh - 0.6 - cx, wh + 0.6 - cx, 200);
      strands.push({ pts: pts.map(([x, y]) => [x + cx, y + cy, 0]), color: k % 3 === 1 ? 2 : k % 3 === 2 ? 1 : 0 });
    });
    // Three tilted orbits around the sculpture.
    [
      [1.18, 0.34, 0.5, 0.2],
      [1.42, 0.3, -0.62, 1.4],
      [1.7, 0.22, 0.28, 2.6],
    ].forEach(([a, b, tilt, phase], k) => {
      const pts: [number, number, number][] = [];
      const n = 220;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2 + phase!;
        const x = Math.cos(t) * a! * R0;
        const y = Math.sin(t) * b! * R0;
        const z = Math.sin(t) * a! * R0 * 0.55;
        const ct = Math.cos(tilt!);
        const st = Math.sin(tilt!);
        pts.push([cx + x * ct - y * st, cy + x * st + y * ct, z]);
      }
      strands.push({ pts, color: k === 1 ? 2 : 0 });
    });

    const K = strands.length;
    let verts = 0;
    let segs = 0;
    for (const s of strands) {
      verts += s.pts.length;
      segs += s.pts.length - 1;
    }
    const position = new Float32Array(verts * 3);
    const spiral = new Float32Array(verts * 3);
    const aT = new Float32Array(verts);
    const aSeed = new Float32Array(verts);
    const aColor = new Float32Array(verts * 3);
    const aAlpha = new Float32Array(verts);
    const index = new Uint32Array(segs * 2);
    const palette = lineLook.colors.map((c) => new Color(c));
    let v = 0;
    let e = 0;
    strands.forEach((s, k) => {
      const seed = ((k * 0.618034) % 1 + 1) % 1;
      const arm = (k / K) * Math.PI * 2;
      const col = palette[s.color]!;
      const n = s.pts.length;
      s.pts.forEach(([x, y, z], i) => {
        const t = i / (n - 1);
        position.set([x, y, z], v * 3);
        // Logarithmic spiral arm, wound from the outside in towards the sculpture.
        const r = R0 * (0.62 + 2.7 * Math.exp(-2.1 * t)) * (wh > 3 ? 1 : 0.8);
        const th = arm + t * 4.4;
        spiral.set([cx + Math.cos(th) * r, cy + Math.sin(th) * r * 0.78, (t - 0.5) * -0.8], v * 3);
        aT[v] = t;
        aSeed[v] = seed;
        aColor.set([col.r, col.g, col.b], v * 3);
        aAlpha[v] = lineLook.alpha[s.color]!;
        if (i < n - 1) {
          index[e++] = v;
          index[e++] = v + 1;
        }
        v++;
      });
    });
    lineGeo.setAttribute('position', new BufferAttribute(position, 3));
    lineGeo.setAttribute('aSpiral', new BufferAttribute(spiral, 3));
    lineGeo.setAttribute('aT', new BufferAttribute(aT, 1));
    lineGeo.setAttribute('aSeed', new BufferAttribute(aSeed, 1));
    lineGeo.setAttribute('aColor', new BufferAttribute(aColor, 3));
    lineGeo.setAttribute('aAlpha', new BufferAttribute(aAlpha, 1));
    lineGeo.setIndex(new BufferAttribute(index, 1));
    lineUniforms.uCentre.value.set(cx, cy, 0);
  };

  /* Theme */
  let currentTheme: Theme = theme;
  const applyTheme = (t: Theme) => {
    currentTheme = t;
    const look = looks[t];
    buildEnvironment(t);
    metal.color.set(look.metal);
    metal.roughness = look.roughness;
    metal.iridescence = look.iridescence;
    baseIridescence = look.iridescence;
    lightA.color.set(look.lights[0]);
    lightB.color.set(look.lights[1]);
    glass.attenuationColor.set(look.glass);
    renderer.toneMappingExposure = look.exposure;
    renderer.setClearColor(look.atmos.bg, 1);
    atmosUniforms.uBg.value.set(look.atmos.bg);
    atmosUniforms.uGlow.value.set(look.atmos.glow);
    atmosUniforms.uLift.value.set(look.atmos.lift);
    atmosUniforms.uGlowA.value = look.atmos.glowAlpha;
    atmosUniforms.uLiftA.value = look.atmos.liftAlpha;
    lineLook = look.lines;
    const additive = look.lines.blend === 'add';
    lineMat.blending = additive ? AdditiveBlending : NormalBlending;
    // Additive lines can stay in the opaque pass, so the glass refracts them too.
    lineMat.transparent = !additive;
    lineUniforms.uAdditive.value = additive ? 1 : 0;
    lineMat.needsUpdate = true;
    applyFxLook(fxLooks[t], { warp, particles, cage, streaks: streakMat });
    buildLines();
  };

  /* Layout: the sculpture sits right of centre on wide screens, above the headline on tall ones. */
  const layout = () => {
    const aspect = camera.aspect;
    const wh = HH * aspect;
    let cx: number;
    let cy: number;
    let scale: number;
    if (aspect < 0.85) {
      scale = Math.min(wh * 0.5, HH * 0.27);
      cx = wh * 0.12;
      cy = HH * 0.4;
    } else {
      scale = HH * Math.min(0.4, 0.26 * aspect);
      cx = Math.min(wh * 0.36, wh - scale * 1.9);
      cy = HH * 0.06;
    }
    layoutState = { cx, cy, scale, wh };
    // Where the full opening starts: the centre of the frame (a little high on portrait screens).
    introFrom = { x: 0, y: aspect < 0.85 ? HH * 0.12 : HH * 0.02, s: aspect < 0.85 ? scale * 1.05 : scale * 1.08 };
    // Atmosphere fills the frame at its depth; the glow pools behind the sculpture.
    const ah = 2 * 50 * Math.tan((15 * Math.PI) / 180);
    atmos.scale.set(ah * aspect, ah, 1);
    atmosUniforms.uFocus.value.set(0.5 + cx / (2 * wh), 0.5 + cy / (2 * HH));
    stage.position.set(cx, cy, 0);
    stage.scale.setScalar(scale);
    warp.uniforms.uCentre.value.set(cx, cy, 0);
    warp.uniforms.uLen.value = scale * 1.1;
    particles.uniforms.uSize.value = 26 * renderer.getPixelRatio() * (small ? 0.8 : 1);
    buildLines();
  };

  applyTheme(theme);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layout();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  /* Pointer: a damped spring in world space, with velocity feeding the wake. */
  const ptr = { x: 99, y: 99, vx: 0, vy: 0, tx: 99, ty: 99, nx: 0, ny: 0, near: 0, tnear: 0, energy: 0 };
  let pointerSeen = false;
  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    ptr.nx = nx;
    ptr.ny = ny;
    ptr.tx = nx * HH * camera.aspect;
    ptr.ty = ny * HH;
    if (!pointerSeen) {
      pointerSeen = true;
      ptr.x = ptr.tx;
      ptr.y = ptr.ty;
    }
    const dx = ptr.tx - layoutState.cx;
    const dy = ptr.ty - layoutState.cy;
    ptr.tnear = Math.max(0, 1 - Math.hypot(dx, dy) / (layoutState.scale * 2.4));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  /* Press: a shockwave through the field, a burst from the metal and a release of speed lines. */
  let shockT = 9;
  let burst = 0;
  const local = new Vector3();
  const onPress = (e: PointerEvent) => {
    if ((e.target as Element | null)?.closest('a, button, input, textarea, select, label')) return;
    onPointer(e);
    shockT = 0;
    burst = 1;
    lineUniforms.uShockO.value.set(ptr.tx, ptr.ty);
    local.set(ptr.tx, ptr.ty, 0);
    sculptGroup.worldToLocal(local);
    particles.uniforms.uShock.value.copy(local);
  };
  const pressTarget = canvas.closest('section') ?? canvas;
  pressTarget.addEventListener('pointerdown', onPress as EventListener);
  const onEgg = () => {
    shockT = 0;
    burst = 1.6;
    lineUniforms.uShockO.value.set(layoutState.cx, layoutState.cy);
    particles.uniforms.uShock.value.set(0, 0, 0);
  };
  window.addEventListener('evolve:egg', onEgg);

  /* Morph cycle — the brand story, told by one material */
  const cycle: { form: FormName; hold: number }[] = [
    { form: 'letter', hold: 7 },
    { form: 'cube', hold: 3.8 },
    { form: 'heart', hold: 3.8 },
    { form: 'butterfly', hold: 5.2 },
  ];
  // Each change of form passes through a state of matter that suits it:
  //  e → cube         the metal thins into a wire cage, as if engineered (structure)
  //  cube → heart     it melts into particles and gathers warm (empathy)
  //  heart → butterfly it draws down to a fine thread, a cocoon, before the wings open
  //  butterfly → e    it implodes, speed lines rushing into the core, and the e is back
  const MORPH = 3.6;
  const passes = [
    { particles: 0.3, wire: 1, inward: 0 },
    { particles: 1, wire: 0.2, inward: 0 },
    { particles: 0.55, wire: 0.75, inward: 0 },
    { particles: 0.8, wire: 0.15, inward: 1 },
  ];
  // How present the butterfly is (0..1): drives the wing beat and a touch more iridescence.
  let wings = 0;
  let rush = 0;
  let travel = 0;
  let warpT = 0;
  let step = 0;
  let phaseTime = 0;
  let morphing = false;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /* Full opening: a wall-clock timeline, so it lasts the same on every device. */
  const full = introMode === 'full';
  let introStart = -1;
  let introSkipped = !full;
  let assembled = !full;
  let settled = !full;
  let departed = false;
  let introFrames = 0;
  let introSlowMs = 0;
  const beat = (b: IntroBeat) => onBeat?.(b);
  const skipIntro = () => {
    if (introSkipped) return;
    introSkipped = true;
    if (!assembled) {
      assembled = true;
      beat('assemble');
    }
    if (!settled) {
      settled = true;
      beat('settled');
    }
  };
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /* Loop */
  let visible = true;
  let raf = 0;
  let last = performance.now();
  let elapsed = 0;
  let frames = 0;
  let slow = 0;
  let readyFired = false;
  let turn = 0;
  // Frames start once the shaders are compiled (see warm.ts); the opening's clock starts with them.
  let compiled = false;
  let disposed = false;

  const io = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible && compiled && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(canvas);

  function frame(now: number) {
    raf = 0;
    if (!visible || document.hidden) return;
    const frameMs = now - last;
    const dt = Math.min(0.05, frameMs / 1000);
    last = now;
    elapsed += dt;

    // Adaptive quality: drop resolution first, then the glass, if frames stay slow.
    frames++;
    if (dt > 0.026) slow++;
    if (frames % 120 === 0) {
      if (slow > 60) {
        if (dprCap > 1) {
          dprCap = 1;
          renderer.setPixelRatio(1);
          resize();
        } else if (glassOn) {
          glassOn = false;
          prism.visible = false;
        }
      }
      slow = 0;
    }

    // Opening sequence
    if (introStart < 0) introStart = now;
    const clock = introSkipped ? 99 : (now - introStart) / 1000;
    const intro = (t0: number, len: number) => Math.min(1, Math.max(0, ((full ? clock : elapsed) - t0) / len));
    // Full: the field draws itself as the e arrives at its place. Short: the original timings.
    const draw = 1 - Math.pow(1 - (full ? intro(1.2, 1.5) : intro(0.05, 2.6)), 3);
    const pour = full ? intro(0.05, 1.35) : intro(0.35, 2.4);
    const pourEase = 1 - Math.pow(1 - pour, 4);
    const slide = 1 - Math.pow(1 - (full ? intro(1.9, 1.5) : intro(0.9, 2.2)), 4);
    lineUniforms.uDraw.value = draw;
    atmosUniforms.uTime.value = elapsed;

    // Full opening: energy builds, surges, then the e travels to its place.
    const build = full ? smooth(intro(0.3, 1.0)) : 1;
    const surge = full ? build * (1 - smooth(intro(1.55, 1.25))) : 0;
    const travelK = full ? easeInOut(intro(1.25, 1.15)) : 1;
    const lightUp = full ? smooth(intro(0, 1.6)) : 1;
    if (full && !introSkipped) {
      introFrames++;
      // Too slow for film: once shaders have warmed up (they compile lazily as layers first
      // appear), judge a window of frames; under ~12 fps the page finishes the entrance itself.
      if (introFrames > 8 && introFrames <= 28) introSlowMs += frameMs;
      if (introFrames === 28) {
        if (import.meta.env.DEV) console.info(`[hero] opening at ${(1000 / (introSlowMs / 20)).toFixed(0)} fps`);
        if (introSlowMs / 20 > 84) {
          beat('slow');
          skipIntro();
        }
      }
      if (!assembled && clock >= 1.2) {
        assembled = true;
        beat('assemble');
      }
      if (!departed && clock >= 1.25) {
        departed = true;
        burst = Math.max(burst, 0.75);
      }
      if (!settled && clock >= 2.6) {
        settled = true;
        beat('settled');
      }
    }

    // Pointer spring
    ptr.vx = (ptr.vx + (ptr.tx - ptr.x) * 0.07) * 0.8;
    ptr.vy = (ptr.vy + (ptr.ty - ptr.y) * 0.07) * 0.8;
    ptr.x += ptr.vx;
    ptr.y += ptr.vy;
    const speed = Math.hypot(ptr.vx, ptr.vy);
    ptr.energy += (Math.min(1, speed * 6) - ptr.energy) * 0.06;
    lineUniforms.uPointer.value.set(ptr.x, ptr.y);
    lineUniforms.uVel.value.set(ptr.vx, ptr.vy);
    lineUniforms.uPower.value = 0.35 + ptr.energy * 0.9;
    ptr.near += (ptr.tnear - ptr.near) * 0.06;

    // Scroll
    const progress = Math.min(1, Math.max(0, getProgress()));
    turn += (progress - turn) * 0.08;
    lineUniforms.uSpiral.value = turn;

    // Morph
    phaseTime += dt;
    const cur = cycle[step % cycle.length]!;
    const nxt = cycle[(step + 1) % cycle.length]!;
    // Wings: present while the butterfly holds, opening as it forms and folding as it leaves.
    const wingTarget = cur.form === 'butterfly' ? 1 : nxt.form === 'butterfly' && morphing ? Math.min(1, phaseTime / MORPH) : 0;
    wings += (wingTarget - wings) * 0.08;
    if (wings > 0.002) {
      // A slow, unhurried beat with a quicker downstroke, as real wings have.
      const ph = elapsed * 2.1;
      const stroke = Math.sin(ph) + 0.25 * Math.sin(ph * 2);
      flap(flatButterfly, 0.2 + 0.42 * stroke * wings, posedButterfly.points);
      if (!morphing && cur.form === 'butterfly') writeTube(tubeGeo, posedButterfly);
    }
    metal.iridescence = baseIridescence + (0.85 - baseIridescence) * wings;
    if (!morphing && phaseTime > cur.hold && pour >= 1) {
      morphing = true;
      phaseTime = 0;
      onForm?.(nxt.form);
    }
    let peak = 0;
    const pass = passes[step % passes.length]!;
    if (morphing) {
      const m = Math.min(1, phaseTime / MORPH);
      // Dissolve, change shape while dissolved, then re-form.
      const sm = (a: number, b: number, x: number) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      peak = sm(0, 0.32, m) * (1 - sm(0.68, 1, m));
      writeTube(tubeGeo, blendForms(formOf(cur.form), formOf(nxt.form), ease(Math.min(1, Math.max(0, (m - 0.18) / 0.64))), work));
      if (m >= 1) {
        morphing = false;
        phaseTime = 0;
        step++;
      }
    }
    const morphPulse = peak;

    // Speed: scroll velocity (and a press) drive the streaks and the warp.
    rush += (Math.max(Math.min(1, velocity.energy() * 1.3), surge) - rush) * 0.12;
    burst *= 0.955;
    shockT += dt;
    travel += dt * (1.5 + rush * 7 + burst * 4 + surge * 6);
    streakUniforms.uTravel.value = travel;
    lineUniforms.uRush.value = rush;
    lineUniforms.uShockT.value = shockT;
    particles.uniforms.uShockT.value = shockT;

    // Opening: speed lines converge into the core while particles assemble into the metal.
    const assemble = 1 - pourEase;
    // Short entrance: speed lines converge as the metal pours in. Full: they burst outwards.
    const opening = full ? 0 : 1 - intro(0.2, 2.4);
    const implode = morphing ? peak * pass.inward : 0;
    const inward = Math.max(opening, implode);
    const outward = Math.max(rush, burst, surge * 1.15);
    warp.uniforms.uSign.value = inward > outward ? -1 : 1;
    warp.uniforms.uWarp.value = Math.max(inward * 0.9, outward) * (currentTheme === 'light' ? 0.6 : 1);
    warpT += dt * (inward > outward ? 0.9 : 0.6 + outward * 1.4 + surge * 2.6);
    warp.uniforms.uWarpT.value = warpT;

    metalUniforms.uThin.value = Math.max(assemble, peak * 0.94);
    particles.uniforms.uDisperse.value = Math.max(assemble * 1.4, peak * pass.particles, burst * 0.35);
    particles.uniforms.uTime.value = elapsed;
    cage.uniforms.uWire.value = Math.max(peak * pass.wire, assemble * 0.25);
    cage.uniforms.uTime.value = elapsed;

    // Liquid surface: molten on arrival, livelier near the cursor and mid-morph.
    metalUniforms.uTime.value = elapsed;
    metalUniforms.uFlow.value = 1 + (1 - pourEase) * 5 + ptr.near * 2.2 + morphPulse * 1.4;
    lineUniforms.uTime.value = elapsed;

    const s = 0.72 + 0.28 * pourEase;
    sculptGroup.scale.setScalar(s);
    // Full opening: the e travels from the centre to its place, turning once on the way.
    const spin = full ? (1 - travelK) * Math.PI * 2 * smooth(Math.min(1, travelK * 4)) : 0;
    if (full) {
      const { cx, cy, scale } = layoutState;
      const sx = introFrom.x + (cx - introFrom.x) * travelK;
      const sy = introFrom.y + (cy - introFrom.y) * travelK + Math.sin(travelK * Math.PI) * 0.18;
      stage.position.set(sx, sy, 0);
      stage.scale.setScalar(introFrom.s + (scale - introFrom.s) * travelK);
      warp.uniforms.uCentre.value.set(sx, sy, 0);
      atmosUniforms.uFocus.value.set(0.5 + sx / (2 * layoutState.wh), 0.5 + sy / (2 * HH));
      // Camera: a slow push in with a settling roll.
      const push = 1 - Math.pow(1 - intro(0, 2.5), 3);
      camera.position.z = 13.5 - 3.5 * push;
      camera.rotation.z = (1 - push) * 0.045;
      // Light sweeps across the chrome while the room comes up.
      const sweep = smooth(intro(0.1, 2.2));
      lightA.position.set(4.5 - 8 * sweep, 2.5 + (1 - sweep) * 1.2, 3.5);
      lightA.intensity = 18 * (0.25 + 0.75 * lightUp);
      lightB.intensity = 20 * (0.15 + 0.85 * lightUp);
      atmosUniforms.uIn.value = 0.18 + 0.82 * lightUp;
    }
    sculptGroup.rotation.y = -0.1 + Math.sin(elapsed * 0.25) * 0.16 + ptr.nx * 0.3 + turn * Math.PI * 0.9 + morphPulse * 0.35 + spin;
    sculptGroup.rotation.x = -0.08 + Math.cos(elapsed * 0.2) * 0.06 - ptr.ny * 0.18;
    sculptGroup.position.y = Math.sin(elapsed * 0.6) * 0.05;

    // The glass only enters once the opening has put the e in its place.
    // Before that it is drawn at a speck's size where it will stand: the transmission pass then
    // runs from the first frame, so its one-off set-up cost lands in the dark opening moments
    // rather than as a stutter while the headline assembles.
    prism.visible = glassOn;
    prism.scale.setScalar(slide > 0.002 ? 1 : 0.006);
    if (glassOn) {
      // The glass steps aside for the butterfly, so nothing stands in front of its body.
      prism.position.set(-0.2 + Math.sin(elapsed * 0.11) * 0.55 * (1 - wings) + ptr.nx * 0.22 + (slide > 0.002 ? (1 - slide) * (full ? 4.5 : 3.2) : 0) + wings * 1.62, 0.05 - wings * 0.12, 1.15 + wings * 0.3);
      prism.rotation.set(0.04, Math.sin(elapsed * 0.17) * 0.35 + ptr.nx * 0.2, 0.13);
    }

    renderer.render(scene, camera);
    if (!readyFired) {
      readyFired = true;
      onReady?.();
    }
    raf = requestAnimationFrame(frame);
  }

  const onVisibility = () => {
    if (!document.hidden && visible && compiled && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  void warmUp(renderer, scene, camera).then(() => {
    if (disposed) return;
    compiled = true;
    onVisibility();
  });

  return {
    setTheme: applyTheme,
    /** Jump the full opening to its final frame (the visitor interacted, or the page asked). */
    skipIntro,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      pressTarget.removeEventListener('pointerdown', onPress as EventListener);
      window.removeEventListener('evolve:egg', onEgg);
      for (const part of [warp, particles, cage]) {
        part.mat.dispose();
        part.geo.dispose();
      }
      streakMat.dispose();
      document.removeEventListener('visibilitychange', onVisibility);
      tubeGeo.dispose();
      metal.dispose();
      glassGeo.dispose();
      glass.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      envTexture?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

export { ambientWebGL as supportsWebGL } from './capability';
