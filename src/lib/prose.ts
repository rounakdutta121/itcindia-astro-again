/**
 * Page text imported from WordPress (page JSON "contentHtml", written by
 * scripts/import-itc-content.mjs and tidied by scripts/clean-content.mjs). The import already
 * removed scripts, inline styles and the boilerplate line, turned H1s into H2s and fixed the
 * links. Here it is made safe and tidy for the page: no event-handler attributes or
 * javascript: links, internal links pointed at their final URL, lazy images, empty alts filled
 * with the page topic (the page's single H1 stays in the hero).
 */
import * as cheerio from 'cheerio'
import { WP_BOILERPLATE } from './cleanText'
import { hrefFor } from './site'

export function prepareProse(html: string, pageH1: string) {
  const alt = pageH1.replace(/"/g, '&quot;')
  return html
    .replace(WP_BOILERPLATE, ' ')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
    .replace(
      /\shref="((?:https?:\/\/(?:www\.)?itcindia\.org)?\/[^"]*)"/gi,
      (_, href: string) => ` href="${hrefFor(href)}"`,
    )
    .replace(/<img\b([^>]*?)\salt=(["'])\s*\2/gi, `<img$1 alt="${alt}"`)
    .replace(/<img\b(?![^>]*\balt=)/gi, `<img alt="${alt}"`)
    .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy"')
}

const STD_CODE =
  /^(IEC|ISO|IS|JSS|MIL(?:-STD)?|EN|ASTM|NEMA|UL)\s*[\dA-Za-z][\dA-Za-z\-./]*/i

type GuideBlock =
  | { kind: 'feature'; head: string; copy: string; media: string }
  | { kind: 'item'; head: string; body: string; accent: boolean }
  | { kind: 'lead'; html: string }

function formatHeading($: cheerio.CheerioAPI, heading: unknown) {
  if (!heading) return '<span class="live-text__untitled">Note</span>'
  const el = $(heading as never)
  const text = el.text().replace(/\s+/g, ' ').trim()
  const match = text.match(STD_CODE)
  if (!match) return $.html(heading as never) || text
  const code = match[0].replace(/\s+/g, ' ').trim()
  const rest = text.slice(match[0].length).replace(/^[\s:–—-]+/, '').trim()
  el.html(
    rest
      ? `<span class="live-text__std">${code}</span><span class="live-text__std-rest">${rest}</span>`
      : `<span class="live-text__std">${code}</span>`,
  )
  return $.html(heading as never) || text
}

/**
 * Same as prepareProse, then reshapes H2/H3 sections into a dense numbered dossier
 * (media intro + packed method items) — not tall cards or empty two-column tables.
 */
export function prepareLiveGuide(html: string, pageH1: string) {
  const prepared = prepareProse(html, pageH1)
  const $ = cheerio.load(`<div id="root">${prepared}</div>`)
  const root = $('#root')
  const nodes = root.contents().toArray()
  type Node = (typeof nodes)[number]
  const blocks: GuideBlock[] = []
  let bucket: Node[] = []

  const tagName = (n: Node) => (n.type === 'tag' ? (n as { name: string }).name : '')

  const flush = () => {
    if (!bucket.length) return
    const text = bucket
      .map((n) => $(n).text())
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    const hasMedia = bucket.some((n) => {
      const name = tagName(n)
      return name === 'figure' || name === 'img'
    })
    if (!text && !hasMedia) {
      bucket = []
      return
    }

    const heading = bucket.find((n) => {
      const name = tagName(n)
      return name === 'h2' || name === 'h3'
    })
    const media = bucket.filter((n) => {
      const name = tagName(n)
      return name === 'figure' || name === 'img'
    })
    const body = bucket.filter((n) => n !== heading && !media.includes(n))
    const bodyHtml = body.map((n) => $.html(n)).join('')
    const mediaHtml = media.map((n) => $.html(n)).join('')
    const words = text.split(/\s+/).filter(Boolean).length
    const titleText = heading ? $(heading).text().replace(/\s+/g, ' ').trim() : ''

    if (hasMedia) {
      blocks.push({
        kind: 'feature',
        head: heading ? $.html(heading) || '' : '',
        copy: bodyHtml,
        media: mediaHtml,
      })
    } else if (!heading && words >= 160) {
      blocks.push({ kind: 'lead', html: bodyHtml || bucket.map((n) => $.html(n)).join('') })
    } else {
      blocks.push({
        kind: 'item',
        head: formatHeading($, heading),
        body: bodyHtml,
        accent: words < 55 && !STD_CODE.test(titleText),
      })
    }
    bucket = []
  }

  for (const node of nodes) {
    const name = tagName(node)
    if (name === 'h2' || name === 'h3') {
      flush()
      bucket.push(node)
      continue
    }
    if (node.type === 'text' && !String((node as { data?: string }).data || '').trim()) continue
    bucket.push(node)
  }
  flush()

  if (!blocks.length) {
    return `<div class="live-text__dossier"><div class="live-text__lead">${prepared}</div></div>`
  }

  const out: string[] = []
  let items: string[] = []
  let itemNo = 0

  const flushItems = () => {
    if (!items.length) return
    out.push(`<div class="live-text__dossier">${items.join('')}</div>`)
    items = []
  }

  for (const block of blocks) {
    if (block.kind === 'feature') {
      flushItems()
      out.push(
        `<article class="live-text__feature">${block.head}<div class="live-text__feature-grid"><div class="live-text__feature-copy">${block.copy}</div><div class="live-text__feature-media">${block.media}</div></div></article>`,
      )
      continue
    }
    if (block.kind === 'lead') {
      flushItems()
      out.push(`<div class="live-text__dossier"><div class="live-text__lead">${block.html}</div></div>`)
      continue
    }

    itemNo += 1
    const n = String(itemNo).padStart(2, '0')
    const cls = block.accent
      ? 'live-text__item live-text__item--accent'
      : 'live-text__item'
    items.push(
      `<article class="${cls}"><div class="live-text__item-index" aria-hidden="true">${n}</div><div class="live-text__item-main">${block.head}<div class="live-text__item-body">${block.body}</div></div></article>`,
    )
  }
  flushItems()
  return out.join('')
}

export function wordCount(html: string | undefined) {
  if (!html) return 0
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').split(/\s+/).filter(Boolean).length
}

/** Pages show the imported text when it has at least this many words (else the older sections). */
export const PROSE_MIN_WORDS = 50

type DomNode = cheerio.AnyNode

function nodeTag(n: DomNode) {
  return n.type === 'tag' ? (n as { name: string }).name : ''
}

function isPhotoMedia($: cheerio.CheerioAPI, n: DomNode) {
  const name = nodeTag(n)
  if (name === 'img') return true
  if (name !== 'figure') return false
  if ($(n).find('table').length) return false
  return $(n).find('img').length > 0
}

function isEmptyProseNode($: cheerio.CheerioAPI, n: DomNode) {
  if (n.type === 'text') return !String((n as { data?: string }).data || '').trim()
  if (isPhotoMedia($, n)) return false
  const text = $(n)
    .text()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return !text && $(n).find('img,table,iframe,video').length === 0
}

function isHeadingLike($: cheerio.CheerioAPI, n: DomNode) {
  const name = nodeTag(n)
  if (name === 'h2' || name === 'h3' || name === 'h4') return true
  if (name !== 'p') return false
  const text = $(n)
    .text()
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > 0 && text.length < 140
}

/** From nodes before an image, take the heading + following paras (or last 2 paras). */
function takeCopyForFrame($: cheerio.CheerioAPI, pending: DomNode[]) {
  if (!pending.length) return [] as DomNode[]
  let headingAt = -1
  for (let i = pending.length - 1; i >= 0; i--) {
    if (isHeadingLike($, pending[i])) {
      headingAt = i
      break
    }
  }
  if (headingAt >= 0) {
    return pending.splice(headingAt)
  }
  const copy: DomNode[] = []
  while (pending.length && copy.length < 2) {
    const name = nodeTag(pending[pending.length - 1])
    if (name !== 'p' && name !== 'ul' && name !== 'ol') break
    copy.unshift(pending.pop()!)
  }
  return copy
}

/**
 * Same as prepareProse, then wraps photo figures into the migrated 16:9 zigzag
 * image/text frames so WordPress prose pages match article image sections.
 */
export function prepareProseMedia(html: string, pageH1: string) {
  const prepared = prepareProse(html, pageH1)
  const $ = cheerio.load(`<div id="root">${prepared}</div>`)
  const nodes = $('#root')
    .contents()
    .toArray()
    .filter((n) => !isEmptyProseNode($, n))

  if (!nodes.some((n) => isPhotoMedia($, n))) return prepared

  const out: string[] = []
  let pending: DomNode[] = []
  let frameNo = 0

  const flushPending = () => {
    if (!pending.length) return
    out.push(
      `<div class="migrated-article__block migrated-article__block--tight"><div class="migrated-article__block-body">${pending
        .map((n) => $.html(n))
        .join('')}</div></div>`,
    )
    pending = []
  }

  const emitFrame = (copyNodes: DomNode[], mediaNode: DomNode) => {
    frameNo += 1
    const flip = frameNo % 2 === 0
    const cls = flip
      ? 'migrated-article__block migrated-article__block--frame migrated-article__block--frame-flip'
      : 'migrated-article__block migrated-article__block--frame'
    const copyHtml =
      copyNodes.map((n) => $.html(n)).join('') ||
      `<p class="migrated-article__copy-fallback">${pageH1}</p>`
    out.push(
      `<section class="${cls}"><div class="migrated-article__frame"><div class="migrated-article__frame-media">${$.html(
        mediaNode,
      )}</div><div class="migrated-article__frame-copy"><div class="migrated-article__copy">${copyHtml}</div></div></div></section>`,
    )
  }

  for (const node of nodes) {
    if (!isPhotoMedia($, node)) {
      pending.push(node)
      continue
    }
    const copy = takeCopyForFrame($, pending)
    flushPending()
    emitFrame(copy, node)
  }
  flushPending()
  return out.join('')
}
