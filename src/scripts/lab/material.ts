/**
 * Lab 02 — Material studio. The hero's sculpture as an object to handle: drag to turn it
 * (with inertia), morph between its three forms, and try it in four finishes.
 * Shares forms.ts with the hero, so it is the same geometry, not a lookalike.
 */
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { studioScene } from '../three/studio';
import { warmUp } from '../three/warm';
import { blendForms, createForms, createTubeGeometry, writeTube, SAMPLES, type Form } from '../three/forms';

export type { FormName } from '../three/forms';
import type { FormName } from '../three/forms';
export type Finish = 'chrome' | 'lacquer' | 'rose' | 'glass';

const finishes: Record<Finish, Partial<MeshPhysicalMaterial>> = {
  chrome: { color: new Color('#e6e8ec'), metalness: 1, roughness: 0.1, transmission: 0, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.4, envMapIntensity: 1.2 },
  lacquer: { color: new Color('#9a2f4f'), metalness: 0, roughness: 0.28, transmission: 0, clearcoat: 0.6, clearcoatRoughness: 0.06, iridescence: 0, envMapIntensity: 1, sheen: 0.4, sheenColor: new Color('#d6b4be') },
  rose: { color: new Color('#d99a86'), metalness: 1, roughness: 0.24, transmission: 0, clearcoat: 0.3, clearcoatRoughness: 0.2, iridescence: 0.15, envMapIntensity: 1 },
  glass: { color: new Color('#ffffff'), metalness: 0, roughness: 0.06, transmission: 1, thickness: 1.4, attenuationColor: new Color('#c98a9c'), attenuationDistance: 0.45, dispersion: 4, clearcoat: 0, iridescence: 0, envMapIntensity: 0.6 },
};

export function createMaterialStudio(canvas: HTMLCanvasElement, bg: string) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  scene.background = new Color(bg);
  const pmrem = new PMREMGenerator(renderer);
  const studio = studioScene('dark');
  const env = pmrem.fromScene(studio, 0.04).texture;
  studio.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  scene.environment = env;
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.6);

  // A backdrop of soft brand-coloured bands, so glass has something to bend.
  const bandCanvas = document.createElement('canvas');
  bandCanvas.width = 1024;
  bandCanvas.height = 256;
  const bands = new CanvasTexture(bandCanvas);
  bands.colorSpace = SRGBColorSpace;
  const paintBands = (base: string) => {
    const g = bandCanvas.getContext('2d')!;
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 256);
    const cols = ['#651d32', '#d6b4be', '#c6c9cf', '#651d32', '#f5f1e8', '#d6b4be'];
    cols.forEach((c, i) => {
      const x = 90 + i * 150;
      const gr = g.createLinearGradient(x - 40, 0, x + 40, 0);
      gr.addColorStop(0, 'transparent');
      gr.addColorStop(0.5, c);
      gr.addColorStop(1, 'transparent');
      g.globalAlpha = 0.32;
      g.fillStyle = gr;
      g.fillRect(x - 40, 0, 80, 256);
    });
    g.globalAlpha = 1;
    bands.needsUpdate = true;
  };
  paintBands(bg);
  const backdropGeo = new PlaneGeometry(16, 8);
  const backdrop = new Mesh(backdropGeo, new MeshBasicMaterial({ map: bands, toneMapped: false }));
  backdrop.position.z = -3;
  scene.add(backdrop);

  const forms = createForms();
  const work: Form = { points: new Float32Array(SAMPLES * 3), thick: 1, aspect: 1, twist: 0, taper: [0, 0] };
  const geo = createTubeGeometry();
  writeTube(geo, forms.letter);
  // One material per finish: swapping materials is reliable and instant; mutating one is not.
  const mats = Object.fromEntries(
    (Object.keys(finishes) as Finish[]).map((f) => [
      f,
      new MeshPhysicalMaterial({ side: DoubleSide, thickness: 0.8, ior: 1.5, dispersion: 2, iridescenceIOR: 1.6, ...finishes[f] } as ConstructorParameters<typeof MeshPhysicalMaterial>[0]),
    ]),
  ) as Record<Finish, MeshPhysicalMaterial>;
  const mesh = new Mesh(geo, mats.chrome);
  const group = new Group();
  group.add(mesh);
  scene.add(group);

  let from: FormName = 'letter';
  let to: FormName = 'letter';
  let m = 1;
  const setForm = (f: FormName) => {
    if (f === to) return;
    // Start from wherever the morph currently is.
    writeTube(geo, blendForms(forms[from], forms[to], m, work));
    from = to;
    to = f;
    m = 0;
  };
  const setFinish = (f: Finish) => {
    mesh.material = mats[f];
  };

  /* Drag with inertia */
  const rot = { x: -0.1, y: 0, vx: 0, vy: 0.004 };
  let drag: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    rot.vy = (e.clientX - drag.x) * 0.006;
    rot.vx = (e.clientY - drag.y) * 0.004;
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => {
    drag = null;
    canvas.classList.remove('is-grabbing');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let raf = 0;
  let visible = false;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const frame = () => {
    raf = 0;
    if (m < 1) {
      m = Math.min(1, m + 1 / 110);
      writeTube(geo, blendForms(forms[from], forms[to], ease(m), work));
    }
    rot.y += rot.vy;
    rot.x = Math.max(-1.1, Math.min(1.1, rot.x + rot.vx));
    if (!drag) {
      rot.vy += (0.004 - rot.vy) * 0.02;
      rot.vx *= 0.94;
    }
    group.rotation.set(rot.x, rot.y, 0);
    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  // Frames start once the shaders are compiled off the main thread (see warm.ts).
  let compiled = false;
  const start = () => {
    if (visible && compiled && !raf && !document.hidden) raf = requestAnimationFrame(frame);
  };
  void warmUp(renderer, scene, camera).then(() => {
    compiled = true;
    start();
  });
  new IntersectionObserver(([en]) => {
    visible = Boolean(en?.isIntersecting);
    start();
  }).observe(canvas);
  document.addEventListener('visibilitychange', start);

  return {
    setForm,
    setFinish,
    setBackground(c: string) {
      scene.background = new Color(c);
      paintBands(c);
    },
  };
}
