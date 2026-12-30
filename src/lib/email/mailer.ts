/**
 * Delivery layer. Supported providers (configure via environment variables):
 *  - Resend (RESEND_API_KEY, ENQUIRY_TO_EMAIL, ENQUIRY_FROM_EMAIL)
 *  - Generic webhook (ENQUIRY_WEBHOOK_URL) — e.g. Make, Zapier, n8n or a CRM
 * Without either, development logs enquiries to the console; production refuses
 * submissions rather than pretend they were received.
 */
import { serverEnv } from '@/lib/env';
import type { Enquiry } from '@/lib/validation/enquiry';
import { acknowledgement, ownerNotification } from './templates';

export type DeliveryMode = 'resend' | 'webhook' | 'development' | 'unconfigured';

export function deliveryMode(): DeliveryMode {
  if (serverEnv('RESEND_API_KEY') && serverEnv('ENQUIRY_TO_EMAIL') && serverEnv('ENQUIRY_FROM_EMAIL')) return 'resend';
  if (serverEnv('ENQUIRY_WEBHOOK_URL')) return 'webhook';
  return import.meta.env.DEV ? 'development' : 'unconfigured';
}

async function resend(payload: { to: string; subject: string; html: string; text: string; replyTo?: string }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${serverEnv('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: serverEnv('ENQUIRY_FROM_EMAIL'),
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}

export interface DeliveryResult {
  delivered: boolean;
  mode: DeliveryMode;
  acknowledgementSent: boolean;
}

export async function deliver(enquiry: Enquiry, reference: string): Promise<DeliveryResult> {
  const mode = deliveryMode();
  const owner = ownerNotification(enquiry, reference);

  if (mode === 'resend') {
    await resend({ to: serverEnv('ENQUIRY_TO_EMAIL')!, ...owner, replyTo: enquiry.email });
    let acknowledgementSent = false;
    try {
      await resend({ to: enquiry.email, ...acknowledgement(enquiry, reference) });
      acknowledgementSent = true;
    } catch (err) {
      console.error('[enquiry] acknowledgement failed', reference, err);
    }
    return { delivered: true, mode, acknowledgementSent };
  }

  if (mode === 'webhook') {
    const { company_url: _hp, startedAt: _t, ...data } = enquiry;
    const res = await fetch(serverEnv('ENQUIRY_WEBHOOK_URL')!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(serverEnv('ENQUIRY_WEBHOOK_SECRET') ? { 'X-Webhook-Secret': serverEnv('ENQUIRY_WEBHOOK_SECRET')! } : {}) },
      body: JSON.stringify({ reference, receivedAt: new Date().toISOString(), enquiry: data, summary: owner.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
    return { delivered: true, mode, acknowledgementSent: false };
  }

  if (mode === 'development') {
    console.info(`\n[enquiry:development] ${reference}\n${owner.text}\n`);
    return { delivered: false, mode, acknowledgementSent: false };
  }

  return { delivered: false, mode, acknowledgementSent: false };
}
