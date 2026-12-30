/**
 * Metamorphosis — the homepage's closing piece.
 *
 * One field of GPU particles is directed through four states by scroll:
 *   0  the "e"        — the monogram, dense, with a chrome sheen sweeping through it
 *   1  momentum       — it dissolves into streams of light racing across the stage (motion trails)
 *   2  the butterfly  — the streams gather into wings that open, flap and turn towards the cursor
 *   3  the wordmark   — the wings fold into "evolve." and the invitation to start a project
 *
 * Every particle owns a position in each state; the shader blends them with per-particle delays
 * and turbulent flight in between, so changes ripple through the form rather than cross-fade.
 * The cursor parts the particles; a press scatters them; scroll velocity speeds the streams and
 * the wingbeat. Trails come from fading the previous frame instead of clearing it.
 *
 * Budget: one draw call for the particles, one for the fade. Paused off-screen and in hidden
 * tabs; particle count halves on small screens; disposes fully.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { velocity } from '../velocity';
import { warmUp } from './warm';

type Theme = 'dark' | 'light';

const looks = {
  dark: { bg: '#111113', blend: 'add', colors: ['#c6c9cf', '#f5f1e8', '#d6b4be', '#a3364f'], fade: 0.2, size: 1 },
  light: { bg: '#f5f1e8', blend: 'normal', colors: ['#651d32', '#111113', '#a8707f', '#8a2846'], fade: 0.32, size: 1.05 },
} as const;

const vertex = /* glsl */ `
  attribute vec3 aE;
  attribute vec3 aB;
  attribute vec3 aW;
  attribute vec4 aRand;
  uniform float uStage;
  uniform float uTime;
  uniform float uFlow;      // stream travel (accumulated, speeds up with scroll)
  uniform float uFlap;      // wing angle
  uniform vec2 uMouse;
  uniform float uRepel;
  uniform vec3 uBurstO;
  uniform float uBurst;
  uniform vec2 uFollow;
  uniform vec2 uSpan;       // half width / half height of the stage in world units
  uniform float uFit;       // the forms' scale — streams undo it so they always span the stage
  uniform float uSize;
  varying float vA;
  varying vec3 vCol;
  varying float vSheen;
  uniform vec3 uC0;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;

  float sstep(float k, float s) {
    float t = clamp((s - k) * 1.5 - aRand.w * 0.5, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  vec3 stream() {
    float k = floor(aRand.x * 22.0);
    float sp = 0.05 + 0.05 * fract(k * 0.371);
    float u = fract(aRand.y + uFlow * sp);
    float lane = (fract(k * 0.233) - 0.5);
    float amp = 0.25 + 0.75 * fract(k * 0.613);
    float x = (u * 2.0 - 1.0) * uSpan.x * 1.25;
    float y = lane * uSpan.y * 1.1 + sin(u * 7.0 + k * 0.7 + uTime * 0.4) * uSpan.y * 0.32 * amp;
    float z = cos(u * 6.283 + k) * 1.4;
    return (vec3(x, y, z) + (aRand.zwx - 0.5) * vec3(0.05, 0.09, 0.2)) / uFit;
  }

  void main() {
    // Butterfly: wings rotate about the body (the y axis), a little more at the tips.
    vec3 b = aB;
    float side = sign(b.x);
    float reach = clamp(abs(b.x) / 2.2, 0.0, 1.0);
    float f = uFlap * (0.75 + reach * 0.35);
    b = vec3(b.x * cos(f), b.y, abs(b.x) * sin(f) * -1.0 + b.z);
    b.xy += uFollow;

    float t0 = sstep(0.0, uStage);
    float t1 = sstep(1.0, uStage);
    float t2 = sstep(2.0, uStage);
    vec3 p = mix(aE, stream(), t0);
    p = mix(p, b, t1);
    p = mix(p, aW, t2);

    // Flight between states: turbulent, never a straight cross-fade.
    float fly = sin(t0 * 3.1416) + sin(t1 * 3.1416) + sin(t2 * 3.1416);
    vec3 n = vec3(sin(aRand.x * 40.0 + uTime * 0.9), cos(aRand.y * 40.0 + uTime * 0.8), sin(aRand.z * 40.0 + uTime * 0.7));
    p += n * fly * (0.18 + aRand.w * 0.42);

    // Cursor parts the field; a press scatters it.
    vec2 d = p.xy - uMouse;
    p.xy += normalize(d + 1e-4) * exp(-dot(d, d) / 0.16) * 0.42 * uRepel;
    vec3 bd = p - uBurstO;
    p += normalize(bd + 1e-4) * uBurst * (0.6 + aRand.w * 2.2) * exp(-length(bd) * 0.25);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float inStream = t0 * (1.0 - t1);
    gl_PointSize = uSize * (0.6 + aRand.z * 0.9) * (1.0 + inStream * 0.35) / -mv.z;

    float h = aRand.z;
    vec3 col = h < 0.5 ? uC0 : h < 0.75 ? uC1 : h < 0.93 ? uC2 : uC3;
    // Wings warm towards their edges; the wordmark's full stop is rose.
    float wing = t1 * (1.0 - t2);
    col = mix(col, uC2, wing * smoothstep(0.6, 2.2, length(aB.xy)) * 0.8);
    vCol = col;
    // Chrome: a specular band sweeping across the solid states.
    float solid = (1.0 - t0) + t2;
    vSheen = solid * smoothstep(0.82, 1.0, sin(p.x * 0.9 + p.y * 0.6 - uTime * 1.3));
    vA = 0.55 + 0.45 * aRand.y;
  }
`;

