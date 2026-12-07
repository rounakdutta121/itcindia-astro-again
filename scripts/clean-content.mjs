#!/usr/bin/env node
/**
 * Cleans the WordPress text that import-itc-content.mjs copies into the page JSON (contentHtml),
 * without changing the wording:
 *   - removes old WordPress forms (Contact Form 7 "Contact Us", the PCB course sign-up). They cannot
 *     send anything on the new site and their captcha is broken.
 *   - repairs internal links that point to no page: non-breaking hyphens (U+2011) typed into URLs,
 *     and a few links the old editor mangled (LINK_FIXES).
 *   - turns header-only tables (one-cell text boxes on the old pages) into paragraphs, so the text shows.
 *
 * Idempotent; runs at the start of every build, so a re-import is cleaned again automatically.
 *   node scripts/clean-content.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import * as cheerio from 'cheerio'
import { writeFileRetry } from './lib/site.mjs'

const DIR = 'src/data/migrated'
const pages = new Set(JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8')).map((p) => decodeURIComponent(p.path)))
const redirects = JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8'))

/** Links the old editor broke beyond repair by rule → the page they meant. */
const LINK_FIXES = {
  '/iec‑60601‑2‑21...‑infant‑radiant‑warmers/':
    '/iec%e2%80%8260601-2-212020-medical-electrical-equipment-particular-requirements-for-the-basic-safety-and-essential-performance-of-infant-radiant-warmers/',
  '/iec-e2-80-8260601-2-212020-medical-electrical-equipment-particular-requirements-for-the-basic-safety-and-essential-perfo/':
    '/iec%e2%80%8260601-2-212020-medical-electrical-equipment-particular-requirements-for-the-basic-safety-and-essential-performance-of-infant-radiant-warmers/',
}

const resolves = (p) => pages.has(p) || Boolean(redirects[p])

function fixHref(href) {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  const [rawPath, rest = ''] = href.split(/(?=[?#])/)
  let decoded
  try {
    decoded = decodeURIComponent(rawPath)
  } catch {
    return href
  }
  if (/\.[a-z0-9]{2,5}$/i.test(decoded)) return href // files
  const slash = decoded.endsWith('/') ? decoded : `${decoded}/`
  if (resolves(slash)) return href
  if (LINK_FIXES[slash]) return LINK_FIXES[slash] + rest
  const hyphens = slash.replace(/[‐‑‒–]/g, '-')
  if (hyphens !== slash && resolves(hyphens)) return hyphens + rest
  return href
}

const stats = { files: 0, forms: 0, links: 0, tables: 0 }
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.json'))) {
  const file = path.join(DIR, f)
  const raw = fs.readFileSync(file, 'utf8')
  const page = JSON.parse(raw)
  let changed = false

  if (page.contentHtml && /<form[\s>]|wpcf7/.test(page.contentHtml)) {
    const $ = cheerio.load(page.contentHtml, null, false)
    const blocks = $('.wpcf7, form').toArray()
    stats.forms += $('form').length
    for (const el of blocks) $(el).remove()
    page.contentHtml = $.html()
    changed = true
  }

  // Tables that have only a header row (the old page used a one-cell table as a text box): the page
  // shows tables with rows only, so this text was hidden. Keep it as a paragraph (or bullets).
  for (const sec of page.sections || []) {
    const keep = []
    for (const t of sec.tables || []) {
      if ((t.rows || []).length) {
        keep.push(t)
        continue
      }
      const cells = (t.headers || []).map((h) => String(h).trim()).filter((h) => h && !/^event not found$/i.test(h))
      if (cells.length === 1) sec.paragraphs = [...(sec.paragraphs || []), cells[0]]
      else if (cells.length > 1) sec.bullets = [...(sec.bullets || []), ...cells]
      stats.tables++
      changed = true
    }
    if (sec.tables) sec.tables = keep
  }

  // hrefs anywhere in the page (contentHtml and the older section paragraphs)
  const fixLinks = (s) =>
    s.replace(/href="([^"]+)"/g, (m, href) => {
      const fixed = fixHref(href)
      if (fixed === href) return m
      stats.links++
      return `href="${fixed}"`
    })
  const walk = (v) => {
    if (typeof v === 'string') return v.includes('href="') ? fixLinks(v) : v
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
    return v
  }
  const before = stats.links
  const next = walk(page)
  if (stats.links !== before) changed = true

  if (changed) {
    writeFileRetry(file, JSON.stringify(next, null, 2))
    stats.files++
  }
}
console.log(`clean-content: ${stats.files} files changed · ${stats.forms} forms removed · ${stats.links} links repaired · ${stats.tables} header-only tables turned into text`)
