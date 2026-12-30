import { describe, expect, it } from 'vitest';
import { recommend } from '@/lib/finder';
import { getItem } from '@/data/catalogue';
import { goals } from '@/data/studio';

const stages = ['idea', 'new', 'no-site', 'has-site'] as const;
const budgets = ['low', 'mid', 'high', 'custom', 'unsure'] as const;
const ongoing = ['yes', 'later', 'no'] as const;

describe('service finder rules', () => {
  it('always returns 1–5 valid, sellable, unique recommendations for every combination', () => {
    for (const stage of stages)
      for (const g of goals)
        for (const budget of budgets)
          for (const on of ongoing)
            for (const sells of [true, false]) {
              const r = recommend({ stage, goal: g.id, budget, ongoing: on, sells });
              expect(r.length).toBeGreaterThan(0);
              expect(r.length).toBeLessThanOrEqual(5);
              expect(new Set(r.map((x) => x.id)).size).toBe(r.length);
              for (const x of r) {
                const item = getItem(x.id);
                expect(item, x.id).toBeDefined();
                expect(item!.availability).not.toBe('future');
                expect(x.reason.length).toBeGreaterThan(10);
              }
            }
  });
  it('recommends the launch package for a funded new business', () => {
    const r = recommend({ stage: 'idea', goal: 'start', budget: 'mid', ongoing: 'later', sells: false });
    expect(r[0]!.id).toBe('sol-launch');
  });
  it('does not push an online store on a small budget', () => {
    const r = recommend({ stage: 'new', goal: 'sell', budget: 'low', ongoing: 'no', sells: true });
    expect(r.map((x) => x.id)).not.toContain('sol-ecommerce');
  });
});
