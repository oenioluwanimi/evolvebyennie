/**
 * Mounts every <canvas data-art="kind"> on the page. Instances are kept on a WeakMap so page
 * components (the services exhibition, the solutions journey) can morph a scene in place:
 *
 *   getArt(canvas)?.setKind('network')
 *
 * Theme switches re-read inks; the host itself handles visibility, tab pausing and reduced motion.
 */
import { createArt } from './host';
import { isArtKind } from './scenes';

type Art = ReturnType<typeof createArt>;
const instances = new WeakMap<HTMLCanvasElement, Art>();
const live = new Set<Art>();

export const getArt = (c: Element | null) => (c instanceof HTMLCanvasElement ? instances.get(c) : undefined);

export function mountArt(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLCanvasElement>('canvas[data-art]').forEach((c, i) => {
    if (instances.has(c)) return;
    const kind = c.dataset.art;
    if (!isArtKind(kind)) return;
    const art = createArt(c, kind, { seed: Number(c.dataset.artSeed ?? 7 + i * 13), introDelay: Number(c.dataset.artDelay ?? 0) });
    instances.set(c, art);
    live.add(art);
    c.dispatchEvent(new CustomEvent('art:ready', { bubbles: true }));
  });
}

let watching = false;
export function watchTheme() {
  if (watching) return;
  watching = true;
  // Wait a frame so the new theme's custom properties have resolved before re-reading.
  new MutationObserver(() => requestAnimationFrame(() => live.forEach((a) => a.refresh()))).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
}
