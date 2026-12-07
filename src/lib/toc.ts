/**
 * "On this page" list for service pages (UI/UX big works, Dec 2026).
 * Only adds id attributes to the existing H2 headings and builds a jump list from their text:
 * the headings, their wording and their order are not changed.
 */

export type TocItem = { id: string; label: string }

/** ids already used by the page chrome — a heading never takes one of these */
const RESERVED = new Set(['top', 'main', 'page-content', 'contact-form', 'mobile-nav', 'fab-menu', 'quote-modal'])

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8217;|&rsquo;/g, '’')

export function plainHeading(html: string) {
  return decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** Gives every heading a readable, unique id ("what-is-iec-60335-2-14", "faqs", …). */
export function idMaker() {
  const used = new Set(RESERVED)
  return (text: string) => {
    let base = plainHeading(text)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64)
      .replace(/-+$/, '')
    if (!base) base = 'section'
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    return id
  }
}

/**
 * Imported WordPress text: adds an id to each H2 that has none (regex only, so the rest of the
 * HTML is byte-for-byte the same) and returns the jump list.
 */
export function proseWithHeadingIds(html: string) {
  const makeId = idMaker()
  // keep ids the text already has
  for (const m of html.matchAll(/\sid=["']([^"']+)["']/g)) makeId(m[1])
  const items: TocItem[] = []
  const out = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (whole, attrs: string, inner: string) => {
    const label = plainHeading(inner)
    if (!label) return whole
    const existing = attrs.match(/\sid=["']([^"']+)["']/)
    if (existing) {
      items.push({ id: existing[1], label })
      return whole
    }
    const id = makeId(label)
    items.push({ id, label })
    return `<h2 id="${id}"${attrs}>${inner}</h2>`
  })
  return { html: out, items }
}
