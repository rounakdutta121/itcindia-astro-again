/**
 * Content rules for the MigratedPage template (pages scraped or imported from the old
 * WordPress site). Pure functions: the template (components/MigratedPage.astro) only renders
 * what these return. Same rules as the React MigratedPage.
 */
import { stripBoilerplate } from './cleanText'
import { popularTests } from '../data/content'
import { siteNav, type NavItem } from '../data/siteMenu'
import { pageIndex, withSlash } from './site'
import { fileDigest, imageSize, type ImageSize } from './imageSize'
import imagePlacement from '../data/image-placement.json'
import type { ContentTable, ImageRef, PagePack, RelatedLink, Section } from './pages'

export function plainText(s: string) {
  return s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}

/** Text with <a href="…">…</a> links split into parts, so the template can render real links. */
export type TextPart = { text: string } | { href: string; label: string }

const ANCHOR_SPLIT = /(<a\s+href="[^"]*">[^<]*<\/a>)/gi
const ANCHOR_MATCH = /^<a\s+href="([^"]*)">([^<]*)<\/a>$/i

export function linkedParts(text: string): TextPart[] {
  if (!text.includes('<a ')) return [{ text }]
  const out: TextPart[] = []
  for (const part of text.split(ANCHOR_SPLIT)) {
    if (!part) continue
    const m = part.match(ANCHOR_MATCH)
    out.push(m ? { href: m[1], label: m[2] } : { text: part })
  }
  return out
}

function unglue(text: string) {
  return text
    .replace(/\.([A-Z])/g, '. $1')
    .replace(/\.(\d+[).])/g, '. $1')
    .replace(/:(\d+[).])/g, ': $1')
}

/** Keep scraped paragraphs intact — only fix glued sentence boundaries. */
function keepParagraphs(paragraphs: string[]): string[] {
  return paragraphs
    .map((raw) => unglue(raw.trim()))
    .filter(Boolean)
    .filter((raw) => {
      const text = plainText(raw)
      // Figcaption / image-label scraps that landed in paragraphs
      if (!/[.!?]$/.test(text) && text.length < 55) return false
      if (/^(fuse|mcc)\b/i.test(text) && !/[.!?]$/.test(text)) return false
      return true
    })
}

function cleanBullets(bullets: string[] | undefined): string[] {
  if (!bullets?.length) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of bullets) {
    const text = plainText(raw)
    if (text.length < 4) continue
    const key = text.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(raw)
  }
  return out
}

function tidyBullet(text: string) {
  return text.replace(/^[-–—•]\s*/, '').replace(/\s+/g, ' ').trim()
}

/** Pull trailing prose off the last list item when the scraper glued it on. */
function peelTrailingProse(chunk: string): { bullet: string; trailing?: string } {
  const text = chunk.trim()
  if (!text) return { bullet: text }

  // Only split when the bullet itself has no period ("…sooner System testing is…").
  // Keeps multi-sentence bullets like "1. Clean… . Use a cloth…" intact.
  const soft = text.match(/^([A-Z][^.]{5,100}?)\s+([A-Z][a-z].{25,}[.!?].*)$/)
  if (soft && !/:\s*$/.test(soft[1].trim())) {
    const bullet = soft[1].trim()
    const trailing = soft[2].trim()
    if (bullet.split(/\s+/).length <= 16 && trailing.length > Math.min(40, bullet.length)) {
      return { bullet, trailing }
    }
  }

  return { bullet: text }
}

type ExpandedList = { lead: string; bullets: string[]; trail: string }

