import { useEffect, useRef, useState } from 'react';

/**
 * Experiment 03 — Glass lens.
 * A frosted lens follows the pointer over an animated field, sampling it with
 * backdrop-filter. Blur and tint are adjustable to show how material reads.
 */
export default function GlassStudy() {
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const [blur, setBlur] = useState(14);
  const [tint, setTint] = useState(12);

  useEffect(() => {
    const el = stage.current;
    const l = lens.current;
    if (!el || !l) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, raf = 0;
    const loop = () => {
      cx += (tx - cx) * (reduce ? 1 : 0.12);
      cy += (ty - cy) * (reduce ? 1 : 0.12);
      l.style.left = `${cx * 100}%`;
      l.style.top = `${cy * 100}%`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    el.addEventListener('pointermove', onMove);
    return () => { el.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="lab-glass">
      <div ref={stage} className="lg-stage" data-cursor="Look">
        <div className="lg-field" aria-hidden="true">
          <span /><span /><span />
          <p>beyond the expected beyond the expected beyond the expected</p>
        </div>
        <div ref={lens} className="lg-lens" style={{ backdropFilter: `blur(${blur}px) saturate(160%)`, WebkitBackdropFilter: `blur(${blur}px) saturate(160%)`, background: `rgb(245 241 232 / ${tint / 100})` }} aria-hidden="true">
          <span className="lg-label">evolve.</span>
        </div>
      </div>
      <div className="lab-controls lab-controls-grid">
        <label><span>Blur <output>{blur}px</output></span><input type="range" min={0} max={40} value={blur} onChange={(e) => setBlur(Number(e.target.value))} /></label>
        <label><span>Tint <output>{tint}%</output></span><input type="range" min={0} max={50} value={tint} onChange={(e) => setTint(Number(e.target.value))} /></label>
        <p className="t-small t-subtle">The same material the header and pricing summary use — here pushed to extremes so you can see where legibility starts to fail.</p>
      </div>
    </div>
  );
}
