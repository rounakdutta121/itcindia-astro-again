#!/usr/bin/env node
/**
 * /services/ – "All Testing Services A–Z" (SEO handover: "All services page").
 * Builds the page text from the site's own page list, so it never goes stale:
 * every indexable WordPress *page* (blog posts excluded) except the company/utility pages below,
 * grouped by first letter, link text = the page H1.
 *
 * Runs at the start of every build; writes src/data/migrated/services.json only when the list changed.
 */
import fs from 'node:fs'
import { packFileForPath, writeFileRetry } from './lib/site.mjs'

const NOT_SERVICES = new Set([
  '/',
  '/about-us/',
  '/about-us/tec-fee-schedule/',
  '/blog/',
  '/contact-us/',
  '/control-panel-training-program/',
  '/customer-support/',
  '/inquiry/',
  '/jobs/',
  '/nabl-scope-certificate-india/',
  '/privacy-policy/',
  '/products/',
  '/services/',
  '/terms-conditions/',
  '/training/',
  '/welcome-to-itc-india/welcome-to-get-your-pcb-in-an-emc-proof-way-course/',
])

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const services = []
for (const p of JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))) {
  if (p.noindex || NOT_SERVICES.has(p.path)) continue
  const file = packFileForPath(p.path)
  if (!fs.existsSync(file)) continue
  const page = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (page.wpType !== 'page') continue
  services.push({ path: p.path, name: (page.h1 || p.h1).trim() })
}
services.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }))

const groups = new Map()
for (const s of services) {
  const first = s.name[0].toUpperCase()
  const key = /[A-Z]/.test(first) ? first : '0–9'
  if (!groups.has(key)) groups.set(key, [])
  groups.get(key).push(s)
}

const html = [
  `<p>Every testing and calibration service at ITC India, A–Z. Can't find your product? <a href="/inquiry/">Send us the details</a> and we will confirm the right standard.</p>`,
  `<p>Looking by product instead? See <a href="/products/">products we test</a>.</p>`,
  ...[...groups].map(
    ([letter, list]) =>
      `<h2>${letter}</h2>\n<ul>\n${list.map((s) => `<li><a href="${s.path}">${esc(s.name)}</a></li>`).join('\n')}\n</ul>`,
  ),
].join('\n')

const file = packFileForPath('/services/')
const page = JSON.parse(fs.readFileSync(file, 'utf8'))
// Always rewrite so live-match / imports cannot leave the old marketing sections in place.
page.contentHtml = html
page.contentSource = 'scripts/build-services-page.mjs (A–Z list from src/data/pages.json)'
page.ok = true
delete page.seoOnly
// Drop scraped section fallback — this page is the generated A–Z list only.
page.sections = []
writeFileRetry(file, JSON.stringify(page, null, 2))
console.log(`services page: ${services.length} services in ${groups.size} letter groups`)
