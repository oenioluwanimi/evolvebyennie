/**
 * The studio — an environment built from the brand palette, so metal and glass reflect
 * Evolve's own colours (obsidian walls, an oxblood wall, a rose floor, ivory key light).
 * Shared by the hero and the Lab's material studio.
 */
import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Scene } from 'three';

export type StudioTheme = 'dark' | 'light';

const studios = {
  dark: { backdrop: '#26262b', front: ['#c6c9cf', 0.9], key: ['#f5f1e8', 3], wall: ['#651d32', 2.4], floor: ['#d6b4be', 2], rim: ['#ffffff', 3.4] },
  light: { backdrop: '#3a2a30', front: ['#f5f1e8', 0.55], key: ['#ffffff', 2.6], wall: ['#651d32', 1.2], floor: ['#d6b4be', 1.8], rim: ['#ffffff', 3] },
} as const;

export function studioScene(theme: StudioTheme) {
  const cfg = studios[theme];
  const scene = new Scene();
  scene.background = new Color(cfg.backdrop);
  const panel = (w: number, h: number, [hex, power]: readonly [string, number], p: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(power), side: DoubleSide }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(14, 6, cfg.front, [0, 1.5, 9]);
  panel(7, 4, cfg.key, [-4, 4.5, 4]);
  panel(5, 8, cfg.wall, [6, 0, -1]);
  panel(10, 1.2, cfg.floor, [0, -4.5, 3]);
  panel(0.6, 9, cfg.rim, [-5.5, 0, -3]);
  return scene;
}

