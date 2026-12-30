import { useEffect, useRef, useState } from 'react';
import { animated, useTransition } from '@react-spring/web';
import { TextField, TextArea, SelectField, Consent, Honeypot } from './Field';
import { enquirySchema, fieldErrors as flatten, type EnquiryResponse } from '@/lib/validation/enquiry';
import { submitEnquiry } from '@/lib/forms/client';
import { budgets, timelines, reviewChallenges } from '@/data/forms';
import { reactSprings } from '@/config/motion';
import './forms.css';

type Variant = 'project' | 'review' | 'contact';

interface Props {
  variant: Variant;
  /** Category ids → labels for the "services of interest" chooser (project variant). */
  serviceOptions?: { id: string; label: string }[];
  responseTime?: string;
}

type Values = Record<string, string | boolean | string[]>;

const initial: Record<Variant, Values> = {
  project: { name: '', email: '', phone: '', business: '', services: [], budget: '', timeline: '', website: '', message: '', consent: false, company_url: '' },
  review: { name: '', email: '', phone: '', business: '', websiteUrl: '', challenge: '', improvement: '', consent: false, company_url: '' },
  contact: { name: '', email: '', phone: '', business: '', subject: '', message: '', consent: false, company_url: '' },
};

const submitLabel: Record<Variant, string> = {
  project: 'Send project enquiry',
  review: 'Request my free review',
  contact: 'Send message',
};

