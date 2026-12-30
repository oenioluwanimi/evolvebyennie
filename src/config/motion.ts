/**
 * Motion language — one place for timing, easing and springs.
 * Ownership rules (avoid two systems animating one property):
 *  - CSS: hover/focus micro-interactions, marquee, hero entrance (LCP-safe).
 *  - GSAP + ScrollTrigger: scroll reveals, parallax, horizontal process story.
 *  - Custom spring (cursor.ts): cursor + magnetic `translate`.
 *  - React Spring: state transitions inside React islands only.
 *  - Three.js: the sculpture's own render loop.
 */
export const easing = {
  out: 'expo.out',
  inOut: 'power3.inOut',
  evolve: 'power4.inOut',
} as const;

export const duration = {
  fast: 0.25,
  base: 0.7,
  slow: 1.2,
} as const;

export const stagger = {
  lines: 0.085,
  items: 0.07,
} as const;

/** Per-frame spring constants (stiffness 0–1, damping 0–1). */
export const springs = {
  cursor: { stiffness: 0.16, damping: 0.72 },
  magnetic: { stiffness: 0.14, damping: 0.74 },
} as const;

/** React Spring presets for islands. */
export const reactSprings = {
  gentle: { tension: 210, friction: 26 },
  snappy: { tension: 420, friction: 32 },
  number: { tension: 170, friction: 26, clamp: true, precision: 50 },
  panel: { tension: 320, friction: 34 },
} as const;
