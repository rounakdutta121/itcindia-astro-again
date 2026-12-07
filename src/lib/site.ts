/**
 * Which URLs exist, where their data lives, and how internal links resolve.
 * src/data/pages.json is written by scripts/import-seo-sheet.mjs (from the SEO sheet).
 * src/data/redirects.json is written by scripts/make-vercel-json.mjs (same rules as vercel.json).
 */
import pagesJson from '../data/pages.json'
import redirectsJson from '../data/redirects.json'

export const SITE = 'https://www.itcindia.org'

export type PageEntry = {
  path: string
  h1: string
  kind: 'handcrafted' | 'article'
  noindex?: boolean
}

export const pages = pagesJson as PageEntry[]
const redirects = redirectsJson as Record<string, string>

/**
 * Lookup key for a path: decoded, so "/iec%e2%80%82…" (sheet), "/iec%E2%80%82…" (browser)
 * and the decoded form all find the same page.
 */
function pathKey(path: string) {
  try {
    return decodeURIComponent(withSlash(path))
  } catch {
    return withSlash(path)
  }
}

const byKey = new Map(pages.map((p) => [pathKey(p.path), p]))

/** Page lookup that ignores percent-encoding differences. */
export const pageIndex = {
  get: (path: string) => byKey.get(pathKey(path)),
  has: (path: string) => byKey.has(pathKey(path)),
}

/** "/battery-testing" → "/battery-testing/" (paths only, no query/hash). */
export function withSlash(path: string) {
  if (!path || path === '/') return '/'
  return path.endsWith('/') ? path : `${path}/`
}

/** Final URL for an old path that redirects (exact rules only), else null. */
export function redirectTarget(path: string) {
  return redirects[withSlash(path)] ?? null
}

/** File name (without .json) of a page in src/data/migrated/ – same rule as scripts/lib/site.mjs. */
export function packSlug(path: string) {
  const slug = path.replace(/^\/+|\/+$/g, '') || 'home'
  return slug.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)
}

/** The final href for a link: a built page, its redirect target, a file or an external URL. */
export function hrefFor(raw: string) {
  const r = resolveHref(raw)
  return r.type === 'route' ? r.to : r.href
}

export type ResolvedHref =
  /** A page this site builds. */
  | { type: 'route'; to: string }
  /** Anything else (files, external sites, unknown paths): a normal link. */
  | { type: 'plain'; href: string }

const OWN_ORIGIN = /^https?:\/\/(www\.)?itcindia\.org(?=\/|$)/i

/**
 * Normalises a link: absolute itcindia.org links become relative, internal paths get a
 * trailing slash, old URLs point straight at their redirect target.
 */
export function resolveHref(raw: string): ResolvedHref {
  let href = raw.trim()
  if (OWN_ORIGIN.test(href)) href = href.replace(OWN_ORIGIN, '') || '/'
  if (!href.startsWith('/') || href.startsWith('//')) return { type: 'plain', href: raw }

  const m = href.match(/^([^?#]*)(.*)$/)!
  const rawPath = m[1] || '/'
  const rest = m[2]
  // Files (PDFs, images under /wp-content/uploads/…) keep their exact path
  if (/\.[a-z0-9]{2,5}$/i.test(rawPath)) return { type: 'plain', href: href }

  let path = withSlash(rawPath)
  const target = redirectTarget(path)
  if (target) path = target
  const entry = pageIndex.get(path)
  if (entry) return { type: 'route', to: entry.path + rest }
  return { type: 'plain', href: path + rest }
}
