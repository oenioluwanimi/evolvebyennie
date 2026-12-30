import { useEffect, useRef, useState } from 'react';
import { TextField, TextArea, SelectField, Consent, Honeypot } from '@/components/forms/Field';
import { proposalRequest, fieldErrors as flatten, type EnquiryResponse } from '@/lib/validation/enquiry';
import { submitEnquiry } from '@/lib/forms/client';
import { industryOptions, timelines } from '@/data/forms';
import { goals as goalList } from '@/data/studio';
import { lineLabel, totalLabel } from '@/lib/pricing/summary';
import type { Configurator } from './useConfigurator';

type Phase = 'details' | 'confirm' | 'sent';

const blank = { name: '', business: '', email: '', phone: '', location: '', industry: '', existingWebsite: '', timeline: '', details: '', consent: false, company_url: '' };

export default function ProposalForm({ cfg, responseTime }: { cfg: Configurator; responseTime: string }) {
  const [phase, setPhase] = useState<Phase>('details');
  const [v, setV] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<EnquiryResponse | null>(null);
  const startedAt = useRef(Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { result: e, state } = cfg;

  useEffect(() => {
    headingRef.current?.focus();
  }, [phase]);

  const set = (k: keyof typeof blank) => (val: string | boolean) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: '' }));
  };

  const payload = () => ({
    type: 'proposal' as const,
    ...v,
    currency: state.currency,
    hasExistingWebsite: state.hasWebsite || Boolean(v.existingWebsite),
    goals: state.goals,
    selections: state.selections,
    startedAt: startedAt.current,
  });

  const toConfirm = (ev: { preventDefault(): void }) => {
    ev.preventDefault();
    const parsed = proposalRequest.safeParse(payload());
    if (!parsed.success) {
      setErrors(flatten(parsed.error));
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setErrors({});
    setPhase('confirm');
  };

  const send = async () => {
    const parsed = proposalRequest.safeParse(payload());
    if (!parsed.success) {
      setErrors(flatten(parsed.error));
      setPhase('details');
      return;
    }
    setSending(true);
    const res = await submitEnquiry(parsed.data);
    setSending(false);
    setResult(res);
    if (res.ok) setPhase('sent');
    else if (res.fieldErrors) {
      setErrors(res.fieldErrors);
      setPhase('details');
    }
  };

  if (!e.lines.length) {
    return (
      <div className="pf-empty">
        <p className="serif">Your estimate is empty.</p>
        <p>Choose at least one service, then return here to request a written proposal.</p>
      </div>
    );
  }

  if (phase === 'sent' && result?.ok) {
    return (
      <div className="ef-done" role="status">
        <h3 ref={headingRef} tabIndex={-1} className="ef-done-title">
          {result.mode === 'development' ? (
            <>
              Logged locally — <span className="serif">not sent.</span>
            </>
          ) : (
            <>
              Proposal request received. <span className="serif">Thank you.</span>
            </>
          )}
        </h3>
        {result.mode === 'development' ? (
          <p>
            Development mode: your configuration (reference <strong>{result.reference}</strong>) was validated, re-priced on the server and written to the console. No email
            provider is configured, so it was not delivered.
          </p>
        ) : (
          <p>
            Reference <strong>{result.reference}</strong>. We will review your configuration and reply {responseTime} with questions or a written proposal.
            {result.acknowledgementSent ? ' A copy of your estimate has been emailed to you.' : ''}
          </p>
        )}
      </div>
    );
  }

  if (phase === 'confirm') {
    const rows: [string, string][] = [
      ['Name', v.name],
      ['Business', v.business],
      ['Email', v.email],
      ['Phone / WhatsApp', v.phone || '—'],
      ['Location', v.location],
      ['Industry', v.industry],
      ['Existing website', v.existingWebsite || (state.hasWebsite ? 'Yes' : 'None')],
      ['Goals', state.goals.map((g) => goalList.find((x) => x.id === g)?.label ?? g).join(' ') || '—'],
      ['Timeline', v.timeline],
      ['Additional details', v.details || '—'],
    ];
    return (
      <div className="pf-confirm">
        <h3 ref={headingRef} tabIndex={-1} className="pf-h">
          Check everything <span className="serif">before sending.</span>
        </h3>
        <dl className="pf-dl">
          {rows.map(([k, val]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{val}</dd>
            </div>
          ))}
        </dl>
        <div className="pf-lines">
          <p className="sum-label">Selected services ({state.currency})</p>
          <ul>
            {e.lines.map((l) => (
              <li key={l.item.id}>
                <span>
                  {l.item.name}
                  {l.item.quantity ? ` × ${l.qty}` : ''}
                </span>
                <span>{lineLabel(l, e.currency)}</span>
              </li>
            ))}
          </ul>
          <p className="pf-total">
            Estimated first-month investment: <strong>{totalLabel(e.firstMonth, e.currency)}</strong>
          </p>
        </div>
        {result && !result.ok && (
          <div className="notice" data-kind="error" role="alert">
            <p>
              <strong>Not sent.</strong> {result.error}
            </p>
          </div>
        )}
        <div className="pf-actions">
          <button type="button" className="btn btn-signature" onClick={send} disabled={sending}>
            {sending ? 'Sending…' : 'Send proposal request'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setPhase('details')} disabled={sending}>
            Edit details
          </button>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} className="ef-form" onSubmit={toConfirm} noValidate>
      <h3 ref={headingRef} tabIndex={-1} className="pf-h">
        Where should we <span className="serif">send it?</span>
      </h3>
      <div className="ef-grid">
        <TextField label="Full name" name="name" required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <TextField label="Business name" name="business" required value={v.business} onChange={set('business')} error={errors.business} autoComplete="organization" />
        <TextField label="Email" name="email" type="email" inputMode="email" required value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        <TextField label="Phone or WhatsApp" name="phone" type="tel" inputMode="tel" value={v.phone} onChange={set('phone')} error={errors.phone} hint="Optional" autoComplete="tel" />
        <TextField label="Business location" name="location" required value={v.location} onChange={set('location')} error={errors.location} placeholder="e.g. Lekki, Lagos" autoComplete="address-level2" />
        <SelectField label="Industry" name="industry" required options={industryOptions} value={v.industry} onChange={set('industry')} error={errors.industry} />
        <TextField label="Existing website" name="existingWebsite" inputMode="url" value={v.existingWebsite} onChange={set('existingWebsite')} error={errors.existingWebsite} hint="Optional" autoComplete="url" />
        <SelectField label="Desired timeline" name="timeline" required options={timelines} value={v.timeline} onChange={set('timeline')} error={errors.timeline} />
      </div>
      <TextArea
        label="Anything else we should know?"
        name="details"
        rows={4}
        value={v.details}
        onChange={set('details')}
        error={errors.details}
        hint="Optional. Please do not include medical or other sensitive personal information."
      />
      {errors.selections && (
        <p className="field-error" role="alert">
          {errors.selections}
        </p>
      )}
      <Consent checked={v.consent} onChange={set('consent')} error={errors.consent} />
      <Honeypot value={v.company_url} onChange={set('company_url')} />
      <div className="pf-actions">
        <button type="submit" className="btn btn-signature">
          Review request
        </button>
        <p className="t-subtle t-small">You will be able to check everything before it is sent.</p>
      </div>
    </form>
  );
}