/** Recover "-Item -Item" lists flattened into one scraped paragraph. */
function expandDashList(text: string): ExpandedList | null {
  const normalized = text.replace(/:( *)-/g, ': -')
  const marks = normalized.match(/ -[A-Z]/g)
  if (!marks || marks.length < 2) return null

  const chunks = normalized.split(/(?= -[A-Z])/)
  if (chunks.length < 3) return null

  const lead = chunks[0].trim()
  const rawItems = chunks
    .slice(1)
    .map((c) => tidyBullet(c.replace(/^ -/, '')))
    .filter((c) => c.length >= 3)
  if (rawItems.length < 2) return null

  const bullets: string[] = []
  let trail = ''
  let pendingLabel = ''
  for (let i = 0; i < rawItems.length; i++) {
    let item = rawItems[i]
    // "…road Cons:" → keep item, prefix the label onto the next group
    const labeled = item.match(
      /^(.*?)(\s+)((?:Pros|Cons|Advantages|Disadvantages|Class\s*[IVX0-9]+)\s*:)\s*$/i,
    )
    if (labeled && labeled[1].trim().length > 8) {
      bullets.push(tidyBullet(labeled[1]))
      pendingLabel = labeled[3].replace(/\s+/g, ' ').trim()
      continue
    }
    if (pendingLabel) {
      item = `${pendingLabel} ${item}`
      pendingLabel = ''
    }
    if (i === rawItems.length - 1) {
      const peeled = peelTrailingProse(item)
      bullets.push(tidyBullet(peeled.bullet))
      if (peeled.trailing) trail = peeled.trailing
    } else {
      bullets.push(item)
    }
  }
  if (bullets.length < 2) return null
  return { lead, bullets, trail }
}

/** Recover "1. … 2. …" / "1) … 2) …" lists flattened into one scraped paragraph. */
function expandNumberedList(text: string): ExpandedList | null {
  const marks = text.match(/(?:^|[^\d])\d+[).]\s*[A-Z]/g)
  if (!marks || marks.length < 2) return null

  const start = text.search(/\d+[).]\s*[A-Z]/)
  if (start < 0) return null

  const lead = text.slice(0, start).trim()
  const rest = text.slice(start).trim()
  const chunks = rest.split(/(?=\s*\d+[).]\s*)/).map((c) => c.trim()).filter(Boolean)
  if (chunks.length < 2) return null

  const bullets: string[] = []
  let trail = ''
  for (let i = 0; i < chunks.length; i++) {
    const item = tidyBullet(chunks[i].replace(/^\d+[).]\s*/, ''))
    if (item.length < 3) continue
    if (i === chunks.length - 1) {
      const peeled = peelTrailingProse(item)
      bullets.push(tidyBullet(peeled.bullet))
      if (peeled.trailing) trail = peeled.trailing
    } else {
      bullets.push(item)
    }
  }
  if (bullets.length < 2) return null
  return { lead, bullets, trail }
}

function expandOneFlattenedList(text: string): ExpandedList | null {
  return expandDashList(text) || expandNumberedList(text)
}

/**
 * Turn scraped one-line lists back into lead paragraph + bullets (+ trailing prose).
 * Applies on every migrated section so all pages get real lists.
 */
function expandFlattenedLists(
  paragraphs: string[],
  existingBullets: string[],
): { paragraphs: string[]; bullets: string[]; afterBullets: string[] } {
  const before: string[] = []
  const after: string[] = []
  const bullets: string[] = []
  let seenList = false

  for (const raw of paragraphs) {
    const expanded = expandOneFlattenedList(raw)
    if (!expanded) {
      if (seenList) after.push(raw)
      else before.push(raw)
      continue
    }
    if (expanded.lead) {
      if (seenList) after.push(expanded.lead)
      else before.push(expanded.lead)
    }
    seenList = true
    bullets.push(...expanded.bullets)
    if (expanded.trail) after.push(expanded.trail)
  }

  if (!seenList) {
    return { paragraphs, bullets: existingBullets, afterBullets: [] }
  }

  return {
    paragraphs: before,
    bullets: cleanBullets([...bullets, ...existingBullets]),
    afterBullets: after,
  }
}

