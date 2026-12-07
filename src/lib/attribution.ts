/**
 * Capture / persist Google Ads & UTM params for lead emails (SEO).
 * Stored in sessionStorage so multi-page journeys keep gclid.
 */

const STORAGE_KEY = 'itc_mkt_attr'
const ATTR_KEYS = [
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
] as const

export type MarketingAttribution = Partial<Record<(typeof ATTR_KEYS)[number], string>> & {
  referrer?: string
  landing_page?: string
  first_touch_at?: string
}

function readStored(): MarketingAttribution {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as MarketingAttribution) : {}
  } catch {
    return {}
  }
}

function writeStored(data: MarketingAttribution) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    /* private mode */
  }
}

/** Call once on every page load (site.ts). Merges URL params into the session. */
export function captureMarketingAttribution(): MarketingAttribution {
  if (typeof window === 'undefined') return {}
  const current = readStored()
  const params = new URLSearchParams(window.location.search)
  let changed = false

  for (const key of ATTR_KEYS) {
    const v = params.get(key)
    if (v && !current[key]) {
      current[key] = v
      changed = true
    }
  }

  if (!current.landing_page) {
    current.landing_page = window.location.href.split('#')[0]
    changed = true
  }
  if (!current.referrer && document.referrer) {
    current.referrer = document.referrer
    changed = true
  }
  if (!current.first_touch_at) {
    current.first_touch_at = new Date().toISOString()
    changed = true
  }

  if (changed) writeStored(current)
  return current
}

export function getMarketingAttribution(): MarketingAttribution {
  if (typeof window === 'undefined') return {}
  return { ...captureMarketingAttribution() }
}

export function hasGclid(): boolean {
  return Boolean(getMarketingAttribution().gclid)
}