export default function EnquiryForm({ variant, serviceOptions = [], responseTime = 'within two working days' }: Props) {
  const [values, setValues] = useState<Values>(initial[variant]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<EnquiryResponse | null>(null);
  const startedAt = useRef(Date.now());
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Prefill a service from ?service=websites
  useEffect(() => {
    if (variant !== 'project') return;
    const svc = new URLSearchParams(window.location.search).get('service');
    if (svc && serviceOptions.some((s) => s.id === svc)) setValues((v) => ({ ...v, services: [svc] }));
  }, [variant, serviceOptions]);

  const set = (key: string) => (v: string | boolean | string[]) => {
    setValues((prev) => ({ ...prev, [key]: v }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }));
  };
  const str = (k: string) => String(values[k] ?? '');

  const toggleService = (id: string) => {
    const list = (values.services as string[]) ?? [];
    set('services')(list.includes(id) ? list.filter((s) => s !== id) : [...list, id]);
  };

  async function onSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    const payload = { type: variant, ...values, startedAt: startedAt.current };
    const parsed = enquirySchema.safeParse(payload);
    if (!parsed.success) {
      const errs = flatten(parsed.error);
      setErrors(errs);
      // Move focus to the first invalid field
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setStatus('sending');
    const res = await submitEnquiry(parsed.data);
    setResult(res);
    if (res.ok) {
      setStatus('done');
      requestAnimationFrame(() => resultRef.current?.focus());
    } else {
      setStatus('error');
      if (res.fieldErrors) setErrors(res.fieldErrors);
    }
  }

  const transitions = useTransition(status === 'done', {
    initial: null,
    from: { opacity: 0, transform: 'translateY(16px)' },
    enter: { opacity: 1, transform: 'translateY(0px)' },
    leave: { opacity: 0, transform: 'translateY(-8px)', position: 'absolute' as const },
    config: reactSprings.gentle,
  });

  return (
    <div className="ef">
      {transitions((style, done) =>
        done && result?.ok ? (
          <animated.div style={style} className="ef-done" ref={resultRef} tabIndex={-1} role="status">
            <p className="eyebrow no-rule">{result.mode === 'development' ? 'Development mode' : 'Received'}</p>
            {result.mode === 'development' ? (
              <>
                <h2 className="ef-done-title">Logged locally — <span className="serif">not sent.</span></h2>
                <p>
                  The enquiry passed validation and was written to the server console with reference <strong>{result.reference}</strong>. No email
                  provider is configured yet, so nothing was delivered. See the README to connect one.
                </p>
              </>
            ) : (
              <>
                <h2 className="ef-done-title">
                  Thank you, {str('name').split(' ')[0]}. <span className="serif">We have it.</span>
                </h2>
                <p>
                  Your reference is <strong>{result.reference}</strong>. A real person will reply {responseTime}.
                  {result.acknowledgementSent ? ' A confirmation is on its way to your inbox.' : ''}
                </p>
                {variant === 'review' && (
                  <p className="t-subtle">The free review is a short, manual, preliminary assessment — not a comprehensive technical audit.</p>
                )}
              </>
            )}
            <a className="link link-underlined" href="/work">
              Meanwhile, explore our work →
            </a>
          </animated.div>
        ) : (
          <animated.form style={style} ref={formRef} className="ef-form" onSubmit={onSubmit} noValidate aria-busy={status === 'sending'}>
            {status === 'error' && result?.error && (
              <div className="notice" data-kind="error" role="alert">
                <p>
                  <strong>Not sent.</strong> {result.error}
                </p>
              </div>
            )}
            <div className="ef-grid">
              <TextField label="Full name" name="name" required value={str('name')} onChange={set('name')} error={errors.name} autoComplete="name" />
              <TextField label="Email" name="email" type="email" inputMode="email" required value={str('email')} onChange={set('email')} error={errors.email} autoComplete="email" />
              <TextField
                label={variant === 'review' ? 'Business name' : 'Business name'}
                name="business"
                required={variant === 'review'}
                value={str('business')}
                onChange={set('business')}
                error={errors.business}
                autoComplete="organization"
              />
              <TextField label="Phone or WhatsApp" name="phone" type="tel" inputMode="tel" value={str('phone')} onChange={set('phone')} error={errors.phone} autoComplete="tel" hint="Optional" />
            </div>

            {variant === 'project' && (
              <>
                <fieldset className="ef-services">
                  <legend className="field-label">What can we help with?</legend>
                  <div className="ef-chips">
                    {serviceOptions.map((s) => (
                      <label key={s.id} className="ef-chip">
                        <input type="checkbox" checked={(values.services as string[]).includes(s.id)} onChange={() => toggleService(s.id)} />
                        <span>{s.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="ef-grid">
                  <SelectField label="Approximate budget" name="budget" options={budgets} value={str('budget')} onChange={set('budget')} error={errors.budget} />
                  <SelectField label="Timeline" name="timeline" options={timelines} value={str('timeline')} onChange={set('timeline')} error={errors.timeline} />
                </div>
                <TextField label="Current website" name="website" inputMode="url" value={str('website')} onChange={set('website')} error={errors.website} hint="Optional — e.g. yourbusiness.com" autoComplete="url" />
                <TextArea
                  label="Tell us about the project"
                  name="message"
                  required
                  rows={6}
                  value={str('message')}
                  onChange={set('message')}
                  error={errors.message}
                  hint="What does your business do, what would you like to change, and what would success look like? Please do not include medical or other sensitive personal information."
                />
              </>
            )}

            {variant === 'review' && (
              <>
                <TextField label="Website address" name="websiteUrl" required inputMode="url" value={str('websiteUrl')} onChange={set('websiteUrl')} error={errors.websiteUrl} placeholder="yourbusiness.com" autoComplete="url" />
                <SelectField label="Main business challenge" name="challenge" required options={reviewChallenges} value={str('challenge')} onChange={set('challenge')} error={errors.challenge} />
                <TextArea label="What would you most like to improve?" name="improvement" required rows={4} value={str('improvement')} onChange={set('improvement')} error={errors.improvement} />
              </>
            )}

            {variant === 'contact' && (
              <>
                <TextField label="Subject" name="subject" required value={str('subject')} onChange={set('subject')} error={errors.subject} />
                <TextArea label="Message" name="message" required rows={6} value={str('message')} onChange={set('message')} error={errors.message} />
              </>
            )}

            <Consent checked={Boolean(values.consent)} onChange={set('consent')} error={errors.consent} />
            <Honeypot value={str('company_url')} onChange={set('company_url')} />

            <div className="ef-actions">
              <button type="submit" className="btn btn-signature" disabled={status === 'sending'}>
                {status === 'sending' ? (
                  <>
                    <span className="ef-spinner" aria-hidden="true" /> Sending…
                  </>
                ) : (
                  submitLabel[variant]
                )}
              </button>
              <p className="t-subtle t-small">We reply {responseTime}.</p>
            </div>
          </animated.form>
        ),
      )}
    </div>
  );
}
