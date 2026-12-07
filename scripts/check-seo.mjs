#!/usr/bin/env node
/**
 * Step 1 acceptance check against a running server (local: npm run preview, or staging):
 *   - every page in src/data/pages.json: 200, its own <title>, meta description, canonical,
 *     robots and exactly one <h1>, all matching the page JSON (in the raw HTML, no JS)
 *   - every redirect: one 301 to a URL ending in "/" that returns 200
 *   - URLs without the trailing slash: one 301 to the slash version
 *   - made-up and spam URLs: 404
 *   - sitemap.xml, robots.txt, llms.txt, NABL PDFs under /wp-content/uploads/
 * Usage: node scripts/check-seo.mjs [baseUrl]   (default http://localhost:4173)
 */
import fs from 'node:fs'
import path from 'node:path'

const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const SITE = 'https://www.itcindia.org'
const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))
const redirects = JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8'))
const slug = (p) => (p.replace(/^\/+|\/+$/g, '') || 'home').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)

const fails = []
const fail = (msg) => fails.push(msg)
const get = (p) => fetch(BASE + p, { redirect: 'manual' })
const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const attr = (html, re) => {
  const m = html.match(re)
  return m ? decode(m[1]) : null
}

async function pool(items, n, fn) {
  const queue = [...items]
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await fn(queue.shift()) }))
}

// 1) Pages
const titles = new Map()
await pool(pages, 8, async (entry) => {
  const r = await get(entry.path)
  if (r.status !== 200) return fail(`${entry.path}: HTTP ${r.status}`)
  const html = await r.text()
  const json = JSON.parse(fs.readFileSync(path.join('src/data/migrated', slug(entry.path) + '.json'), 'utf8'))
  const title = attr(html, /<title>([^<]*)<\/title>/)
  const desc = attr(html, /<meta name="description" content="([^"]*)"/)
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/)
  const robots = attr(html, /<meta name="robots" content="([^"]*)"/)
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) =>
    decode(m[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(),
  )
  if (title !== json.seoTitle) fail(`${entry.path}: title "${title}" ≠ "${json.seoTitle}"`)
  if ((desc || '') !== (json.metaDescription || '')) fail(`${entry.path}: meta description differs`)
  if (canonical !== SITE + entry.path) fail(`${entry.path}: canonical ${canonical}`)
  if (!robots) fail(`${entry.path}: no robots meta`)
  if (h1s.length !== 1) fail(`${entry.path}: ${h1s.length} H1s`)
  else if (h1s[0] !== json.h1) fail(`${entry.path}: H1 "${h1s[0]}" ≠ "${json.h1}"`)
  if (/Coming soon/i.test(html)) fail(`${entry.path}: contains "Coming soon"`)
  if (title) titles.set(title, [...(titles.get(title) || []), entry.path])
})
for (const [t, ps] of titles) if (ps.length > 1) fail(`duplicate title "${t}": ${ps.join(', ')}`)

// 2) Redirects (with and without trailing slash): one 301 hop, target ends in "/" and returns 200
const redirectList = Object.entries(redirects).flatMap(([from, to]) => [[from, to], [from.slice(0, -1), to]])
await pool(redirectList, 8, async ([from, to]) => {
  const r = await get(from)
  const loc = r.headers.get('location')
  if (r.status !== 301) return fail(`${from}: HTTP ${r.status} (want 301)`)
  if (loc !== to) return fail(`${from}: → ${loc} (want ${to})`)
  const t = await get(loc)
  if (t.status !== 200) fail(`${from}: target ${loc} returns ${t.status}`)
})

// 3) Trailing slash, patterns, 404s, files
const expect = async (p, status, location) => {
  const r = await get(p)
  const loc = r.headers.get('location')
  if (r.status !== status || (location && loc !== location)) {
    fail(`${p}: HTTP ${r.status}${loc ? ' → ' + loc : ''} (want ${status}${location ? ' → ' + location : ''})`)
  }
  return r
}
await expect('/battery-testing', 301, '/battery-testing/')
await expect('/about-us/bluetooth-testing', 301, '/about-us/bluetooth-testing/')
await expect('/tag/emc/', 301, '/blog/')
await expect('/category/news/', 301, '/blog/')
await expect('/category/iec-61439-1/', 301, '/iec-61439-1-low-voltage-switchgear-and-controlgear-assemblies/')
for (const p of [
  '/this-page-does-not-exist-xyz/',
  '/xyz-not-real/',
  '/vibration-testing/random-vibration/',
  '/drop-testing/',
  '/wp-content/uploads/not-a-real-file.pdf',
]) {
  const r = await expect(p, 404)
  const html = await r.text()
  if (!/<meta name="robots" content="noindex/.test(html)) fail(`${p}: 404 page is not noindex`)
}
// spam posts injected into the old WordPress site: 410 Gone from middleware.js (GO-LIVE check #8)
for (const p of ['/slot-big-bass-bonanza-megaways/', '/founding-of-youtube-a-short-history/', '/digital-marketing-trends-that-still-matter-in-2026/']) {
  const r = await expect(p, 410)
  const html = await r.text()
  if (!/<meta name="robots" content="noindex/.test(html)) fail(`${p}: 410 page is not noindex`)
}
const sm = await expect('/sitemap.xml', 200)
const smText = await sm.text()
const locs = [...smText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
if (!smText.startsWith('<?xml')) fail('sitemap.xml is not XML')
if (locs.some((l) => !l.endsWith('/'))) fail('sitemap has a URL without trailing slash')
for (const p of ['/thank-you/', '/payment/', '/confirm-subscription/']) if (locs.includes(SITE + p)) fail(`sitemap contains noindex page ${p}`)
for (const from of Object.keys(redirects)) if (locs.includes(SITE + from)) fail(`sitemap contains redirected URL ${from}`)
await expect('/robots.txt', 200)
await expect('/llms.txt', 200)
for (const pdf of [
  '/wp-content/uploads/2019/03/ITCIndia-Full-NABL-Scope.pdf',
  '/wp-content/uploads/2015/03/NABL-Scope-Full.pdf',
  '/wp-content/uploads/2015/03/ITC-India-NABL-Accreditation-Electrical-Testing-Scope-T-1811.15.17.pdf',
  '/wp-content/uploads/2025/05/Scope-76318-TC-6601-1720516638.pdf',
]) {
  const r = await expect(pdf, 200)
  if (r.headers.get('content-type') !== 'application/pdf' && !BASE.includes('localhost')) fail(`${pdf}: not served as PDF`)
}

console.log(
  `Checked ${pages.length} pages, ${redirectList.length} redirect URLs, sitemap ${locs.length} URLs, 404s, PDFs against ${BASE}`,
)
if (fails.length) {
  console.log(`\nFAILED (${fails.length}):\n  ` + fails.slice(0, 80).join('\n  '))
  process.exit(1)
}
console.log('All checks passed.')
