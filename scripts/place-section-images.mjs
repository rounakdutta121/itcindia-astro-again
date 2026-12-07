#!/usr/bin/env node
/**
 * Puts every content image back in the section (and after the paragraph) where it sat on the
 * old WordPress page. Writes src/data/image-placement.json, which lib/migrated.ts reads.
 * Text, headings, alt text and image URLs are not touched: only the position of each image.
 *
 * How an image is matched: the scraper named each file md5(old image URL).slice(0, 12), so the
 * file name leads back to the old <img>. On the old page we note the heading the image sat under
 * and the text block just before it, then find that heading / text in the page's sections.
 *
 * Usage: node scripts/place-section-images.mjs --live <dir with live-meta.json and html/<key>.html>
 *        [--visual <visual-matches.json>]
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as cheerio from 'cheerio'
import { packFileForPath, SITE } from './lib/site.mjs'

const liveDir = process.argv[process.argv.indexOf('--live') + 1]
if (!liveDir || !fs.existsSync(path.join(liveDir, 'live-meta.json'))) {
  console.error('usage: node scripts/place-section-images.mjs --live <dir>')
  process.exit(1)
}
const liveMeta = JSON.parse(fs.readFileSync(path.join(liveDir, 'live-meta.json'), 'utf8'))
const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))
/** Optional: --visual <file>, [{page, m: [[newSrc, oldUrl, distance]]}] from a picture comparison. */
const visualFile = process.argv.includes('--visual') ? process.argv[process.argv.indexOf('--visual') + 1] : null
const visual = Object.fromEntries(
  (visualFile ? JSON.parse(fs.readFileSync(visualFile, 'utf8')) : []).map((p) => [p.page, p.m]),
)

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 12)
const norm = (s) =>
  String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/&[a-z]+;/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
/** First words of a text block: what lib/migrated.ts looks for in the cleaned paragraphs. */
const snippet = (s, n = 8) => norm(s).split(' ').slice(0, n).join(' ')
/** Same rule as isJunkAlt() in src/lib/migrated.ts: logo text, file names or nothing. */
const junkAlt = (a) =>
  !String(a || '').trim() ||
  /^electrical safety testing laborator(y|ies)$/i.test(a.trim()) ||
  /^itc india$/i.test(a.trim()) ||
  /\.(jpe?g|png|webp|gif)$/i.test(a.trim()) ||
  /^(img|image|dsc|photo)[-_ ]?\d+/i.test(a.trim())
const isGenerated = (src) => /\/images\/(page-sections|migrated-sections|page-heroes|migrated-heroes)\//.test(src)
/** Old upload path without extension(s), lower case: /wp-content/uploads/2019/04/type-1 */
const pathKey = (p) => decodeURIComponent(p).toLowerCase().replace(/(\.(jpe?g|png|gif|webp))+$/, '')
const hashOf = (src) => (src.startsWith('/wp-content/') ? pathKey(src) : path.basename(src).replace(/\.\w+$/, ''))

/** Old page in reading order: headings, text blocks and images (with their md5 names). */
function liveEvents(html, pageUrl) {
  const $ = cheerio.load(html)
  const art = $('article').first()
  const events = []
  art.find('h2,h3,h4,h5,h6,p,li,td,img').each((_, el) => {
    const $el = $(el)
    if (el.tagName === 'img') {
      const hashes = new Set()
      const cands = ['data-src', 'data-lazy-src', 'data-original', 'src'].map((a) => $el.attr(a)).filter(Boolean)
      const ss = ($el.attr('data-srcset') || $el.attr('srcset') || '').split(',')[0]?.trim().split(' ')[0]
      if (ss) cands.push(ss)
      for (const c of cands) {
        if (c.startsWith('data:')) continue
        try {
          const abs = new URL(c, pageUrl).href
          hashes.add(md5(abs))
          hashes.add(md5(abs.replace(/\.webp$/, '')))
          // some files kept their old /wp-content/uploads/ path instead of an md5 name
          const pk = pathKey(new URL(abs).pathname)
          hashes.add(pk)
          hashes.add(pk.replace(/-\d+x\d+$/, ''))
        } catch {}
      }
      // image inside a table cell: remember the row (by its first cell's text) and the column
      let cell = null
      const td = $el.closest('td,th')
      if (td.length) {
        const tr = td.closest('tr')
        const first = norm(tr.children('td,th').first().text())
        if (first) cell = { row: first.split(' ').slice(0, 6).join(' '), col: tr.children('td,th').index(td) }
      }
      events.push({ type: 'img', hashes, cell })
      return
    }
    if ($el.find('p,li,td').length) return // only the innermost text blocks
    const text = $el.text().replace(/\s+/g, ' ').trim()
    if (!text) return
    events.push({ type: /^h\d$/.test(el.tagName) ? 'h' : 't', text })
  })
  return events
}

function sectionBlocks(sec) {
  return [...(sec.paragraphs || []), ...(sec.bullets || []), ...(sec.afterBullets || [])].map(norm)
}

