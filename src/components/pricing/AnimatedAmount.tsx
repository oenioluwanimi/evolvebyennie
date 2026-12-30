import { animated, useSpring } from '@react-spring/web';
import { reactSprings } from '@/config/motion';
import { formatMoney } from '@/lib/pricing/money';
import type { CurrencyCode } from '@/config/commerce';

/** Physics-based rolling total. Screen readers receive the final value only (aria-hidden on the moving digits). */
export default function AnimatedAmount({ value, currency, className }: { value: number; currency: CurrencyCode; className?: string }) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { n } = useSpring({ n: value, config: reactSprings.number, immediate: reduced });
  return (
    <span className={className}>
      <animated.span aria-hidden="true">{n.to((v) => formatMoney(Math.round(v / 100) * 100, currency))}</animated.span>
      <span className="visually-hidden">{formatMoney(value, currency)}</span>
    </span>
  );
}
