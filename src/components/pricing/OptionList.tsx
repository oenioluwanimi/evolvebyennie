import { useId } from 'react';
import { itemsByCategory } from '@/data/catalogue';
import { formatPrice } from '@/lib/pricing/money';
import type { CatalogueItem, CategoryId } from '@/types/catalogue';
import type { Configurator } from './useConfigurator';

const groupLabels: Record<string, string> = {
  'website-grade': 'Website grade',
  'brand-package': 'Brand package',
  'creative-subscription': 'Monthly creative subscription',
  'seo-retainer': 'Monthly SEO programme',
  'social-retainer': 'Monthly social programme',
  'email-retainer': 'Monthly email programme',
  'care-plan': 'Care plan',
  'launch-bundle': 'Launch packages (one-time)',
  'growth-bundle': 'Growth packages (monthly)',
};

interface Props {
  category: CategoryId;
  cfg: Configurator;
  noneLabel?: Record<string, string>;
}

function priceText(item: CatalogueItem, cfg: Configurator) {
  const p = item.price[cfg.state.currency];
  const per = item.quantity ? ` per ${item.quantity.unit}` : '';
  return `${formatPrice(p, cfg.state.currency)}${p ? per : ''}`;
}

function Option({ item, cfg, type, name }: { item: CatalogueItem; cfg: Configurator; type: 'radio' | 'checkbox'; name: string }) {
  const id = useId();
  const sel = cfg.state.selections.find((s) => s.id === item.id);
  const selected = Boolean(sel);
  const line = cfg.result.lines.find((l) => l.item.id === item.id);
  const coveredBy = line?.status === 'included' ? line.includedBy : undefined;
  // Show "included" even when not selected, if another selection covers it
  const coveringLine = !selected
    ? cfg.result.lines.find((l) => l.status !== 'quote' && (l.item.includes ?? []).includes(item.id))
    : undefined;
  const included = coveredBy ?? coveringLine?.item;
  const recommended = cfg.recommended.has(item.id);
  const monthly = item.billing === 'monthly';

  return (
    <div className="opt" data-selected={selected || undefined} data-included={included ? true : undefined}>
      <label className="opt-main" htmlFor={id}>
        <input id={id} type={type} name={name} checked={selected} onChange={() => cfg.toggle(item.id)} aria-describedby={`${id}-d`} />
        <span className="opt-mark" aria-hidden="true" />
        <span className="opt-text">
          <span className="opt-name">
            {item.name}
            {recommended && <span className="opt-flag">Suggested</span>}
            {item.availability === 'consultation' && <span className="opt-flag muted">After consultation</span>}
          </span>
          <span className="opt-sum" id={`${id}-d`}>
            {included ? `Included in ${included.name}. ` : ''}
            {item.summary}
          </span>
        </span>
        <span className="opt-price">
          <span className="num">{priceText(item, cfg)}</span>
          <span className="opt-bill">{monthly ? 'monthly' : 'one-time'}</span>
        </span>
      </label>
      {item.features && (
        <details className="opt-more">
          <summary>What’s included</summary>
          <ul>
            {item.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {item.note && <p className="opt-note">{item.note}</p>}
        </details>
      )}
      {item.quantity && selected && sel && (
        <div className="opt-qty">
          <span className="opt-qty-label" id={`${id}-q`}>
            Number of {item.quantity.unit}s
          </span>
          <div className="stepper" role="group" aria-labelledby={`${id}-q`}>
            <button type="button" onClick={() => cfg.qty(item.id, sel.qty - 1)} disabled={sel.qty <= item.quantity.min} aria-label={`Fewer ${item.quantity.unit}s`}>
              −
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={item.quantity.min}
              max={item.quantity.max}
              value={sel.qty}
              onChange={(e) => cfg.qty(item.id, Number(e.target.value))}
              aria-labelledby={`${id}-q`}
            />
            <button type="button" onClick={() => cfg.qty(item.id, sel.qty + 1)} disabled={sel.qty >= item.quantity.max} aria-label={`More ${item.quantity.unit}s`}>
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OptionList({ category, cfg, noneLabel = {} }: Props) {
  const items = itemsByCategory(category);
  const groups = new Map<string, CatalogueItem[]>();
  const singles: CatalogueItem[] = [];
  for (const i of items) {
    if (i.group) groups.set(i.group, [...(groups.get(i.group) ?? []), i]);
    else singles.push(i);
  }
  const once = singles.filter((i) => i.billing === 'once');
  const monthly = singles.filter((i) => i.billing === 'monthly');
  const baseName = useId();

  return (
    <div className="opt-groups">
      {[...groups.entries()].map(([group, list]) => {
        const groupSelected = cfg.state.selections.some((s) => list.some((i) => i.id === s.id));
        const name = `${baseName}-${group}`;
        return (
          <fieldset key={group} className="opt-group">
            <legend className="opt-legend">
              {groupLabels[group] ?? 'Choose one'} <span>Choose one</span>
            </legend>
            {list.map((item) => (
              <Option key={item.id} item={item} cfg={cfg} type="radio" name={name} />
            ))}
            <div className="opt opt-none" data-selected={!groupSelected || undefined}>
              <label className="opt-main">
                <input type="radio" name={name} checked={!groupSelected} onChange={() => cfg.clearGroup(group)} />
                <span className="opt-mark" aria-hidden="true" />
                <span className="opt-text">
                  <span className="opt-name">{noneLabel[group] ?? 'None of these'}</span>
                </span>
              </label>
            </div>
          </fieldset>
        );
      })}
      {once.length > 0 && (
        <fieldset className="opt-group">
          <legend className="opt-legend">
            {groups.size ? 'Individual services & add-ons' : 'Services'} <span>Choose any</span>
          </legend>
          {once.map((item) => (
            <Option key={item.id} item={item} cfg={cfg} type="checkbox" name={item.id} />
          ))}
        </fieldset>
      )}
      {monthly.length > 0 && (
        <fieldset className="opt-group">
          <legend className="opt-legend">
            Ongoing services <span>Choose any</span>
          </legend>
          {monthly.map((item) => (
            <Option key={item.id} item={item} cfg={cfg} type="checkbox" name={item.id} />
          ))}
        </fieldset>
      )}
    </div>
  );
}
