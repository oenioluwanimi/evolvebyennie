import { useId, useState } from 'react';
import { animated, useTransition } from '@react-spring/web';
import AnimatedAmount from './AnimatedAmount';
import { lineLabel, totalLabel, estimateToHtml, estimateToText } from '@/lib/pricing/summary';
import { formatMoney } from '@/lib/pricing/money';
import { currencies, exclusions, pricingDisclaimer, type CurrencyCode } from '@/config/commerce';
import { reactSprings } from '@/config/motion';
import type { Configurator } from './useConfigurator';
import type { EstimateLine, Totals } from '@/lib/pricing/engine';

interface Props {
  cfg: Configurator;
  onRequest: () => void;
  compact?: boolean;
}

function Total({ label, t, currency, suffix, strong }: { label: string; t: Totals; currency: CurrencyCode; suffix?: string; strong?: boolean }) {
  const ranged = t.upTo > t.amount;
  return (
    <div className={`sum-total ${strong ? 'strong' : ''}`}>
      <span className="sum-total-label">{label}</span>
      <span className="sum-total-value num">
        {t.count === 0 ? (
          formatMoney(0, currency)
        ) : t.amount === 0 && t.hasQuote ? (
          'By quotation'
        ) : (
          <>
            {t.from && !ranged && <small>from </small>}
            <AnimatedAmount value={t.amount} currency={currency} />
            {ranged && <small>–{formatMoney(t.upTo, currency)}</small>}
            {suffix && <small> {suffix}</small>}
          </>
        )}
      </span>
      {t.hasQuote && t.amount > 0 && <span className="sum-total-note">plus items quoted individually</span>}
    </div>
  );
}

export function CurrencySwitch({ cfg }: { cfg: Configurator }) {
  const name = useId();
  return (
    <fieldset className="currency">
      <legend className="visually-hidden">Pricing region</legend>
      {(Object.keys(currencies) as CurrencyCode[]).map((c) => (
        <label key={c} className="currency-opt">
          <input type="radio" name={name} checked={cfg.state.currency === c} onChange={() => cfg.setCurrency(c)} />
          <span>
            {currencies[c].label} <small>{currencies[c].shortLabel}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function EstimateSummary({ cfg, onRequest, compact }: Props) {
  const { result: e, state } = cfg;
  const [copied, setCopied] = useState(false);
  const once = e.lines.filter((l) => l.item.billing === 'once');
  const monthly = e.lines.filter((l) => l.item.billing === 'monthly');

  const rowConfig = {
    initial: null,
    keys: (l: EstimateLine) => l.item.id,
    from: { opacity: 0, transform: 'translateX(12px)' },
    enter: { opacity: 1, transform: 'translateX(0px)' },
    leave: { opacity: 0, transform: 'translateX(-8px)' },
    config: reactSprings.snappy,
    exitBeforeEnter: false,
  };
  const onceT = useTransition(once, rowConfig);
  const monthlyT = useTransition(monthly, rowConfig);

  const renderRows = (t: typeof onceT) =>
    t((style, l) => (
      <animated.li style={{ opacity: style.opacity, transform: style.transform }} className={`sum-row ${l.status}`}>
        <span className="sum-name">
          {l.item.name}
          {l.item.quantity ? ` × ${l.qty}` : ''}
        </span>
        <span className="sum-price">{lineLabel(l, e.currency)}</span>
        <button type="button" className="sum-remove" onClick={() => cfg.toggle(l.item.id)} aria-label={`Remove ${l.item.name}`}>
          ×
        </button>
      </animated.li>
    ));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(estimateToText(e));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const empty = e.lines.length === 0;

  return (
    <div className={`sum ${compact ? 'compact' : ''}`}>
      <div className="sum-head">
        <p className="sum-title">Your estimate</p>
        <CurrencySwitch cfg={cfg} />
      </div>

      {empty ? (
        <div className="sum-empty">
          <p className="serif">Nothing selected yet.</p>
          <p>Choose services on the left. Your estimate updates as you go, with one-time and monthly costs kept apart.</p>
        </div>
      ) : (
        <>
          {once.length > 0 && (
            <div className="sum-block">
              <p className="sum-label">One-time</p>
              <ul className="sum-list">{renderRows(onceT)}</ul>
            </div>
          )}
          {monthly.length > 0 && (
            <div className="sum-block">
              <p className="sum-label">Monthly</p>
              <ul className="sum-list">{renderRows(monthlyT)}</ul>
            </div>
          )}
        </>
      )}

      <div className="sum-totals">
        <Total label="One-time total" t={e.oneTime} currency={e.currency} />
        <Total label="Monthly total" t={e.monthly} currency={e.currency} suffix="/ month" />
        <Total label="Estimated first-month investment" t={e.firstMonth} currency={e.currency} strong />
      </div>
      <p className="visually-hidden" aria-live="polite" aria-atomic="true">
        {empty ? 'Estimate cleared.' : `Estimated first-month investment ${totalLabel(e.firstMonth, e.currency)}.`}
      </p>

      {e.schedule.length > 0 && (
        <div className="sum-schedule">
          <p className="sum-label">Payment · {e.paymentTerm?.title}</p>
          <ul>
            {e.schedule.map((s) => (
              <li key={s.label}>
                <span>
                  {s.percent}% {s.label.toLowerCase()}
                </span>
                <span className="num">{formatMoney(s.amount, e.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {e.warnings.length > 0 && (
        <ul className="sum-warnings" aria-label="Notes about your selection">
          {e.warnings.map((w) => (
            <li key={w.itemId + w.kind}>{w.message}</li>
          ))}
        </ul>
      )}

      <div className="sum-actions">
        <button type="button" className="btn btn-signature" onClick={onRequest} disabled={empty}>
          Request a proposal
        </button>
        <div className="sum-tools">
          <button type="button" className="sum-tool" onClick={copy} disabled={empty}>
            {copied ? 'Copied ✓' : 'Copy summary'}
          </button>
          <button
            type="button"
            className="sum-tool"
            disabled={empty}
            onClick={() => download('evolve-by-ennie-estimate.html', estimateToHtml(e), 'text/html')}
          >
            Download estimate
          </button>
          <button type="button" className="sum-tool" onClick={cfg.reset} disabled={empty && state.goals.length === 0}>
            Start again
          </button>
        </div>
      </div>

      <details className="sum-fine">
        <summary>What is not included</summary>
        <p>{pricingDisclaimer}</p>
        <ul>
          {exclusions.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
