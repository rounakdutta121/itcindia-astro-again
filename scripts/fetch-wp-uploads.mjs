#!/usr/bin/env node
/**
 * Copies /wp-content/uploads/ files from the live WordPress site into
 * public/wp-content/uploads/ at exactly the same paths (old backlinks keep working).
 *
 * What is copied:
 *   - every PDF in the WordPress media library (NABL / BIS scope PDFs, sample reports)
 *   - every uploads file referenced by the HTML of any page or post (src, srcset, href)
 *
 * Usage: node scripts/fetch-wp-uploads.mjs [--dry]
 * Re-running skips files that already exist.
 */
import fs from 'node:fs'
import path from 'node:path'

const ORIGIN = 'https://www.itcindia.org'
const OUT = path.resolve('public')
const DRY = process.argv.includes('--dry')
const UPLOAD_RE = /(?:https?:)?\/\/(?:www\.)?itcindia\.org(\/wp-content\/uploads\/[^\s"'<>()?#,]+)|(?<![\w/])(\/wp-content\/uploads\/[^\s"'<>()?#,]+)/g

async function getPage(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await fetch(url)
    if (r.ok) return { items: await r.json(), totalPages: Number(r.headers.get('x-wp-totalpages') || 1) }
    if (r.status === 400) return { items: [], totalPages: 0 } // past the last page
    await new Promise((res) => setTimeout(res, 1000 * attempt))
  }
  throw new Error(`Failed: ${url}`)
}

// WordPress can return fewer than per_page items on a full page, so page by X-WP-TotalPages
async function listAll(type, fields) {
  const items = []
  for (let page = 1, total = 1; page <= total; page++) {
    const res = await getPage(`${ORIGIN}/wp-json/wp/v2/${type}?per_page=100&page=${page}&_fields=${fields}`)
    items.push(...res.items)
    total = res.totalPages
  }
  return items
}

const wanted = new Set()
const addFrom = (html) => {
  for (const m of String(html || '').matchAll(UPLOAD_RE)) {
    const p = decodeURI(m[1] || m[2]).replace(/\/+$/, '')
    if (/\.[a-z0-9]{2,5}$/i.test(p)) wanted.add(p)
  }
}

console.log('Listing media, pages and posts…')
const media = await listAll('media', 'source_url,mime_type')
for (const m of media) if (/pdf/i.test(m.mime_type)) addFrom(m.source_url)
for (const type of ['pages', 'posts']) {
  const items = await listAll(type, 'content,excerpt')
  for (const it of items) {
    addFrom(it.content?.rendered)
    addFrom(it.excerpt?.rendered)
  }
  console.log(`${type}: ${items.length}`)
}
console.log(`Files referenced: ${wanted.size}`)
if (DRY) process.exit(0)

const list = [...wanted]
let done = 0, skipped = 0, failed = []
let bytes = 0
async function worker() {
  while (list.length) {
    const p = list.shift()
    const dest = path.join(OUT, p)
    if (fs.existsSync(dest)) { skipped++; continue }
    try {
      const r = await fetch(ORIGIN + encodeURI(p))
      if (!r.ok) throw new Error(String(r.status))
      const buf = Buffer.from(await r.arrayBuffer())
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, buf)
      bytes += buf.length
      done++
      if (done % 200 === 0) console.log(`${done} downloaded (${(bytes / 1e6).toFixed(1)} MB)`)
    } catch (e) {
      failed.push(`${p} ${e.message}`)
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
console.log(`Downloaded ${done} (${(bytes / 1e6).toFixed(1)} MB), skipped ${skipped}, failed ${failed.length}`)
if (failed.length) {
  fs.writeFileSync('scripts/fetch-wp-uploads-failed.txt', failed.join('\n') + '\n')
  console.log('Failed list: scripts/fetch-wp-uploads-failed.txt')
}