function cleanParagraphs(paragraphs: string[] | undefined, keep: Set<string> = new Set()): string[] {
  if (!paragraphs?.length) return []
  const out: string[] = []
  for (const raw of paragraphs) {
    const text = plainText(raw).trim()
    if (!text) continue
    if (keep.has(text)) {
      out.push(unglue(raw.trim()))
      continue
    }
    // Drop scrape leftovers: short non-sentences and figcaption fragments
    if (!text.includes('<a ') && !/[.!?]$/.test(text)) {
      if (text.length < 55) continue
      if (/^(fuse|mcc|img|image|photo)\b/i.test(text)) continue
      if (/\b(high voltage|short circuit)\b/i.test(text) && text.length < 90) continue
    }
    out.push(unglue(raw.trim()))
  }
  return out.length ? out : paragraphs.map((p) => unglue(p.trim())).filter(Boolean)
}

/** Tables with at least one data row (header-only tables are turned into text by clean-content). */
export function realTables(tables?: ContentTable[]): ContentTable[] {
  return (tables || []).filter((t) => (t.rows?.length || 0) > 0)
}

/** Alt text the scraper copied from the old logo, or none at all. */
function isJunkAlt(alt: string | undefined) {
  const a = (alt || '').trim()
  return (
    !a ||
    /^electrical safety testing laborator(y|ies)$/i.test(a) ||
    /^itc india$/i.test(a) ||
    /\.(jpe?g|png|webp|gif)$/i.test(a) ||
    /^(img|image|dsc|photo)[-_ ]?\d+/i.test(a)
  )
}

const GENERIC_HEADINGS = /^(overview|introduction|conclusion|details|more|faq)$/i

/**
 * Keeps a real alt from the old site. Otherwise describes the image by the section it sits
 * in and the page topic (never the logo text). captioned=false hides the figcaption,
 * so the fallback is not shown as visible text.
 */
function altFor(alt: string | undefined, heading: string, pageH1: string) {
  if (!isJunkAlt(alt)) return { alt: alt!.trim(), captioned: true }
  const h = heading.trim()
  const text = h && !GENERIC_HEADINGS.test(h) && h !== pageH1 ? `${pageH1}: ${h}` : pageH1
  return { alt: text, captioned: false }
}

function isFaqSection(sec: Section) {
  const h = sec.heading.trim()
  if (!/\?\s*$/.test(h)) return false
  if ((sec.tables?.length || 0) > 0 || (sec.images?.length || 0) > 0) return false
  if ((sec.bullets?.length || 0) > 4) return false
  // Include recovered list text so expanded "benefits / types" sections stay in the story.
  const body = plainText(
    [...(sec.paragraphs || []), ...(sec.bullets || []), ...(sec.afterBullets || [])].join(' '),
  )
  const paraCount = (sec.paragraphs?.length || 0) + (sec.afterBullets?.length || 0)
  return paraCount <= 2 && body.length > 0 && body.length < 420
}

function isConclusion(heading: string) {
  return /conclu/i.test(heading)
}

/** True for AI / pack art — never shown in article content. */
function isGeneratedArt(src: string) {
  return (
    /\/images\/page-sections\//.test(src) ||
    /\/images\/migrated-sections\//.test(src) ||
    /\/images\/page-heroes\//.test(src) ||
    /\/images\/migrated-heroes\//.test(src)
  )
}

export type Figure = ImageRef & { captioned?: boolean }

/** Content images only — live-site scrapes. Heroes stay on the banner. */
function collectScrapedImages(pack: PagePack, sections: Section[], pageH1: string): Figure[] {
  const seen = new Set<string>()
  const out: Figure[] = []
  const add = (im: Figure) => {
    if (!im.src || seen.has(im.src) || isGeneratedArt(im.src)) return
    seen.add(im.src)
    out.push(im)
  }
  for (const sec of sections) for (const im of sec.images || []) add(im)
  for (const im of [...(pack.scrapedImages || []), ...(pack.images || [])]) {
    add({ src: im.src, ...altFor(im.alt, '', pageH1) })
  }
  return out
}

function scrapedOnly(images: Figure[] | undefined): Figure[] {
  return (images || []).filter((im) => im.src && !isGeneratedArt(im.src))
}

