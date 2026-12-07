/**
 * Shared enquiry submit helper for React form islands.
 * Primary: Google Apps Script (emails info@ + damnart.seo@ with IST + attribution rules)
 * Backup: /api/contact (Resend / Web3Forms / FormSubmit) when available
 */
import { buildFormLeadPayload, postLeadEvent } from './appsScript'

export type EnquiryPayload = {
  type: 'quote' | 'inquiry' | 'subscribe'
  name?: string
  company?: string
  email: string
  phone?: string
  city?: string
  service?: string
  details?: string
  message?: string
  /** Honeypot – must stay empty */
  website?: string
}

const TO = 'info@itcindia.org'

const FORM_NAME: Record<EnquiryPayload['type'], string> = {
  quote: 'quote-modal',
  inquiry: 'inquiry',
  subscribe: 'subscribe',
}

async function sendViaFormSubmit(payload: EnquiryPayload): Promise<void> {
  const subject =
    payload.type === 'subscribe'
      ? 'Subscribe to ITC India updates'
      : payload.type === 'inquiry'
        ? 'Inquiry for Testing & Certification'
        : 'Testing quote request'

  const message = [
    `Type: ${payload.type}`,
    `Name: ${payload.name || ''}`,
    `Company: ${payload.company || ''}`,
    `Email: ${payload.email}`,
    `Phone: ${payload.phone || ''}`,
    `City: ${payload.city || ''}`,
    `Category: ${payload.service || ''}`,
    `Page: ${typeof window !== 'undefined' ? window.location.href : ''}`,
    '',
    payload.message || payload.details || '',
  ].join('\n')

  const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TO)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      _subject: `[ITC India] ${subject}`,
      _replyto: payload.email,
      message,
    }),
  })
  if (!res.ok) {
    throw new Error('Could not send the enquiry. Please email info@itcindia.org.')
  }
}

async function notifyAppsScript(payload: EnquiryPayload): Promise<void> {
  const fields: Record<string, string> = {
    type: payload.type,
    name: payload.name || '',
    company: payload.company || '',
    email: payload.email,
    phone: payload.phone || '',
    city: payload.city || '',
    service: payload.service || '',
    details: payload.details || '',
    message: payload.message || '',
  }
  await postLeadEvent(buildFormLeadPayload(FORM_NAME[payload.type] || payload.type, fields))
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<void> {
  // Honeypot filled → pretend success, send nothing
  if (payload.website) return

  // Primary delivery: Apps Script (both inboxes)
  await notifyAppsScript(payload)

  // Optional backup via Vercel / FormSubmit — never fail the user if Apps Script already ran
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...payload,
        page: typeof window !== 'undefined' ? window.location.href : '',
      }),
    })
    if (res.ok) return
    if (res.status === 404) {
      // Local dev has no Vercel API — already emailed via Apps Script
      return
    }
  } catch {
    try {
      await sendViaFormSubmit(payload)
    } catch {
      /* Apps Script is source of truth */
    }
  }
}

export function goToThankYou() {
  window.location.assign('/thank-you/')
}
