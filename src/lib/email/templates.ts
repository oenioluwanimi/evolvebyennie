/** Plain, robust email bodies (HTML + text). All user input is escaped. */
import { site } from '@/config/site';
import { estimate } from '@/lib/pricing/engine';
import { estimateToHtml, estimateToText } from '@/lib/pricing/summary';
import type { Enquiry } from '@/lib/validation/enquiry';

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const typeLabel: Record<Enquiry['type'], string> = {
  project: 'New project enquiry',
  review: 'Free website review request',
  contact: 'New message',
  proposal: 'Configured project — proposal request',
};

function fields(e: Enquiry): [string, string][] {
  const rows: [string, string][] = [
    ['Name', e.name],
    ['Email', e.email],
    ['Phone / WhatsApp', e.phone],
    ['Business', e.business],
  ];
  if (e.type === 'project') rows.push(['Services', e.services.join(', ')], ['Budget', e.budget], ['Timeline', e.timeline], ['Website', e.website], ['Message', e.message]);
  if (e.type === 'review') rows.push(['Website', e.websiteUrl], ['Main challenge', e.challenge], ['Desired improvement', e.improvement]);
  if (e.type === 'contact') rows.push(['Subject', e.subject], ['Message', e.message]);
  if (e.type === 'proposal')
    rows.push(
      ['Location', e.location],
      ['Industry', e.industry],
      ['Existing website', e.existingWebsite || (e.hasExistingWebsite ? 'Yes (no URL given)' : 'None')],
      ['Goals', e.goals.join(', ')],
      ['Timeline', e.timeline],
      ['Details', e.details],
    );
  return rows.filter(([, v]) => v);
}

export function ownerNotification(e: Enquiry, reference: string) {
  const subject = `${typeLabel[e.type]} · ${e.business || e.name} · ${reference}`;
  const rows = fields(e);
  let text = `${typeLabel[e.type]} (${reference})\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}`;
  let estimateHtml = '';
  if (e.type === 'proposal') {
    const est = estimate(e.selections, e.currency, { hasExistingWebsite: e.hasExistingWebsite });
    text += `\n\n${estimateToText(est, { reference })}`;
    estimateHtml = estimateToHtml(est, { reference, clientName: e.business });
  }
  const html = `<div style="font:15px/1.6 system-ui,sans-serif;color:#111113">
<h2 style="font-weight:600">${esc(typeLabel[e.type])}</h2><p style="color:#651D32">Reference ${esc(reference)}</p>
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>
${estimateHtml ? '<hr><p>The full configured estimate (recalculated on the server) follows.</p>' : ''}</div>${estimateHtml}`;
  return { subject, text, html };
}

export function acknowledgement(e: Enquiry, reference: string) {
  const subject = `We have received your ${e.type === 'review' ? 'website review request' : 'enquiry'} — ${site.name}`;
  const lines = [
    `Hello ${e.name.split(' ')[0]},`,
    '',
    `Thank you for contacting ${site.name}. This is a confirmation that your ${e.type === 'review' ? 'request for a free preliminary website review' : 'enquiry'} has reached us (reference ${reference}).`,
    '',
    `A real person reads every message. We aim to reply ${site.contact.responseTime}.`,
    e.type === 'proposal'
      ? 'Your configured estimate is attached below for your records. Please remember it is a non-binding estimate; we will confirm scope and pricing in writing.'
      : '',
    e.type === 'review'
      ? 'Please note: the free review is a short, manual, preliminary assessment — not a comprehensive technical audit.'
      : '',
    '',
    'Warm regards,',
    site.name,
    site.location.statement,
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
  let html = `<div style="font:15px/1.65 system-ui,sans-serif;color:#111113;max-width:560px">${lines.map((l) => (l ? `<p style="margin:0 0 10px">${esc(l)}</p>` : '')).join('')}</div>`;
  if (e.type === 'proposal') html += estimateToHtml(estimate(e.selections, e.currency, { hasExistingWebsite: e.hasExistingWebsite }), { reference, clientName: e.business });
  return { subject, text: lines.join('\n'), html };
}
