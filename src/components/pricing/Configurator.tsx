import { useEffect, useRef, useState } from 'react';
import { animated, useTransition } from '@react-spring/web';
import { useConfigurator } from './useConfigurator';
import OptionList from './OptionList';
import EstimateSummary from './EstimateSummary';
import ProposalForm from './ProposalForm';
import AnimatedAmount from './AnimatedAmount';
import { configSteps } from '@/data/configurator';
import { goals } from '@/data/studio';
import { getItem } from '@/data/catalogue';
import { reactSprings } from '@/config/motion';
import { formatMoney } from '@/lib/pricing/money';
import './configurator.css';

export default function Configurator({ responseTime = 'within two working days' }: { responseTime?: string }) {
  const cfg = useConfigurator();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const firstRender = useRef(true);

  const reviewIndex = configSteps.length - 1;

  // If arriving from a link that pre-selected services, start on the relevant step.
  useEffect(() => {
    if (!cfg.hydrated) return;
    if (cfg.urlResult.current.jumpToReview) return setStep(reviewIndex);
    if (cfg.urlResult.current.changed && cfg.state.selections.length) {
      const last = getItem(cfg.state.selections[cfg.state.selections.length - 1]!.id);
      const idx = configSteps.findIndex((s) => s.category === last?.category);
      if (idx > 0) setStep(idx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.hydrated]);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(reviewIndex, i));
    setDir(next >= step ? 1 : -1);
    setStep(next);
  };

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    const top = rootRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transitions = useTransition(step, {
    initial: null,
    key: step,
    from: { opacity: 0, transform: `translateX(${dir * 28}px)` },
    enter: { opacity: 1, transform: 'translateX(0px)' },
    leave: { opacity: 0, transform: `translateX(${dir * -20}px)`, position: 'absolute' as const, inset: 0 },
    config: reactSprings.panel,
    immediate: reduced,
  });

  const countFor = (category?: string) => (category ? cfg.state.selections.filter((s) => getItem(s.id)?.category === category).length : 0);

  const requestProposal = () => {
    sheetRef.current?.close();
    go(reviewIndex);
  };

  return (
    <div className="cfg" ref={rootRef} id="configurator-app">
      <nav className="cfg-rail" aria-label="Configurator steps">
        <ol>
          {configSteps.map((s, i) => {
            const n = s.kind === 'goals' ? cfg.state.goals.length : countFor(s.category);
            return (
              <li key={s.id}>
                <button type="button" className="cfg-step" aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
                  <span className="cfg-step-n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="cfg-step-t">{s.title}</span>
                  {n > 0 && (
                    <span className="cfg-step-c" aria-label={`${n} selected`}>
                      {n}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="cfg-main">
        <div className="cfg-stage">
          {transitions((style, i) => {
            const s = configSteps[i]!;
            return (
              <animated.section style={style} className="cfg-panel" aria-labelledby={`cfg-h-${s.id}`}>
                <header className="cfg-panel-head">
                  <p className="eyebrow no-rule">
                    Step {i + 1} of {configSteps.length}
                  </p>
                  <h3 id={`cfg-h-${s.id}`} ref={i === step ? headingRef : undefined} tabIndex={-1} className="cfg-h">
                    {s.title}
                  </h3>
                  <p className="cfg-intro">{s.intro}</p>
                </header>

                {s.kind === 'goals' && (
                  <div className="cfg-goals">
                    <fieldset className="opt-group">
                      <legend className="opt-legend">
                        What would you like to achieve? <span>Choose any</span>
                      </legend>
                      {goals.map((g) => (
                        <div className="opt" key={g.id} data-selected={cfg.state.goals.includes(g.id) || undefined}>
                          <label className="opt-main">
                            <input type="checkbox" checked={cfg.state.goals.includes(g.id)} onChange={() => cfg.toggleGoal(g.id)} />
                            <span className="opt-mark" aria-hidden="true" />
                            <span className="opt-text">
                              <span className="opt-name">{g.label}</span>
                              <span className="opt-sum">{g.answer}</span>
                            </span>
                          </label>
                        </div>
                      ))}
                    </fieldset>
                    <fieldset className="opt-group">
                      <legend className="opt-legend">Your current website</legend>
                      <div className="opt" data-selected={cfg.state.hasWebsite || undefined}>
                        <label className="opt-main">
                          <input type="checkbox" checked={cfg.state.hasWebsite} onChange={(e) => cfg.setHasWebsite(e.target.checked)} />
                          <span className="opt-mark" aria-hidden="true" />
                          <span className="opt-text">
                            <span className="opt-name">I already have a website</span>
                            <span className="opt-sum">Add-ons and SEO services can then be applied to your existing site.</span>
                          </span>
                        </label>
                      </div>
                    </fieldset>
                  </div>
                )}

                {s.kind === 'items' && s.category && <OptionList category={s.category} cfg={cfg} noneLabel={s.noneLabel} />}

                {s.kind === 'review' && <ProposalForm cfg={cfg} responseTime={responseTime} />}

                {s.kind !== 'review' && (
                  <div className="cfg-nav">
                    <button type="button" className="btn btn-ghost" onClick={() => go(i - 1)} disabled={i === 0}>
                      Back
                    </button>
                    <button type="button" className="btn" onClick={() => go(i + 1)}>
                      {i === reviewIndex - 1 ? 'Review & request' : `Next: ${configSteps[i + 1]?.title}`}
                    </button>
                  </div>
                )}
              </animated.section>
            );
          })}
        </div>
      </div>

      <aside className="cfg-aside glass" aria-label="Estimate summary" data-lenis-prevent>
        <EstimateSummary cfg={cfg} onRequest={requestProposal} />
      </aside>

      {/* Mobile: persistent bar + expandable summary sheet */}
      <div className="cfg-bar glass glass-strong">
        <div>
          <span className="cfg-bar-label">First month</span>
          <span className="cfg-bar-total num">
            {cfg.result.firstMonth.count === 0 ? formatMoney(0, cfg.state.currency) : <AnimatedAmount value={cfg.result.firstMonth.amount} currency={cfg.state.currency} />}
            {cfg.result.firstMonth.hasQuote && <small> + quote</small>}
          </span>
        </div>
        <button type="button" className="btn btn-small" onClick={() => sheetRef.current?.showModal()} aria-haspopup="dialog">
          Summary ({cfg.state.selections.length})
        </button>
      </div>
      <dialog
        ref={sheetRef}
        className="cfg-sheet"
        aria-label="Estimate summary"
        onClick={(e) => {
          if (e.target === sheetRef.current) sheetRef.current?.close();
        }}
      >
        <div className="cfg-sheet-inner" data-lenis-prevent>
          <button type="button" className="cfg-sheet-close" onClick={() => sheetRef.current?.close()}>
            Close
          </button>
          <EstimateSummary cfg={cfg} onRequest={requestProposal} compact />
        </div>
      </dialog>
    </div>
  );
}