const fragment = /* glsl */ `
  uniform float uAdditive;
  varying float vA;
  varying vec3 vCol;
  varying float vSheen;
  void main() {
    float m = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
    vec3 col = mix(vCol, vec3(1.0), vSheen * 0.85);
    float a = vA * m * (1.0 + vSheen);
    if (a < 0.004) discard;
    if (uAdditive > 0.5) gl_FragColor = vec4(col * a * 0.8, a);
    else gl_FragColor = vec4(col, min(1.0, a * 0.85));
  }
`;

const fadeVertex = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fadeFragment = /* glsl */ `
  uniform vec3 uBg;
  uniform float uFade;
  void main() { gl_FragColor = vec4(uBg, uFade); }
`;

/** Sample filled pixels of text drawn to a canvas, returned centred in world units. */
async function sampleText(text: string, font: string, count: number, width: number) {
  try {
    await document.fonts.load(font);
  } catch {
    /* fall back to whatever is available */
  }
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 560;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText(text, 700, 290);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const pts: number[] = [];
  let minX = 1e9;
  let maxX = -1e9;
  let minY = 1e9;
  let maxY = -1e9;
  for (let y = 0; y < c.height; y += 2)
    for (let x = 0; x < c.width; x += 2)
      if (data[(y * c.width + x) * 4 + 3]! > 140) {
        pts.push(x, y);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
  const out = new Float32Array(count * 3);
  const n = pts.length / 2;
  if (!n) return out;
  const scale = width / Math.max(1, maxX - minX);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  for (let i = 0; i < count; i++) {
    const k = Math.floor(Math.random() * n) * 2;
    out[i * 3] = (pts[k]! - cx + Math.random() * 2) * scale;
    out[i * 3 + 1] = -(pts[k + 1]! - cy + Math.random() * 2) * scale;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.22;
  }
  return out;
}

/** A butterfly from the classic polar butterfly curve: outline-weighted, with a body. */
function sampleButterfly(count: number, size: number) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let x: number;
    let y: number;
    let z = (Math.random() - 0.5) * 0.06;
    if (r < 0.05) {
      // body
      const t = Math.random();
      x = (Math.random() - 0.5) * 0.07;
      y = -1.1 + t * 2.1;
    } else if (r < 0.075) {
      // antennae
      const t = Math.random();
      const s = Math.random() < 0.5 ? -1 : 1;
      x = s * (0.05 + t * 0.42);
      y = 1.0 + t * 0.85 - t * t * 0.25;
    } else {
      const t = Math.random() * Math.PI * 2;
      const rr = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5);
      const edge = r < 0.5 ? 1 : Math.pow(Math.random(), 0.6);
      x = Math.sin(t) * rr * edge * 0.62;
      y = Math.cos(t) * rr * edge * 0.62 + 0.15;
      z += (1 - edge) * -0.1;
    }
    out[i * 3] = x * size;
    out[i * 3 + 1] = y * size;
    out[i * 3 + 2] = z;
  }
  return out;
}

