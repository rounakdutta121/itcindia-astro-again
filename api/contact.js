/**
 * Vercel serverless enquiry endpoint (GO-LIVE check #1).
 * Accepts quote / footer inquiry / subscribe payloads, honeypot-checks them,
 * emails info@itcindia.org, then the client redirects to /thank-you/.
 *
 * Delivery (first match wins):
 *   1. RESEND_API_KEY  → Resend API
 *   2. WEB3FORMS_ACCESS_KEY → Web3Forms
 *   3. FormSubmit AJAX to CONTACT_TO (default info@itcindia.org)
 */
const TO = process.env.CONTACT_TO || 'info@itcindia.org'
const FROM = process.env.CONTACT_FROM || 'ITC India Website <onboarding@resend.dev>'

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

function buildEmail(payload) {
  const type = String(payload.type || 'quote')
  const subjectMap = {
    quote: 'Testing quote request',
    inquiry: 'Inquiry for Testing & Certification',
    subscribe: 'Subscribe to ITC India updates',
  }
  const subject = subjectMap[type] || 'Website enquiry'
  const lines = [
    `Type: ${type}`,
    `Name: ${payload.name || ''}`,
    `Company: ${payload.company || ''}`,
    `Email: ${payload.email || ''}`,
    `Phone: ${payload.phone || ''}`,
    `City: ${payload.city || ''}`,
    `Category: ${payload.service || ''}`,
    '',
    String(payload.message || payload.details || ''),
  ]
  return { subject, text: lines.join('\n') }
}

async function sendResend({ subject, text, replyTo }) {
  const key = process.env.RESEND_API_KEY
  if (!key) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      reply_to: replyTo || undefined,
      subject: `[ITC India] ${subject}`,
      text,
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Resend failed: ${res.status} ${err}`)
  }
  return true
}

async function sendWeb3Forms(payload, { subject, text }) {
  const key = process.env.WEB3FORMS_ACCESS_KEY
  if (!key) return false
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: key,
      subject: `[ITC India] ${subject}`,
      from_name: payload.name || 'ITC India website',
      email: payload.email || TO,
      message: text,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.success === false) {
    throw new Error(`Web3Forms failed: ${JSON.stringify(data)}`)
  }
  return true
}

async function sendFormSubmit({ subject, text, replyTo }) {
  const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TO)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      _subject: `[ITC India] ${subject}`,
      _replyto: replyTo || TO,
      message: text,
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`FormSubmit failed: ${res.status} ${err}`)
  }
  return true
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    return json(res, 204, {})
  }
  if (req.method !== 'POST') {
    return json(res, 405, { ok: false, error: 'Method not allowed' })
  }

  try {
    const payload = await readBody(req)

    // Honeypot – bots fill this; humans never see it
    if (payload.website || payload.company_url) {
      return json(res, 200, { ok: true, skipped: true })
    }

    const email = String(payload.email || '').trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(res, 400, { ok: false, error: 'A valid email is required.' })
    }
    if (payload.type !== 'subscribe') {
      const hasMessage = String(payload.message || payload.details || '').trim()
      const hasName = String(payload.name || '').trim()
      if (!hasName || !hasMessage) {
        return json(res, 400, { ok: false, error: 'Name and message are required.' })
      }
    }

    const mail = buildEmail(payload)
    const replyTo = email

    if (await sendResend({ ...mail, replyTo })) {
      return json(res, 200, { ok: true, via: 'resend' })
    }
    if (await sendWeb3Forms(payload, mail)) {
      return json(res, 200, { ok: true, via: 'web3forms' })
    }
    await sendFormSubmit({ ...mail, replyTo })
    return json(res, 200, { ok: true, via: 'formsubmit' })
  } catch (err) {
    console.error('[api/contact]', err)
    return json(res, 500, {
      ok: false,
      error: 'Could not send the enquiry. Please email info@itcindia.org.',
    })
  }
}
