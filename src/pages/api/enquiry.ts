import { siteOrigin } from '@/lib/seo/schema';
import type { APIRoute } from 'astro';
import { enquirySchema, fieldErrors, type EnquiryResponse } from '@/lib/validation/enquiry';
import { rateLimit } from '@/lib/security/rate-limit';
import { deliver, deliveryMode } from '@/lib/email/mailer';
import { normaliseSelections } from '@/lib/pricing/engine';

export const prerender = false;

const MAX_BYTES = 24_000;
const MIN_FILL_MS = 2500;

const json = (body: EnquiryResponse, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

function reference(): string {
  const d = new Date();
  const stamp = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36).toUpperCase().slice(0, 5).padStart(5, '0');
  return `EBE-${stamp}-${rand}`;
}

/**
 * Same-origin check. Behind adapters and proxies `request.url` may not carry the
 * public host, so the browser's Origin is compared with the Host / X-Forwarded-Host
 * headers and the configured site URL. Requests without an Origin header (non-browser)
 * pass here and still face validation, rate limiting and the honeypot.
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = [
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim(),
    request.headers.get('host'),
    new URL(request.url).host,
    siteOrigin ? new URL(siteOrigin).host : undefined,
  ];
  return allowed.some((h) => h && h === host);
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Same-origin only
  if (!isSameOrigin(request)) {
    return json({ ok: false, error: 'This form can only be submitted from our website.' }, 403);
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ ok: false, error: 'Unsupported request.' }, 415);
  }

  let ip = 'unknown';
  try {
    ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || clientAddress || 'unknown';
  } catch {
    /* clientAddress unavailable in some environments */
  }
  const limit = rateLimit(`enquiry:${ip}`);
  if (!limit.ok) {
    return json({ ok: false, error: 'You have sent several enquiries in a short time. Please try again a little later.' }, 429, { 'Retry-After': String(limit.retryAfter) });
  }

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ ok: false, error: 'That submission is too large.' }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'We could not read that submission.' }, 400);
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, error: 'Please check the highlighted fields.', fieldErrors: fieldErrors(parsed.error) }, 422);
  }
  const enquiry = parsed.data;

  // Spam signals: filled honeypot or inhumanly fast completion. Respond neutrally, deliver nothing.
  const tooFast = enquiry.startedAt !== undefined && Date.now() - enquiry.startedAt < MIN_FILL_MS;
  if (enquiry.company_url || tooFast) {
    return json({ ok: false, error: 'Your submission could not be verified. Please wait a moment and try again.' }, 400);
  }

  if (enquiry.type === 'proposal') {
    // Never trust client-side totals: keep only valid, sellable selections and recompute later.
    enquiry.selections = normaliseSelections(enquiry.selections);
    if (!enquiry.selections.length) {
      return json({ ok: false, error: 'Please select at least one available service.', fieldErrors: { selections: 'Please select at least one available service.' } }, 422);
    }
  }

  if (deliveryMode() === 'unconfigured') {
    console.error('[enquiry] No delivery provider configured — submission refused.');
    return json({ ok: false, error: 'Our enquiry system is being set up and could not accept your message. Please try again soon.' }, 503);
  }

  const ref = reference();
  try {
    const result = await deliver(enquiry, ref);
    return json({ ok: true, mode: result.mode === 'development' ? 'development' : 'sent', reference: ref, acknowledgementSent: result.acknowledgementSent });
  } catch (err) {
    console.error('[enquiry] delivery failed', ref, err);
    return json({ ok: false, error: 'Something went wrong while sending your enquiry. Nothing was lost on your side — please try again in a moment.' }, 502);
  }
};

export const ALL: APIRoute = () => json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
