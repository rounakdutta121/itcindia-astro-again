/**
 * Maps a page URL to a ContactForm "Testing category" (services[].id).
 * Used by the Get a Quote modal – blank on home / about / contact.
 */
import { services } from '../data/content'
import { siteNav, type NavItem } from '../data/siteMenu'
import { withSlash } from './site'

/** Pages that must not pre-fill the service field. */
export const QUOTE_SERVICE_EXEMPT = new Set(['/', '/about-us/', '/contact-us/'])

const LABEL_TO_SERVICE: Record<string, string> = {
  Electrical: 'electrical',
  'Electro-Medical': 'electro-medical',
  Electronic: 'electronic',
  EMC: 'emc',
  'Environmental/IP': 'environmental',
  Photometry: 'photometry',
  Calibration: 'calibration',
  Laboratory: 'laboratory',
  'Mechanical/Chemical': 'mechanical',
  Packaging: 'packaging',
  Software: 'software',
  'Information Security': 'info-security',
}

const CATEGORY_TO_SERVICE: Record<string, string> = {
  electrical: 'electrical',
  electronic: 'electronic',
  'electro-medical': 'electro-medical',
  medical: 'electro-medical',
  emc: 'emc',
  environmental: 'environmental',
  photometry: 'photometry',
  calibration: 'calibration',
  laboratory: 'laboratory',
  mechanical: 'mechanical',
  chemical: 'mechanical',
  packaging: 'packaging',
  software: 'software',
  'info-security': 'info-security',
  security: 'info-security',
  battery: 'electrical',
}

/** Explicit path overrides (handcrafted + hubs that matter). */
const PATH_TO_SERVICE: Record<string, string> = {
  '/vibration-testing/': 'environmental',
  '/salt-spray-testing/': 'environmental',
  '/jss-55555-testing/': 'environmental',
  '/atex-testing-certification/': 'electrical',
  '/services/': '',
}

function walk(item: NavItem, serviceId: string | null, into: Map<string, string>) {
  const href = withSlash(item.href)
  if (serviceId) into.set(href, serviceId)
  for (const child of item.children || []) walk(child, serviceId, into)
}

/** Build path → serviceId from Testing Services mega-menu sections. */
function buildMenuMap(): Map<string, string> {
  const map = new Map<string, string>()
  const testing = siteNav.find((i) => i.label === 'Testing Services')
  for (const section of testing?.children || []) {
    const sid = LABEL_TO_SERVICE[section.label]
    if (!sid) continue
    walk(section, sid, map)
  }
  // Hub pages from content.services
  for (const s of services) {
    map.set(withSlash(s.href), s.id)
  }
  for (const [path, id] of Object.entries(PATH_TO_SERVICE)) {
    if (id) map.set(path, id)
  }
  return map
}

const MENU_MAP = buildMenuMap()

const PATH_KEYWORDS: Array<{ re: RegExp; id: string }> = [
  { re: /emc|emi|cispr|61000|en-301-489/i, id: 'emc' },
  { re: /60601|electro-medical|infusion|patient-monitor|medical/i, id: 'electro-medical' },
  { re: /photometr|lm-79|lm-80|goniophotometer|ies-file|lux|luminar/i, id: 'photometry' },
  { re: /calibrat/i, id: 'calibration' },
  { re: /ip-testing|ip\d|environmental|vibration|salt-spray|jss-55555|mil-std|humidity|thermal/i, id: 'environmental' },
  { re: /packaging|ista|drop-test|transit/i, id: 'packaging' },
  { re: /software|62304|62366|bluetooth/i, id: 'software' },
  { re: /drone|information-security|cyber/i, id: 'info-security' },
  { re: /61010|laboratory-measuring/i, id: 'laboratory' },
  { re: /mechanical|chemical|rohs|ndt/i, id: 'mechanical' },
  { re: /electronic|62368|it-equipment/i, id: 'electronic' },
  { re: /electrical|60335|battery|cable|switchgear/i, id: 'electrical' },
]

/**
 * Service id for the quote form on this page, or '' when the visitor should choose.
 */
export function resolveQuoteService(path: string, category?: string | null): string {
  const p = withSlash(path || '/')
  if (QUOTE_SERVICE_EXEMPT.has(p)) return ''

  const fromMenu = MENU_MAP.get(p)
  if (fromMenu) return fromMenu

  if (category) {
    const fromCat = CATEGORY_TO_SERVICE[category.toLowerCase().trim()]
    if (fromCat) return fromCat
  }

  for (const { re, id } of PATH_KEYWORDS) {
    if (re.test(p)) return id
  }

  return ''
}

export function isValidServiceId(id: string) {
  return services.some((s) => s.id === id)
}
