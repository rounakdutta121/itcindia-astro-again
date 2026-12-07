#!/usr/bin/env node
/**
 * Copies three things from each live WordPress page into its page JSON, so the new site keeps
 * the signals Google already has for that URL:
 *   datePublished / dateModified  – from the Yoast schema (WebPage or Article) on the live page
 *   wpType                        – "post" or "page" (posts get Article schema, like Yoast)
 *   ogImage (+ width / height)    – the live og:image, served from the same /wp-content/uploads/ path
 *
 * Read-only on the live site. Re-run any time; fields are overwritten with the live values.
 * A missing og:image file is downloaded into public/wp-content/uploads/ at the same path.
 *
 *   node scripts/import-wp-meta.mjs            (all pages in src/data/pages.json)
 *   node scripts/import-wp-meta.mjs /vibration-testing/   (one page)
 */
import fs from 'node:fs'
import path from 'node:path'
import * as cheerio from 'cheerio'
import { SITE, packFileForPath, writeFileRetry } from './lib/site.mjs'

const UA = { 'User-Agent': 'Mozilla/5.0 (ITC migration import)' }
const only = process.argv[2]
const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8')).filter((p) => !only || p.path === only)

async function postLinks() {
  const out = new Set()
  for (let page = 1, total = 1; page <= total; page++) {
    const r = await fetch(`${SITE}/wp-json/wp/v2/posts?per_page=100&page=${page}&_fields=link`, { headers: UA })
    total = Number(r.headers.get('x-wp-totalpages') || 1)
    for (const p of await r.json()) out.add(decodeURIComponent(new URL(p.link).pathname))
  }
  return out
}

function nodesOf(json) {
  const list = []
  const walk = (j) => {
    if (Array.isArray(j)) j.forEach(walk)
    else if (j && typeof j === 'object') {
      if (j['@type']) list.push(j)
      if (j['@graph']) walk(j['@graph'])
    }
  }
  walk(json)
  return list
}

async function ensureLocal(urlPath) {
  const file = path.join('public', decodeURIComponent(urlPath))
  if (fs.existsSync(file)) return true
  const r = await fetch(SITE + urlPath, { headers: UA })
  if (!r.ok) return false
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  return true
}

async function readLive(urlPath) {
  const r = await fetch(SITE + urlPath, { headers: UA, redirect: 'manual' })
  if (r.status !== 200) return { status: r.status }
  const $ = cheerio.load(await r.text())
  const nodes = $('script[type="application/ld+json"]')
    .toArray()
    .flatMap((s) => {
      try {
        return nodesOf(JSON.parse($(s).text()))
      } catch {
        return []
      }
    })
  const types = (n) => [].concat(n['@type'])
  const main =
    nodes.find((n) => types(n).some((t) => /Article|Posting/.test(t))) ||
    nodes.find((n) => types(n).includes('WebPage'))
  const meta = (p) => $(`meta[property="${p}"]`).attr('content') || ''
  return {
    status: 200,
    datePublished: main?.datePublished || meta('article:published_time') || '',
    dateModified: main?.dateModified || meta('article:modified_time') || '',
    ogImage: meta('og:image'),
    ogImageWidth: meta('og:image:width'),
    ogImageHeight: meta('og:image:height'),
  }
}

const posts = await postLinks()
const stats = { pages: 0, dates: 0, ogImage: 0, downloaded: 0, notLive: [] }
const queue = [...pages]
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const file = packFileForPath(p.path)
      if (!fs.existsSync(file)) continue
      const live = await readLive(p.path).catch((e) => ({ status: e.message }))
      if (live.status !== 200) {
        stats.notLive.push(`${p.path} (${live.status})`)
        continue
      }
      const page = JSON.parse(fs.readFileSync(file, 'utf8'))
      page.wpType = posts.has(decodeURIComponent(p.path)) ? 'post' : 'page'
      for (const k of ['datePublished', 'dateModified']) {
        if (live[k]) page[k] = live[k]
        else delete page[k]
      }
      if (live.datePublished || live.dateModified) stats.dates++
      delete page.ogImage
      delete page.ogImageWidth
      delete page.ogImageHeight
      const img = live.ogImage && new URL(live.ogImage, SITE)
      if (img && img.origin === SITE && img.pathname.startsWith('/wp-content/uploads/')) {
        const existed = fs.existsSync(path.join('public', decodeURIComponent(img.pathname)))
        if (await ensureLocal(img.pathname)) {
          page.ogImage = img.pathname
          if (live.ogImageWidth && live.ogImageHeight) {
            page.ogImageWidth = Number(live.ogImageWidth)
            page.ogImageHeight = Number(live.ogImageHeight)
          }
          stats.ogImage++
          if (!existed) stats.downloaded++
        }
      }
      writeFileRetry(file, JSON.stringify(page, null, 2)) // same format as the import scripts
      stats.pages++
    }
  }),
)
console.log(
  `Updated ${stats.pages} pages · dates on ${stats.dates} · own og:image on ${stats.ogImage} (${stats.downloaded} downloaded) · ${posts.size} WordPress posts`,
)
if (stats.notLive.length) console.log(`Not 200 on the live site (left unchanged): ${stats.notLive.join(', ')}`)
