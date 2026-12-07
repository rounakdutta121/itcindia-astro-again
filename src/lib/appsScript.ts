/**
 * Posts lead / click events to Google Apps Script (ITC-Lead-Router.gs).
 * Uses a direct browser POST (text/plain) so it works on local `astro dev`
 * and on Vercel without depending on /api/* being available.
 */

import { getMarketingAttribution, type MarketingAttribution } from './attribution'

/** Deployed Web App URL (Anyone). Override with PUBLIC_APPS_SCRIPT_WEBAPP_URL if needed. */
export const APPS_SCRIPT_WEBAPP_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as ImportMeta & { env?: Record<string, string> }).env?.PUBLIC_APPS_SCRIPT_WEBAPP_URL) ||
  'https://script.google.com/macros/s/AKfycbzQz90ox90BTsRZxY-ekoCAdeMTWbZ5rvaPauTYPylkQfahH5ZBpk9xOb3RnLa_uEFmKQ/exec'

export type LeadFormEvent = {
  event: 'form'
  form: string
  type?: string
  page: string
  fields: Record<string, string>
  attribution: MarketingAttribution
}

export type LeadClickEvent = {
  event: 'click'
  button: 'call' | 'email' | 'whatsapp'
  page: string
  attribution: MarketingAttribution
}

/**
 * Deliver payload to Apps Script.
 * text/plain avoids a CORS preflight; GAS still parses JSON from postData.contents.
 */
export async function postLeadEvent(payload: LeadFormEvent | LeadClickEvent): Promise<void> {
  const body = JSON.stringify(payload)

  // 1) Direct to Apps Script (primary — works everywhere)
  try {
    const res = await fetch(APPS_SCRIPT_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      redirect: 'follow',
    })
    // Readable JSON response (some browsers / deployments allow it)
    if (res.ok) {
      const text = await res.text().catch(() => '')
      if (text) {
        try {
          const data = JSON.parse(text) as { ok?: boolean; error?: string }
          if (data.ok === false) throw new Error(data.error || 'Apps Script rejected the lead')
        } catch (err) {
          if (err instanceof SyntaxError) {
            // HTML/redirect body but HTTP 200 — treat as delivered
            return
          }
          throw err
        }
      }
      return
    }
  } catch (err) {
    // CORS often blocks reading the GAS response even when the POST was accepted.
    // Fall through to the Vercel proxy; if that also fails, rethrow below only if both fail.
    console.warn('[appsScript] direct POST issue (may still have delivered)', err)
  }

  // 2) Vercel proxy backup (when /api/lead-event is deployed)
  try {
    const res = await fetch('/api/lead-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body,
    })
    if (res.ok || res.status === 204) return
    if (res.status === 404) {
      // Local astro dev — direct POST above is the real path; assume delivered if no throw
      return
    }
    const err = await res.text().catch(() => '')
    throw new Error(err || `lead-event HTTP ${res.status}`)
  } catch (err) {
    if (err instanceof TypeError) {
      // Network / no API — direct path likely already hit Apps Script
      return
    }
    throw err
  }
}

export function buildFormLeadPayload(
  form: string,
  fields: Record<string, string>,
): LeadFormEvent {
  return {
    event: 'form',
    form,
    type: fields.type || form,
    page: typeof window !== 'undefined' ? window.location.href : '',
    fields,
    attribution: getMarketingAttribution(),
  }
}
