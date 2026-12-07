/**
 * Page data for the build. Every URL in src/data/pages.json has a JSON file in src/data/migrated/
 * (written by the SEO import scripts). The build fails if a page is missing its JSON or any SEO
 * field, or if its canonical is not the page itself. Nothing is ever built from the URL slug.
 */
import type { PageSeo } from './head'
import { SITE, pages, packSlug, type PageEntry } from './site'

export type ImageRef = { src: string; alt: string }
export type ContentTable = { headers: string[]; rows: string[][] }
export type Section = {
  heading: string
  paragraphs: string[]
  bullets: string[]
  /** Prose that belongs after a recovered list (lead → bullets → after). */
  afterBullets?: string[]
  tables?: ContentTable[]
  images?: ImageRef[]
  /** Short live lines that must stay visible (migration audit 3 Dec), even under 40 characters. */
  keep?: string[]
  /** F6: render bullets as H3 links instead of a list */
  bulletsAs?: 'h3'
  /** F13: live heading level when not H2 (default H2) */
  level?: 2 | 3 | 4 | 5 | 6
}
export type RelatedLink = { href: string; label: string }

export type PagePack = PageSeo & {
  slug: string
  title?: string
  description?: string
  /** Migrated WordPress category slug – used to prefill the quote modal service field. */
  category?: string
  sections: Section[]
  images: ImageRef[]
  scrapedImages?: ImageRef[]
  hero: string | null
  heroPortrait?: string | null
  /** Descriptive alt for the hero photograph. Empty means the banner stays decorative. */
  heroAlt?: string
  relatedLinks?: RelatedLink[]
  /** Page text imported from WordPress by scripts/import-itc-content.mjs */
  contentHtml?: string
}

const files = import.meta.glob<PagePack>('../data/migrated/*.json', { eager: true, import: 'default' })
const bySlug = new Map(
  Object.entries(files).map(([file, page]) => [file.replace(/^.*\/|\.json$/g, ''), page]),
)

/** Pages that have their own template; every other URL uses the MigratedPage template. */
export const HANDCRAFTED = [
  '/',
  '/about-us/',
  '/vibration-testing/',
  '/salt-spray-testing/',
  '/jss-55555-testing/',
  '/atex-testing-certification/',
]

export type BuiltPage = { entry: PageEntry; page: PagePack }

function load(entry: PageEntry): BuiltPage {
  const raw = bySlug.get(packSlug(entry.path))
  if (!raw) throw new Error(`${entry.path}: no page JSON (src/data/migrated/${packSlug(entry.path)}.json)`)
  const missing = (['seoTitle', 'h1', 'canonical', 'robots'] as const).filter((k) => !raw[k])
  if (!raw.metaDescription && !entry.noindex) missing.push('metaDescription' as never)
  if (missing.length) throw new Error(`${entry.path}: missing ${missing.join(', ')} – run scripts/import-seo-sheet.mjs`)
  if (raw.canonical !== SITE + entry.path) throw new Error(`${entry.path}: canonical ${raw.canonical} is not the page itself`)
  return { entry, page: { ...raw, path: entry.path, sections: raw.sections || [], images: raw.images || [] } }
}

/** All built pages, validated once. */
export const builtPages: BuiltPage[] = pages.map(load)

const byPath = new Map(builtPages.map((p) => [p.entry.path, p]))

export function getBuiltPage(path: string) {
  const p = byPath.get(path)
  if (!p) throw new Error(`${path} is not a page in src/data/pages.json`)
  return p
}