function stripAll(items: string[] | undefined) {
  return (items || []).map(stripBoilerplate).filter(Boolean)
}

function normalizeSections(sections: Section[], pageH1: string): Section[] {
  return (sections || []).map((sec) => {
    const paragraphs = keepParagraphs(
      cleanParagraphs(stripAll(sec.paragraphs), new Set((sec.keep || []).map((t) => plainText(t)))),
    )
    const expanded = expandFlattenedLists(paragraphs, cleanBullets(stripAll(sec.bullets)))
    return {
      ...sec,
      paragraphs: expanded.paragraphs,
      bullets: expanded.bullets,
      afterBullets: expanded.afterBullets,
      tables: (sec.tables || []).map((t) => ({
        headers: (t.headers || []).map(stripBoilerplate),
        rows: (t.rows || []).map((r) => r.map(stripBoilerplate)),
      })),
      images: (sec.images || []).map(
        (im): Figure => ({ src: im.src, ...altFor(im.alt, sec.heading, pageH1) }),
      ),
    }
  })
}

function samePath(href: string, path: string) {
  if (!href.startsWith('/')) return false
  return withSlash(href.split(/[?#]/)[0]) === path
}

const SIDEBAR_LIMIT = 20

/** Full trail from the root menu down to the page (inclusive). */
function findNavTrail(items: NavItem[], path: string, trail: NavItem[] = []): NavItem[] | null {
  for (const item of items) {
    const next = [...trail, item]
    if (samePath(item.href, path)) return next
    if (item.children?.length) {
      const found = findNavTrail(item.children, path, next)
      if (found) return found
    }
  }
  return null
}

function tidyLabel(label: string) {
  let text = label.trim().replace(/^["“]|["”]$/g, '')
  if (text.length > 3 && text === text.toUpperCase()) text = text.charAt(0) + text.slice(1).toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function pushLink(
  out: RelatedLink[],
  seen: Set<string>,
  href: string,
  label: string,
  currentPath: string,
  limit = SIDEBAR_LIMIT,
) {
  if (out.length >= limit || !href.startsWith('/')) return
  const path = withSlash(href.split(/[?#]/)[0])
  if (path === currentPath || seen.has(path)) return
  const entry = pageIndex.get(path)
  if (!entry || entry.noindex) return
  seen.add(path)
  out.push({ href: path, label: tidyLabel(label) })
}

/** Leaf test pages under a nav branch (walks nested groups like Household Appliances). */
function walkLeaves(
  items: NavItem[] | undefined,
  currentPath: string,
  out: RelatedLink[],
  seen: Set<string>,
  limit: number,
) {
  for (const item of items || []) {
    if (out.length >= limit) return
    if (item.children?.length) {
      walkLeaves(item.children, currentPath, out, seen, limit)
      continue
    }
    pushLink(out, seen, item.href, item.label, currentPath, limit)
  }
}

/**
 * Same-discipline tests: prefer the current subgroup (e.g. Household), then fill from the
 * rest of the discipline so the rail stays on-topic and still shows more services.
 */
function collectDisciplineLinks(
  discipline: NavItem,
  currentPath: string,
  trail: NavItem[] | null,
  limit = SIDEBAR_LIMIT,
): RelatedLink[] {
  const seen = new Set<string>()
  const out: RelatedLink[] = []
  const subgroup = trail && trail.length >= 3 ? trail[trail.length - 2] : null
  if (subgroup?.children?.length && subgroup !== discipline) {
    walkLeaves(subgroup.children, currentPath, out, seen, limit)
  }
  walkLeaves(discipline.children, currentPath, out, seen, limit)
  if (out.length < Math.min(8, limit)) {
    for (const item of discipline.children || []) {
      if (item.children?.length) pushLink(out, seen, item.href, item.label, currentPath, limit)
    }
  }
  return out
}

/** Top-level Testing Services group this page belongs to (Electrical, Photometry, …). */
function disciplineForPath(path: string): NavItem | null {
  const trail = findNavTrail(siteNav, path)
  if (!trail?.length) return null
  const servicesIdx = trail.findIndex(
    (item) => samePath(item.href, '/services/') || /^testing services$/i.test(item.label),
  )
  if (servicesIdx >= 0) return trail[servicesIdx + 1] || null
  return null
}

const CATEGORY_DISCIPLINE: Record<string, string> = {
  electrical: '/electrical-testing/',
  electronic: '/electronic-testing/',
  emc: '/emc-emi-testing/',
  photometry: '/photometry-testing/',
  calibration: '/calibration-services/',
  environmental: '/environmental-testing-services/',
  mechanical: '/mechanical-testing/',
  medical: '/iec-60601-testing/',
  chemical: '/chemical-testing-and-analysis/',
  packaging: '/packaging/',
  software: '/software-testing/',
}

function disciplineFromCategory(category: string | undefined): NavItem | null {
  if (!category) return null
  const href = CATEGORY_DISCIPLINE[category.toLowerCase()]
  if (!href) return null
  const services = siteNav.find((item) => samePath(item.href, '/services/') || /^testing services$/i.test(item.label))
  return services?.children?.find((item) => samePath(item.href, href)) || null
}

export type Sidebar = {
  links: RelatedLink[]
  heading: string
  note: string
}

/**
 * Sidebar: other tests in the same Testing Services discipline (nav tree), not the old
 * alphabetical relatedLinks dump. Falls back to popular tests only when the page is outside
 * the service menu.
 */
function buildSidebar(pack: PagePack): Sidebar {
  const currentPath = pack.path
  const trail = findNavTrail(siteNav, currentPath)
  const root = trail?.[0]

  if (root && /^about/i.test(root.label)) {
    const seen = new Set<string>()
    const aboutLinks: RelatedLink[] = []
    for (const item of root.children || []) pushLink(aboutLinks, seen, item.href, item.label, currentPath, 12)
    if (aboutLinks.length) {
      return { links: aboutLinks, heading: 'About the laboratory', note: 'Accreditation, fees and terms.' }
    }
  }
  if (root && /contact/i.test(root.label)) {
    const seen = new Set<string>()
    const links: RelatedLink[] = []
    for (const item of root.children || []) pushLink(links, seen, item.href, item.label, currentPath, 12)
    if (links.length) {
      return { links, heading: 'Other ways to reach us', note: 'Support and the enquiry form.' }
    }
  }

  const discipline =
    disciplineForPath(currentPath) || disciplineFromCategory((pack as PagePack & { category?: string }).category)
  if (discipline) {
    const links = collectDisciplineLinks(discipline, currentPath, trail, SIDEBAR_LIMIT)
    if (links.length) {
      return {
        links,
        heading: 'Other testing services',
        note: `${links.length} in ${discipline.label} · related standards & articles`,
      }
    }
  }

  const links = popularTests
    .map((item) => ({ href: withSlash(item.href.split(/[?#]/)[0]), label: item.label }))
    .filter((item) => item.href !== currentPath && pageIndex.get(item.href) && !pageIndex.get(item.href)!.noindex)
    .slice(0, 12)
  return { links, heading: 'Other testing services', note: `${links.length} suggestions · related standards & articles` }
}

/**
 * Where each image sat on the old WordPress page: section index and the text block it followed.
 * Written by scripts/place-section-images.mjs. Only image positions — no text, alt or URL.
 */
type Placement = {
  src: string
  section: number
  heading: string
  after?: string
  /** image that sat in a table cell: the row (first words of its first cell) and the column */
  cell?: { row: string; col: number }
  oldHeading: string
}
const PLACEMENT = imagePlacement as Record<string, Placement[]>

/**
 * How a figure is shown, from its real pixel size (never cropped, never enlarged):
 * float = beside the text (landscape), float-portrait = narrower beside the text,
 * block = centred on its own line, wide = full text width (charts, tables, wide diagrams).
 */
export type FigureLayout = 'float' | 'float-portrait' | 'block' | 'wide'
export type PlacedFigure = Figure & { w?: number; h?: number; layout: FigureLayout }
/** Figures shown together at one spot in a section; 2+ become a gallery grid. */
export type FigureGroup = { at: string; figures: PlacedFigure[]; gallery: boolean }
/** An image shown inside a table cell, as on the old page. */
export type CellFigure = { table: ContentTable; row: number; col: number; fig: PlacedFigure }
export type StoryBlock = { sec: Section; index: number; images: Figure[]; groups: FigureGroup[]; cells?: CellFigure[] }

const anchorText = (s: string) =>
  String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/&[a-z]+;/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const wordsIn = (items: string[]) => items.reduce((n, t) => n + plainText(t).split(/\s+/).filter(Boolean).length, 0)

/** Spot inside the section: start | p:<i> | bullets | ab:<i> | end */
function spotFor(sec: Section, after: string | undefined) {
  if (!after) return 'start'
  const p = sec.paragraphs.findIndex((t) => anchorText(t).includes(after))
  if (p >= 0) return `p:${p}`
  if (sec.bullets.some((t) => anchorText(t).includes(after))) return 'bullets'
  const a = (sec.afterBullets || []).findIndex((t) => anchorText(t).includes(after))
  if (a >= 0) return `ab:${a}`
  return 'end'
}

/** Words of section text that follow a spot (a float needs text beside it, or it leaves a gap). */
function wordsAfter(sec: Section, at: string) {
  const paras = sec.paragraphs
  const after = sec.afterBullets || []
  if (at === 'start') return wordsIn([...paras, ...sec.bullets, ...after])
  if (at.startsWith('p:')) return wordsIn([...paras.slice(Number(at.slice(2)) + 1), ...sec.bullets, ...after])
  if (at === 'bullets') return wordsIn(after)
  if (at.startsWith('ab:')) return wordsIn(after.slice(Number(at.slice(3)) + 1))
  return 0
}

/** Table + row + column for an image that sat in a table cell (row found by its first cell). */
function cellFor(sec: Section, cell: { row: string; col: number }) {
  for (const table of realTables(sec.tables)) {
    const row = table.rows.findIndex((r) => anchorText(r[0] || '').startsWith(cell.row))
    const width = Math.max(table.headers?.length || 0, ...table.rows.map((r) => r.length))
    if (row >= 0 && cell.col < width) return { table, row, col: cell.col }
  }
  return null
}

function layoutFor(size: ImageSize | null, textAfter: number): FigureLayout {
  if (!size) return 'block'
  const ratio = size.w / size.h
  if (ratio >= 1.9 && size.w >= 560) return 'wide'
  if (textAfter >= 45) return ratio < 0.85 ? 'float-portrait' : 'float'
  return ratio >= 1.9 ? 'wide' : 'block'
}

function groupFigures(sec: Section, items: { at: string; fig: Figure }[]): FigureGroup[] {
  const order = new Map<string, Figure[]>()
  for (const { at, fig } of items) {
    if (!order.has(at)) order.set(at, [])
    order.get(at)!.push(fig)
  }
  return [...order.entries()].map(([at, figs]) => {
    const textAfter = wordsAfter(sec, at)
    const figures = figs.map((f): PlacedFigure => {
      const size = imageSize(f.src)
      return { ...f, ...(size ? { w: size.w, h: size.h } : {}), layout: layoutFor(size, textAfter) }
    })
    return { at, figures, gallery: figures.length > 1 }
  })
}

/** Leftover images with no known spot: one gallery grid, each image whole. */
export function galleryOf(figs: Figure[]): FigureGroup {
  const figures = figs.map((f): PlacedFigure => {
    const size = imageSize(f.src)
    return { ...f, ...(size ? { w: size.w, h: size.h } : {}), layout: 'block' }
  })
  return { at: 'end', figures, gallery: figures.length > 1 }
}

/** Everything the MigratedPage template shows for a page without imported text. */
export function articleModel(pack: PagePack) {
  const heading = pack.h1
  const sections = normalizeSections(pack.sections || [], heading)
  const allImages = collectScrapedImages(pack, sections, heading)
  const storySections = sections.filter((s) => !isFaqSection(s) && !isConclusion(s.heading))
  const faqSections = sections.filter(isFaqSection)
  const conclusion = sections.find((s) => isConclusion(s.heading)) || null
  const shown = [...storySections, ...(conclusion ? [conclusion] : [])]

  const placed = new Map<Section, { at: string; fig: Figure }[]>()
  const put = (sec: Section, at: string, fig: Figure) => {
    if (!placed.has(sec)) placed.set(sec, [])
    placed.get(sec)!.push({ at, fig })
  }
  const cells = new Map<Section, CellFigure[]>()
  const ownedSrc = new Set<string>()
  const placements = PLACEMENT[pack.path] || []
  const hasSpot = new Set(placements.map((pl) => pl.src))
  // Images the scrape already attached to a section stay at the top of that section,
  // unless the old page shows a more exact spot for them (handled below).
  for (const sec of shown) {
    for (const im of scrapedOnly(sec.images)) {
      if (hasSpot.has(im.src)) continue
      ownedSrc.add(im.src)
      put(sec, 'start', im)
    }
  }
  // Every image goes back where it sat on the old page (section + paragraph, or table cell).
  const bySrc = new Map(allImages.map((im) => [im.src, im]))
  for (const pl of placements) {
    const fig = bySrc.get(pl.src)
    if (!fig || ownedSrc.has(pl.src)) continue
    let sec: Section | undefined = sections[pl.section]
    let at = sec ? spotFor(sec, pl.after) : 'end'
    // an FAQ section has no room for figures: use the end of the nearest section before it
    if (sec && !shown.includes(sec)) {
      sec = [...shown].reverse().find((s) => sections.indexOf(s) < pl.section) || shown[0]
      at = 'end'
    }
    if (!sec) continue
    ownedSrc.add(pl.src)
    if (pl.cell && sec === sections[pl.section]) {
      const cellAt = cellFor(sec, pl.cell)
      if (cellAt) {
        const size = imageSize(fig.src)
        if (!cells.has(sec)) cells.set(sec, [])
        cells.get(sec)!.push({ ...cellAt, fig: { ...fig, ...(size ? { w: size.w, h: size.h } : {}), layout: 'block' } })
        continue
      }
    }
    put(sec, at, fig)
  }
  // a second file with exactly the same picture as one already shown is not shown again
  // (the copy in its table cell wins over a copy above the table)
  const cellDigests = new Set([...cells.values()].flat().map((c) => fileDigest(c.fig.src)).filter(Boolean))
  for (const [sec, items] of placed) {
    placed.set(sec, items.filter(({ fig }) => !cellDigests.has(fileDigest(fig.src))))
  }
  const shownDigests = new Set([...ownedSrc].map(fileDigest).filter(Boolean))
  const orphanImages = allImages.filter((im) => !ownedSrc.has(im.src) && !shownDigests.has(fileDigest(im.src)))
  const groupsOf = (sec: Section) => groupFigures(sec, placed.get(sec) || [])

  const story: StoryBlock[] = storySections.map((sec, si) => ({
    sec,
    index: si + 1,
    images: scrapedOnly(sec.images),
    groups: groupsOf(sec),
    cells: cells.get(sec),
  }))

  return {
    story,
    orphanImages,
    conclusion: conclusion
      ? {
          sec: conclusion,
          index: storySections.length + 1,
          images: scrapedOnly(conclusion.images),
          groups: groupsOf(conclusion),
          cells: cells.get(conclusion),
        }
      : null,
    faqSections,
    mediaCount: allImages.length,
    moduleCount: storySections.length,
    sidebar: buildSidebar(pack),
  }
}

/** Intro line: the SEO sheet's meta description (not the old WordPress description). */
export function ledeFor(pack: PagePack) {
  const source = pack.metaDescription || pack.description || ''
  return source ? stripBoilerplate(plainText(source)) : ''
}
