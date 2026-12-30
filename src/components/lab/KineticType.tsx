import { useEffect, useRef, useState } from 'react';

/**
 * Experiment 01 — Variable weight field.
 * Each glyph's weight (300–700) and baseline respond to pointer distance.
 * Pure DOM writes in one rAF loop; no layout reads inside the loop beyond cached centres.
 */
const WORD = 'evolve';

export default function KineticType() {
  const root = useRef<HTMLDivElement>(null);
  const [radius, setRadius] = useState(220);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const glyphs = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-glyph]'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let centres: { x: number; y: number }[] = [];
    const measure = () => {
      centres = glyphs.map((g) => {
        const r = g.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    };
    const state = glyphs.map(() => ({ w: 400, t: 400 }));
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    let visible = false;

    const tick = () => {
      raf = 0;
      let moving = false;
      glyphs.forEach((g, i) => {
        const c = centres[i];
        const s = state[i]!;
        if (!c) return;
        const d = pointer ? Math.hypot(pointer.x - c.x, pointer.y - c.y) : Infinity;
        const k = Math.max(0, 1 - d / radiusRef.current);
        s.t = 300 + 400 * k * k * (3 - 2 * k);
        s.w += (s.t - s.w) * (reduce ? 1 : 0.14);
        if (Math.abs(s.t - s.w) > 0.5) moving = true;
        g.style.fontVariationSettings = `'wght' ${s.w.toFixed(1)}`;
        g.style.transform = reduce ? '' : `translateY(${(-(s.w - 300) / 400) * 0.06}em)`;
      });
      if (moving && visible) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; kick(); };
    const onLeave = () => { pointer = null; kick(); };
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) { measure(); kick(); } });
    io.observe(el);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className="lab-kinetic">
      <div ref={root} className="lk-stage" data-cursor="Move">
        <p className="lk-word" aria-label={WORD}>
          {WORD.split('').map((ch, i) => <span key={i} data-glyph aria-hidden="true">{ch}</span>)}
          <span className="lk-dot" aria-hidden="true">.</span>
        </p>
      </div>
      <div className="lab-controls">
        <label>
          <span>Field radius <output>{radius}px</output></span>
          <input type="range" min={80} max={480} step={10} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
        </label>
        <p className="t-small t-subtle">Move a pointer or finger across the word. Weight is interpolated on the font’s own variable axis — no image swaps.</p>
      </div>
    </div>
  );
}
