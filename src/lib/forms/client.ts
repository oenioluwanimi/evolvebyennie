import type { EnquiryInput, EnquiryResponse } from '@/lib/validation/enquiry';

export async function submitEnquiry(data: EnquiryInput): Promise<EnquiryResponse> {
  try {
    const res = await fetch('/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = (await res.json().catch(() => null)) as EnquiryResponse | null;
    if (!body) return { ok: false, error: `The server responded unexpectedly (${res.status}). Please try again.` };
    return body;
  } catch {
    return { ok: false, error: 'We could not reach the server. Please check your connection and try again.' };
  }
}
