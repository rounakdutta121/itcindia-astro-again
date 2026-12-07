/**
 * ITC India — Lead & click router (Google Apps Script)
 * ----------------------------------------------------------------
 * SETUP
 * 1. https://script.google.com → New project → paste this file
 * 2. Deploy → New deployment → Type: Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 3. Copy the Web App URL into Vercel env:
 *      APPS_SCRIPT_WEBAPP_URL=https://script.google.com/macros/s/XXXX/exec
 * 4. (Optional) Edit OPS_TO / SEO_TO below
 *
 * EVENTS (JSON POST body)
 *   { "event": "form",  ...form fields + page + attribution }
 *   { "event": "click", "button": "call"|"email"|"whatsapp", "page": "...", "attribution": {...} }
 *
 * RULES
 * - Form → email both SEO_TO and OPS_TO
 * - Marketing attribution (gclid, utm_*, etc.) → SEO_TO only
 * - Call / email / WhatsApp clicks → SEO_TO only, and only when gclid is present
 */

var SEO_TO = 'damnart.seo@gmail.com'
var OPS_TO = 'info@itcindia.org'
var FROM_NAME = 'ITC India Website'

function doPost(e) {
  try {
    var data = parseBody_(e)
    var eventType = String(data.event || 'form').toLowerCase()

    if (eventType === 'click') {
      handleClick_(data)
    } else {
      handleForm_(data)
    }

    return json_({ ok: true })
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) })
  }
}

function doGet() {
  return ContentService.createTextOutput(
    'ITC India lead router is live. POST JSON with event=form or event=click.',
  ).setMimeType(ContentService.MimeType.TEXT)
}

/** ---------- handlers ---------- */

function handleForm_(data) {
  var when = istNow_()
  var formName = String(data.form || data.type || 'quote')
  var page = String(data.page || data.pageUrl || '')
  var fields = data.fields || data
  var attr = data.attribution || {}

  var subject =
    '[ITC Lead] ' + formLabel_(formName) + (page ? ' — ' + shortPage_(page) : '')

  var opsBody = [
    'New website form submission',
    '',
    'Time (IST): ' + when,
    'Form: ' + formLabel_(formName),
    'Page: ' + page,
    '',
    '—— Fields ——',
    formatFields_(fields),
    '',
    '— ITC India website',
  ].join('\n')

  var seoBody = [
    opsBody,
    '',
    '—— Marketing attribution (SEO only) ——',
    formatAttribution_(attr),
  ].join('\n')

  // Operations: form details only (no ads attribution)
  MailApp.sendEmail({
    to: OPS_TO,
    subject: subject,
    body: opsBody,
    name: FROM_NAME,
    replyTo: String(fields.email || fields.Email || '') || undefined,
  })

  // SEO: same lead + attribution block
  MailApp.sendEmail({
    to: SEO_TO,
    subject: subject,
    body: seoBody,
    name: FROM_NAME,
    replyTo: String(fields.email || fields.Email || '') || undefined,
  })
}

function handleClick_(data) {
  var attr = data.attribution || {}
  var gclid = String(attr.gclid || data.gclid || '').trim()
  if (!gclid) {
    // Rule: button-click alerts only when gclid is present
    return
  }

  var button = String(data.button || data.type || 'unknown').toLowerCase()
  var page = String(data.page || data.pageUrl || '')
  var when = istNow_()

  var subject = '[ITC Click] ' + buttonLabel_(button) + ' (gclid) — ' + shortPage_(page)
  var body = [
    'Paid-traffic contact button click',
    '',
    'Time (IST): ' + when,
    'Button: ' + buttonLabel_(button),
    'Page: ' + page,
    '',
    '—— Marketing attribution ——',
    formatAttribution_(attr),
    '',
    '— ITC India website',
  ].join('\n')

  MailApp.sendEmail({
    to: SEO_TO,
    subject: subject,
    body: body,
    name: FROM_NAME,
  })
}

/** ---------- helpers ---------- */

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('Empty POST body')
  }
  var raw = e.postData.contents
  try {
    return JSON.parse(raw)
  } catch (err) {
    // Also accept application/x-www-form-urlencoded with a "payload" field
    if (e.parameter && e.parameter.payload) {
      return JSON.parse(e.parameter.payload)
    }
    throw new Error('Invalid JSON body')
  }
}

function istNow_() {
  return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, HH:mm:ss z')
}

function formLabel_(type) {
  var map = {
    quote: 'Get a Quote / Contact form',
    inquiry: 'Footer inquiry',
    subscribe: 'Footer subscribe',
    contact: 'Contact form',
    'quote-modal': 'Get a Quote modal',
  }
  return map[String(type).toLowerCase()] || type
}

function buttonLabel_(b) {
  var map = { call: 'Call button', email: 'Email button', whatsapp: 'WhatsApp button', wa: 'WhatsApp button' }
  return map[b] || b
}

function shortPage_(url) {
  try {
    if (!url) return '(unknown)'
    var m = String(url).match(/^https?:\/\/[^/]+(\/.*)?$/i)
    return m ? m[1] || '/' : url
  } catch (err) {
    return url
  }
}

function formatFields_(fields) {
  var skip = {
    event: 1,
    form: 1,
    type: 1,
    page: 1,
    pageUrl: 1,
    attribution: 1,
    website: 1, // honeypot
    fields: 1,
  }
  var keys = [
    'name',
    'company',
    'email',
    'phone',
    'city',
    'service',
    'details',
    'message',
  ]
  var lines = []
  var seen = {}
  keys.forEach(function (k) {
    if (fields[k] == null || fields[k] === '') return
    seen[k] = 1
    lines.push(label_(k) + ': ' + fields[k])
  })
  Object.keys(fields || {}).forEach(function (k) {
    if (skip[k] || seen[k]) return
    if (fields[k] == null || fields[k] === '') return
    if (typeof fields[k] === 'object') return
    lines.push(label_(k) + ': ' + fields[k])
  })
  return lines.length ? lines.join('\n') : '(no fields)'
}

function formatAttribution_(attr) {
  var keys = [
    'gclid',
    'gbraid',
    'wbraid',
    'fbclid',
    'msclkid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'utm_id',
    'referrer',
    'landing_page',
    'first_touch_at',
  ]
  var lines = []
  keys.forEach(function (k) {
    if (attr && attr[k]) lines.push(k + ': ' + attr[k])
  })
  // any extra keys
  Object.keys(attr || {}).forEach(function (k) {
    if (keys.indexOf(k) >= 0) return
    if (attr[k]) lines.push(k + ': ' + attr[k])
  })
  return lines.length ? lines.join('\n') : '(none)'
}

function label_(k) {
  var map = {
    name: 'Name',
    company: 'Company',
    email: 'Email',
    phone: 'Phone',
    city: 'City',
    service: 'Testing category',
    details: 'Product / standard',
    message: 'Message',
  }
  return map[k] || k
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  )
}
