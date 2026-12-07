/**
 * Forwards form / click events to Google Apps Script (ITC-Lead-Router.gs).
 * Set APPS_SCRIPT_WEBAPP_URL in Vercel env to the deployed /exec URL.
 */
const APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_WEBAPP_URL ||
  'https://script.google.com/macros/s/AKfycbzQz90ox90BTsRZxY-ekoCAdeMTWbZ5rvaPauTYPylkQfahH5ZBpk9xOb3RnLa_uEFmKQ/exec'

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Access-Control-Allow-Origin', '*')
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
  if (!APPS_SCRIPT_URL) {
    // Not configured yet — acknowledge so the site does not error
    return json(res, 200, { ok: true, skipped: true, reason: 'APPS_SCRIPT_WEBAPP_URL not set' })
  }

  try {
    const payload = await readBody(req)
    const upstream = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    })
    // Apps Script often returns 302 → text; treat 2xx/3xx as ok
    if (upstream.status >= 400) {
      const text = await upstream.text()
      console.error('[lead-event] Apps Script error', upstream.status, text.slice(0, 400))
      return json(res, 502, { ok: false, error: 'Apps Script request failed' })
    }
    return json(res, 200, { ok: true })
  } catch (err) {
    console.error('[lead-event]', err)
    return json(res, 500, { ok: false, error: 'Could not forward lead event' })
  }
}
