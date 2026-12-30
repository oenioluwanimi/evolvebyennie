/** Accessible form primitives: labels, hints and errors wired with aria-describedby. */
import { useId, type ReactNode } from 'react';

interface BaseProps {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
}

function useIds(name: string) {
  const id = useId();
  return { input: `${id}-${name}`, hint: `${id}-${name}-hint`, error: `${id}-${name}-error` };
}

function describedBy(ids: ReturnType<typeof useIds>, hint?: string, error?: string) {
  return [hint ? ids.hint : '', error ? ids.error : ''].filter(Boolean).join(' ') || undefined;
}

function Shell({ ids, label, hint, error, required, className, children }: BaseProps & { ids: ReturnType<typeof useIds>; children: ReactNode }) {
  return (
    <div className={`field ${className ?? ''}`} data-invalid={error ? 'true' : undefined}>
      <label className="field-label" htmlFor={ids.input}>
        {label}
        {required && <span className="req" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && <p className="field-hint" id={ids.hint}>{hint}</p>}
      {error && <p className="field-error" id={ids.error} role="alert">{error}</p>}
    </div>
  );
}

export function TextField(
  props: BaseProps & { type?: string; value: string; onChange: (v: string) => void; autoComplete?: string; placeholder?: string; inputMode?: 'text' | 'email' | 'tel' | 'url' },
) {
  const ids = useIds(props.name);
  return (
    <Shell {...props} ids={ids}>
      <input
        id={ids.input}
        name={props.name}
        className="input"
        type={props.type ?? 'text'}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        inputMode={props.inputMode}
        required={props.required}
        aria-required={props.required}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy(ids, props.hint, props.error)}
      />
    </Shell>
  );
}

export function TextArea(props: BaseProps & { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const ids = useIds(props.name);
  return (
    <Shell {...props} ids={ids}>
      <textarea
        id={ids.input}
        name={props.name}
        className="textarea"
        rows={props.rows ?? 5}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        required={props.required}
        aria-required={props.required}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy(ids, props.hint, props.error)}
      />
    </Shell>
  );
}

export function SelectField(props: BaseProps & { value: string; onChange: (v: string) => void; options: readonly string[]; placeholder?: string }) {
  const ids = useIds(props.name);
  return (
    <Shell {...props} ids={ids}>
      <select
        id={ids.input}
        name={props.name}
        className="select"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        required={props.required}
        aria-required={props.required}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={describedBy(ids, props.hint, props.error)}
      >
        <option value="">{props.placeholder ?? 'Choose…'}</option>
        {props.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function Consent({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  const ids = useIds('consent');
  return (
    <div className="field" data-invalid={error ? 'true' : undefined}>
      <label className="check" htmlFor={ids.input}>
        <input
          id={ids.input}
          type="checkbox"
          name="consent"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? ids.error : undefined}
          required
        />
        <span>
          I agree that Evolve by Ennie may use these details to respond to this enquiry, as described in the{' '}
          <a href="/privacy" target="_blank" rel="noopener">privacy notice</a>. We never sell your data or add you to mailing lists without asking.
        </span>
      </label>
      {error && <p className="field-error" id={ids.error} role="alert">{error}</p>}
    </div>
  );
}

/** Off-screen honeypot. Real people never see or fill it. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hp-field" aria-hidden="true">
      <label>
        Leave this field empty
        <input type="text" name="company_url" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
