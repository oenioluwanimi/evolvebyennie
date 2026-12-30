/**
 * Liquid displacement for images: an SVG turbulence filter whose strength follows motion.
 * The filter is attached only while there is motion to show, so a still page pays nothing.
 *
 *   const d = createDisplace(el);  d.set(0..1);  // e.g. from pointer or card velocity
 *
 * Declarative: [data-displace] elements liquefy with the pointer's speed across them.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';
let defs: SVGDefsElement | null = null;
let uid = 0;

function ensureDefs() {
  if (defs) return defs;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  defs = document.createElementNS(SVG_NS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

export function createDisplace(el: HTMLElement, maxScale = 46) {
  const id = `evolve-liquid-${++uid}`;
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.id = id;
  filter.setAttribute('x', '-10%');
  filter.setAttribute('y', '-10%');
  filter.setAttribute('width', '120%');
  filter.setAttribute('height', '120%');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const turb = document.createElementNS(SVG_NS, 'feTurbulence');
  turb.setAttribute('type', 'fractalNoise');
  turb.setAttribute('baseFrequency', '0.008 0.02');
  turb.setAttribute('numOctaves', '2');
  turb.setAttribute('seed', String(uid * 7));
  const map = document.createElementNS(SVG_NS, 'feDisplacementMap');
  map.setAttribute('in', 'SourceGraphic');
  map.setAttribute('scale', '0');
  map.setAttribute('xChannelSelector', 'R');
  map.setAttribute('yChannelSelector', 'G');
  filter.append(turb, map);
  ensureDefs().appendChild(filter);

  let on = false;
  let t = 0;
  return {
    set(amount: number) {
      const a = Math.max(0, Math.min(1, amount));
      if (a < 0.01) {
        if (on) {
          el.style.filter = '';
          on = false;
        }
        return;
      }
      if (!on) {
        el.style.filter = `url(#${id})`;
        on = true;
      }
      t += 0.004 + a * 0.01;
      turb.setAttribute('baseFrequency', `${(0.006 + Math.sin(t) * 0.002).toFixed(4)} ${(0.018 + Math.cos(t * 0.7) * 0.004).toFixed(4)}`);
      map.setAttribute('scale', (a * maxScale).toFixed(1));
    },
    dispose() {
      el.style.filter = '';
      filter.remove();
    },
  };
}

/** Pointer-driven: [data-displace] liquefies with the speed of the pointer across it. */
export function initDisplace(scope: ParentNode = document) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  scope.querySelectorAll<HTMLElement>('[data-displace]').forEach((el) => {
    const target = el.querySelector<HTMLElement>('img, picture') ?? el;
    const d = createDisplace(target, Number(el.dataset.displace) || 46);
    let energy = 0;
    let last: { x: number; y: number } | null = null;
    let raf = 0;
    const loop = () => {
      energy *= 0.9;
      d.set(energy);
      raf = energy > 0.01 ? requestAnimationFrame(loop) : 0;
      if (!raf) d.set(0);
    };
    el.addEventListener('pointermove', (e) => {
      if (last) energy = Math.min(1, energy + Math.hypot(e.clientX - last.x, e.clientY - last.y) / 120);
      last = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(loop);
    });
    el.addEventListener('pointerleave', () => (last = null));
  });
}
