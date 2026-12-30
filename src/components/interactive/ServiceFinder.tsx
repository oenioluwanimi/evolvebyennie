import { useEffect, useRef, useState } from 'react';
import { animated, useTransition } from '@react-spring/web';
import { finderQuestions, recommend, type FinderAnswers } from '@/lib/finder';
import { goals, type GoalId } from '@/data/studio';
import { getItem } from '@/data/catalogue';
import { formatPrice } from '@/lib/pricing/money';
import { reactSprings } from '@/config/motion';
import './finder.css';

type Key = 'goal' | 'stage' | 'budget' | 'ongoing' | 'sells';
const order: Key[] = ['goal', 'stage', 'sells', 'budget', 'ongoing'];

const questions: Record<Key, { label: string; options: readonly { value: string; label: string }[] }> = {
  goal: { label: 'What would you most like to change?', options: goals.map((g) => ({ value: g.id, label: g.label })) },
  stage: finderQuestions.stage,
  budget: finderQuestions.budget,
  ongoing: finderQuestions.ongoing,
  sells: finderQuestions.sells,
};

export default function ServiceFinder() {
  const [answers, setAnswers] = useState<Partial<Record<Key, string>>>({});
  const [index, setIndex] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    const goal = new URLSearchParams(window.location.search).get('goal');
    if (goal && goals.some((g) => g.id === goal)) {
      setAnswers({ goal });
      setIndex(1);
    }
  }, []);

  useEffect(() => {
    if (mounted.current) headingRef.current?.focus({ preventScroll: true });
    mounted.current = true;
  }, [index]);

  const done = index >= order.length;
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transitions = useTransition(index, {
    initial: null,
    from: { opacity: 0, transform: 'translateY(24px)' },
    enter: { opacity: 1, transform: 'translateY(0px)' },
    leave: { opacity: 0, transform: 'translateY(-16px)', position: 'absolute' as const, left: 0, right: 0, top: 0 },
    config: reactSprings.gentle,
    immediate: reduced,
  });

  const choose = (key: Key, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setTimeout(() => setIndex((i) => i + 1), reduced ? 0 : 160);
  };

  const result = done
    ? recommend({
        goal: answers.goal as GoalId,
        stage: answers.stage as FinderAnswers['stage'],
        budget: answers.budget as FinderAnswers['budget'],
        ongoing: answers.ongoing as FinderAnswers['ongoing'],
        sells: answers.sells === 'yes',
      })
    : [];

  const configHref = `/pricing?items=${result.map((r) => r.id).join(',')}&goal=${answers.goal ?? ''}#configurator`;

  return (
    <div className="sf">
      <div className="sf-progress" aria-hidden="true">
        {order.map((k, i) => (
          <span key={k} className={i < index ? 'done' : i === index ? 'now' : ''} />
        ))}
      </div>
      <div className="sf-stage" aria-live="polite">
        {transitions((style, i) =>
          i < order.length ? (
            <animated.fieldset style={style} className="sf-q">
              <legend className="visually-hidden">{questions[order[i]!].label}</legend>
              <p className="eyebrow no-rule">
                Question {i + 1} of {order.length}
              </p>
              <h2 ref={i === index ? headingRef : undefined} tabIndex={-1} className="sf-h" aria-hidden="true">
                {questions[order[i]!].label}
              </h2>
              <div className="sf-options">
                {questions[order[i]!].options.map((o) => (
                  <label key={o.value} className="sf-opt">
                    <input type="radio" name={order[i]} value={o.value} checked={answers[order[i]!] === o.value} onChange={() => choose(order[i]!, o.value)} />
                    <span>{o.label}</span>
                  </label>
                ))}
              </div>
              {i > 0 && (
                <button type="button" className="sf-back" onClick={() => setIndex(i - 1)}>
                  ← Previous question
                </button>
              )}
            </animated.fieldset>
          ) : (
            <animated.div style={style} className="sf-result">
              <p className="eyebrow no-rule">Our suggestion</p>
              <h2 ref={headingRef} tabIndex={-1} className="sf-h">
                A sensible <span className="serif">place to start.</span>
              </h2>
              <ol className="sf-recs">
                {result.map((r, n) => {
                  const item = getItem(r.id)!;
                  return (
                    <li key={r.id}>
                      <span className="sf-n">{String(n + 1).padStart(2, '0')}</span>
                      <div>
                        <p className="sf-name">{item.name}</p>
                        <p className="sf-reason">{r.reason}</p>
                      </div>
                      <p className="sf-price">
                        {formatPrice(item.price.NGN, 'NGN')}
                        {item.billing === 'monthly' ? ' / month' : ''}
                      </p>
                    </li>
                  );
                })}
              </ol>
              <p className="sf-fine">Recommendations follow simple, published rules based on your answers. They are a starting point for conversation, not a quotation.</p>
              <div className="sf-ctas">
                <a className="btn btn-signature" href={configHref}>
                  Open in the configurator →
                </a>
                <a className="btn btn-ghost" href={`/start-a-project`}>
                  Talk it through with us
                </a>
                <button
                  type="button"
                  className="sf-back"
                  onClick={() => {
                    setAnswers({});
                    setIndex(0);
                  }}
                >
                  Start again
                </button>
              </div>
            </animated.div>
          ),
        )}
      </div>
    </div>
  );
}