export interface MetamorphosisOptions {
  canvas: HTMLCanvasElement;
  theme: Theme;
  /** 0..3 — the state the scroll asks for. */
  getStage: () => number;
  /** Modest GPU: fewer particles and a lower resolution ceiling. */
  lite?: boolean;
}

export async function createMetamorphosis({ canvas, theme, getStage, lite = false }: MetamorphosisOptions) {
  const small = window.matchMedia('(max-width: 760px)').matches;
  const COUNT = small || lite ? 9000 : 18000;
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : small ? 1.5 : 1.75));
  renderer.autoClear = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const HH = 12 * Math.tan((17.5 * Math.PI) / 180);

  const fontFamily = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
  const [eTarget, wTarget] = await Promise.all([
    sampleText('e', `500 460px ${fontFamily}`, COUNT, 3.2),
    sampleText('evolve.', `600 300px ${fontFamily}`, COUNT, 7.4),
  ]);
  const bTarget = sampleButterfly(COUNT, 1.55);

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(COUNT * 3), 3));
  geo.setAttribute('aE', new BufferAttribute(eTarget, 3));
  geo.setAttribute('aB', new BufferAttribute(bTarget, 3));
  geo.setAttribute('aW', new BufferAttribute(wTarget, 3));
  const rand = new Float32Array(COUNT * 4);
  for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
  geo.setAttribute('aRand', new BufferAttribute(rand, 4));

  const uniforms = {
    uStage: { value: 0 },
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uFlap: { value: 0.3 },
    uMouse: { value: new Vector2(99, 99) },
    uRepel: { value: 0 },
    uBurstO: { value: new Vector3(99, 99, 0) },
    uBurst: { value: 0 },
    uFollow: { value: new Vector2() },
    uSpan: { value: new Vector2(6, HH) },
    uFit: { value: 1 },
    uSize: { value: 30 },
    uAdditive: { value: 1 },
    uC0: { value: new Color() },
    uC1: { value: new Color() },
    uC2: { value: new Color() },
    uC3: { value: new Color() },
  };
  const mat = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, depthTest: false });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  const fadeUniforms = { uBg: { value: new Color() }, uFade: { value: 0.2 } };
  const fadeGeo = new PlaneGeometry(2, 2);
  const fadeMat = new ShaderMaterial({ vertexShader: fadeVertex, fragmentShader: fadeFragment, uniforms: fadeUniforms, transparent: true, depthTest: false, depthWrite: false });
  const fade = new Mesh(fadeGeo, fadeMat);
  fade.frustumCulled = false;
  fade.renderOrder = -1;
  scene.add(fade);

  let look: (typeof looks)[Theme] = looks[theme];
  const setTheme = (t: Theme) => {
    look = looks[t];
    const add = look.blend === 'add';
    mat.blending = add ? AdditiveBlending : NormalBlending;
    mat.needsUpdate = true;
    uniforms.uAdditive.value = add ? 1 : 0;
    [uniforms.uC0, uniforms.uC1, uniforms.uC2, uniforms.uC3].forEach((u, i) => u.value.set(look.colors[i]!));
    fadeUniforms.uBg.value.set(look.bg);
    renderer.setClearColor(look.bg, 1);
    renderer.clear();
  };
  setTheme(theme);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wh = HH * camera.aspect;
    uniforms.uSpan.value.set(wh, HH);
    // Keep the forms comfortably inside narrow screens.
    const fit = Math.min(1, (wh * 2 * 0.86) / 7.4);
    points.scale.setScalar(fit);
    uniforms.uFit.value = fit;
    uniforms.uSize.value = 30 * renderer.getPixelRatio() * look.size * (small ? 0.9 : 1);
    renderer.clear();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  /* Pointer */
  const m = { x: 99, y: 99, tx: 99, ty: 99, vx: 0, vy: 0, on: 0, speed: 0 };
  const toWorld = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const s = points.scale.x || 1;
    return [((((e.clientX - r.left) / r.width) * 2 - 1) * HH * camera.aspect) / s, ((-(((e.clientY - r.top) / r.height) * 2 - 1)) * HH) / s] as const;
  };
  const onMove = (e: PointerEvent) => {
    [m.tx, m.ty] = toWorld(e);
    m.on = 1;
  };
  const onLeave = () => (m.on = 0);
  let burst = 0;
  const onDown = (e: PointerEvent) => {
    if ((e.target as Element | null)?.closest('a, button')) return;
    const [x, y] = toWorld(e);
    uniforms.uBurstO.value.set(x, y, 0);
    burst = 1;
  };
  const host = canvas.parentElement ?? canvas;
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);
  const onEgg = () => {
    uniforms.uBurstO.value.set(0, 0, 0);
    burst = 1.4;
  };
  window.addEventListener('evolve:egg', onEgg);

  /* Loop */
  let raf = 0;
  let visible = false;
  let last = performance.now();
  let time = 0;
  let flow = 0;
  let stage = getStage();
  let stageV = 0;
  let flapPhase = 0;
  let repel = 0;
  const follow = { x: 0, y: 0 };

  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;

    // Stage on a spring: scroll sets the target, the form catches up with a little overshoot.
    const target = getStage();
    stageV = (stageV + (target - stage) * 0.06) * 0.8;
    stage += stageV;

    const energy = velocity.energy();
    flow += dt * (1 + energy * 6);

    m.vx = m.tx - m.x;
    m.vy = m.ty - m.y;
    m.x += m.vx * 0.12;
    m.y += m.vy * 0.12;
    m.speed += (Math.min(1, Math.hypot(m.vx, m.vy) * 0.6) - m.speed) * 0.08;
    repel += (m.on - repel) * 0.08;

    // Butterfly: wingbeat quickens with scroll and pointer energy; it drifts towards the cursor.
    const butterfly = Math.max(0, 1 - Math.abs(stage - 2));
    flapPhase += dt * (3.2 + energy * 7 + m.speed * 6);
    // Mostly open, with a quick downstroke — how wings actually read.
    const beat = Math.sin(flapPhase) * 0.5 + 0.5;
    uniforms.uFlap.value = (0.12 + beat * beat * 0.95) * butterfly;
    follow.x += ((m.on ? m.x * 0.22 : 0) - follow.x) * 0.04;
    follow.y += ((m.on ? m.y * 0.22 : 0) - follow.y) * 0.04;
    uniforms.uFollow.value.set(follow.x * butterfly, follow.y * butterfly);
    points.rotation.y += ((m.on ? m.x * 0.06 : Math.sin(time * 0.3) * 0.15) - points.rotation.y) * 0.05;
    points.rotation.x += ((m.on ? -m.y * 0.05 : 0) - points.rotation.x) * 0.05;

    burst *= 0.93;
    uniforms.uStage.value = stage;
    uniforms.uTime.value = time;
    uniforms.uFlow.value = flow;
    uniforms.uMouse.value.set(m.x, m.y);
    uniforms.uRepel.value = repel;
    uniforms.uBurst.value = burst;

    // Trails lengthen in the streams and with speed.
    const streaming = Math.max(0, 1 - Math.abs(stage - 1));
    fadeUniforms.uFade.value = Math.max(0.05, look.fade - streaming * 0.12 - energy * 0.1);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };

  // Frames start once the shaders are compiled off the main thread (see warm.ts).
  let compiled = false;
  let disposed = false;
  const start = () => {
    if (visible && compiled && !raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([en]) => {
    visible = Boolean(en?.isIntersecting);
    start();
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', start);
  void warmUp(renderer, scene, camera).then(() => {
    if (disposed) return;
    compiled = true;
    start();
  });

  return {
    setTheme,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', start);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      window.removeEventListener('evolve:egg', onEgg);
      geo.dispose();
      mat.dispose();
      fadeGeo.dispose();
      fadeMat.dispose();
      renderer.dispose();
    },
  };
}