const out = {}
const stats = { pages: 0, images: 0, placed: 0, byHeading: 0, byText: 0, top: 0, unplaced: 0 }
for (const p of pages) {
  if (p.kind !== 'article') continue
  const file = packFileForPath(p.path)
  if (!fs.existsSync(file)) continue
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'))
  const sections = pack.sections || []
  if (!sections.length) continue
  // the images the template shows on this page (same sources as collectScrapedImages)
  const figures = []
  const seen = new Set()
  for (const im of [...sections.flatMap((s) => s.images || []), ...(pack.scrapedImages || []), ...(pack.images || [])]) {
    if (!im?.src || seen.has(im.src) || isGenerated(im.src)) continue
    seen.add(im.src)
    figures.push(im.src)
  }
  const altOf = new Map()
  for (const im of [...sections.flatMap((s) => s.images || []), ...(pack.scrapedImages || []), ...(pack.images || [])]) {
    if (im?.src && !altOf.has(im.src)) altOf.set(im.src, im.alt)
  }
  // every image is placed, including the few the scrape had already attached to a section
  const loose = figures
  if (!loose.length) continue
  const key = liveMeta[SITE + p.path]?.key
  const liveFile = key && path.join(liveDir, 'html', `${key}.html`)
  if (!liveFile || !fs.existsSync(liveFile)) continue
  stats.pages++

  const events = liveEvents(fs.readFileSync(liveFile, 'utf8'), SITE + p.path)
  const byHash = new Map(loose.map((src) => [hashOf(src), src]))
  // pairs found by comparing the pictures (old URL changed after the scrape, e.g. "DALL·E" names)
  for (const [newSrc, oldUrl] of visual[p.path] || []) {
    if (loose.includes(newSrc)) byHash.set(pathKey(new URL(oldUrl).pathname), newSrc)
  }
  const blocks = sections.map(sectionBlocks)
  const placements = []
  let lastIndex = 0
  let heading = null
  let prevText = null // last text block since the current heading
  for (let i = 0; i < events.length; i++) {
    const ev = events[i]
    if (ev.type === 'h') { heading = ev.text; prevText = null; continue }
    if (ev.type === 't') { prevText = ev.text; continue }
    // several files can match one old image (same picture saved twice): prefer the one with a real alt
    const cands = [...new Set([...ev.hashes].map((h) => byHash.get(h)).filter(Boolean))]
    const src = cands.find((s) => !junkAlt(altOf.get(s))) || cands[0]
    if (!src || placements.some((x) => x.src === src)) continue
    stats.images++
    let index = -1
    let how = ''
    // 1) the section with the same heading (the first one at or after the previous image)
    if (heading) {
      const h = norm(heading)
      const hits = sections
        .map((s, si) => ({ si, n: norm(s.heading) }))
        .filter(({ n }) => n && (n === h || (h.length >= 12 && n.includes(h)) || (n.length >= 12 && h.includes(n))))
        .map(({ si }) => si)
      if (hits.length) { index = hits.find((si) => si >= lastIndex) ?? hits[0]; how = 'heading' }
    }
    // 1b) image in a table cell: the section whose table has that row
    if (index < 0 && ev.cell) {
      index = sections.findIndex((s) => (s.tables || []).some((t) => (t.rows || []).some((r) => norm(r[0]).startsWith(ev.cell.row))))
      if (index >= 0) how = 'heading'
    }
    // 2) the section that holds the text just before the image
    if (index < 0 && prevText) {
      const s = snippet(prevText)
      if (s.split(' ').length >= 4) index = blocks.findIndex((b) => b.some((t) => t.includes(s)))
      if (index >= 0) how = 'text'
    }
    // 3) the section that holds the text just after the image
    let nextText = null
    if (index < 0) {
      nextText = events.slice(i + 1).find((e) => e.type === 't')?.text
      const s = snippet(nextText)
      if (s && s.split(' ').length >= 4) index = blocks.findIndex((b) => b.some((t) => t.includes(s)))
      if (index >= 0) how = 'text'
    }
    // 4) image above the first heading: top of the first section
    if (index < 0 && !heading) { index = 0; how = 'top' }
    if (index < 0) { stats.unplaced++; continue }

    // where inside the section: after the text block that came just before it, else at the top
    let after = null
    if (prevText && how !== 'top') {
      const s = snippet(prevText)
      if (s.split(' ').length >= 3 && blocks[index].some((t) => t.includes(s))) after = s
    }
    // a table cell wins over a paragraph anchor, when that row exists in this section's table
    const inTable = ev.cell && (sections[index].tables || []).some((t) => (t.rows || []).some((r) => norm(r[0]).startsWith(ev.cell.row)))
    placements.push({
      src,
      section: index,
      heading: sections[index].heading,
      ...(inTable ? { cell: ev.cell } : after ? { after } : {}),
      oldHeading: heading || '(top of page)',
    })
    lastIndex = index
    stats.placed++
    stats[how === 'heading' ? 'byHeading' : how === 'top' ? 'top' : 'byText']++
  }
  if (placements.length) out[p.path] = placements
}

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync('src/data/image-placement.json', JSON.stringify(sorted, null, 1) + '\n')
console.log('image-placement.json:', stats)
