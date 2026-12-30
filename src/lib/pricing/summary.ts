/** Plain-text and HTML renderings of an estimate — used for copy, download and email. */
import { site } from '@/config/site';
import { exclusions, pricingDisclaimer } from '@/config/commerce';
import { formatMoney } from './money';
import type { Estimate, EstimateLine, Totals } from './engine';

export function totalLabel(t: Totals, currency: Estimate['currency']): string {
  if (t.count === 0) return formatMoney(0, currency);
  if (t.amount === 0 && t.hasQuote) return 'By quotation';
  const range = t.upTo > t.amount ? `${formatMoney(t.amount, currency)}–${formatMoney(t.upTo, currency)}` : formatMoney(t.amount, currency);
  const prefix = t.from && t.upTo === t.amount ? 'from ' : '';
  const quote = t.hasQuote ? ' + quoted items' : '';
  return `${prefix}${range}${quote}`;
}

export function lineLabel(line: EstimateLine, currency: Estimate['currency']): string {
  if (line.status === 'included') return `Included${line.includedBy ? ` in ${line.includedBy.name}` : ''}`;
  if (line.status === 'quote') return 'Request a quote';
  const per = line.item.billing === 'monthly' ? ' / month' : '';
  const range =
    line.totalUpTo > line.total
      ? `${formatMoney(line.total, currency)}–${formatMoney(line.totalUpTo, currency)}`
      : formatMoney(line.total, currency);
  return `${line.from && line.totalUpTo === line.total ? 'from ' : ''}${range}${per}`;
}

function lineName(line: EstimateLine): string {
  return line.item.quantity ? `${line.item.name} × ${line.qty} ${line.item.quantity.unit}${line.qty === 1 ? '' : 's'}` : line.item.name;
}

export function estimateToText(e: Estimate, opts: { reference?: string; date?: Date } = {}): string {
  const date = (opts.date ?? new Date()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const rows = (billing: 'once' | 'monthly') =>
    e.lines
      .filter((l) => l.item.billing === billing)
      .map((l) => `  • ${lineName(l)} — ${lineLabel(l, e.currency)}`)
      .join('\n') || '  —';
  const parts = [
    `${site.name.toUpperCase()} — PROJECT ESTIMATE`,
    `${date}${opts.reference ? ` · Ref ${opts.reference}` : ''} · ${e.currency}`,
    '',
    'ONE-TIME',
    rows('once'),
    `  Subtotal: ${totalLabel(e.oneTime, e.currency)}`,
    '',
    'MONTHLY',
    rows('monthly'),
    `  Subtotal: ${totalLabel(e.monthly, e.currency)} per month`,
    '',
    `ESTIMATED FIRST-MONTH INVESTMENT: ${totalLabel(e.firstMonth, e.currency)}`,
  ];
  if (e.schedule.length) {
    parts.push('', `PAYMENT (${e.paymentTerm?.title ?? ''})`);
    for (const s of e.schedule) parts.push(`  ${s.percent}% ${s.label.toLowerCase()} — ${formatMoney(s.amount, e.currency)}`);
  }
  if (e.warnings.length) {
    parts.push('', 'NOTES');
    for (const w of e.warnings) parts.push(`  ! ${w.message}`);
  }
  parts.push('', pricingDisclaimer, `Not included: ${exclusions.join('; ')}.`);
  return parts.join('\n');
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A self-contained, printable, branded HTML estimate. */
export function estimateToHtml(e: Estimate, opts: { reference?: string; date?: Date; clientName?: string } = {}): string {
  const date = (opts.date ?? new Date()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const table = (billing: 'once' | 'monthly', title: string, total: Totals) => {
    const rows = e.lines.filter((l) => l.item.billing === billing);
    if (!rows.length) return '';
    return `<section><h2>${title}</h2><table>${rows
      .map((l) => `<tr><td>${esc(lineName(l))}</td><td class="r">${esc(lineLabel(l, e.currency))}</td></tr>`)
      .join('')}<tr class="t"><td>Subtotal</td><td class="r">${esc(totalLabel(total, e.currency))}${billing === 'monthly' ? ' / month' : ''}</td></tr></table></section>`;
  };
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(site.name)} — Project estimate</title>
<style>
body{margin:0;background:#F5F1E8;color:#111113;font:15px/1.55 Manrope,system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:56px 40px}
.mark{font:600 40px/1 "Space Grotesk",system-ui,sans-serif;letter-spacing:-.04em}.mark i{color:#651D32;font-style:normal}
.sig{font:italic 18px "Instrument Serif",Georgia,serif;color:#651D32;margin-left:6px}
.meta{margin:28px 0 40px;padding:14px 0;border-block:1px solid #11111333;display:flex;justify-content:space-between;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
h1{font:400 44px/1.05 "Instrument Serif",Georgia,serif;margin:0 0 8px}
h2{font:600 12px/1 "Space Grotesk",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.14em;margin:36px 0 10px;color:#651D32}
table{width:100%;border-collapse:collapse}td{padding:10px 0;border-bottom:1px solid #1111131f;vertical-align:top}.r{text-align:right;white-space:nowrap;padding-left:24px}
.t td{font-weight:700;border-bottom:2px solid #111113}
.total{margin-top:40px;padding:28px;background:#111113;color:#F5F1E8;display:flex;justify-content:space-between;align-items:baseline;gap:24px}
.total strong{font:500 32px/1 "Space Grotesk",system-ui,sans-serif;letter-spacing:-.03em}
.fine{margin-top:36px;font-size:12.5px;color:#4a463f}
@media print{body{background:#fff}main{padding:0}}
</style></head><body><main>
<div><span class="mark">evolve<i>.</i></span><span class="sig">by ennie</span></div>
<div class="meta"><span>Project estimate${opts.reference ? ` · ${esc(opts.reference)}` : ''}</span><span>${esc(date)} · ${e.currency}</span></div>
<h1>${opts.clientName ? `Prepared for ${esc(opts.clientName)}` : 'Your configured project'}</h1>
${table('once', 'One-time investment', e.oneTime)}
${table('monthly', 'Monthly services', e.monthly)}
<div class="total"><span>Estimated first-month investment</span><strong>${esc(totalLabel(e.firstMonth, e.currency))}</strong></div>
${e.schedule.length ? `<h2>Payment — ${esc(e.paymentTerm?.title ?? '')}</h2><table>${e.schedule.map((s) => `<tr><td>${s.percent}% ${esc(s.label.toLowerCase())}</td><td class="r">${esc(formatMoney(s.amount, e.currency))}</td></tr>`).join('')}</table>` : ''}
${e.warnings.length ? `<h2>Notes</h2><ul>${e.warnings.map((w) => `<li>${esc(w.message)}</li>`).join('')}</ul>` : ''}
<p class="fine">${esc(pricingDisclaimer)}<br>Not included: ${esc(exclusions.join('; '))}.</p>
<p class="fine">${esc(site.name)} · ${esc(site.location.statement)}</p>
</main></body></html>`;
}
