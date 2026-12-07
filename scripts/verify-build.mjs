#!/usr/bin/env node
/**
 * Runs after `astro build` (npm "postbuild"). Fails the build when a built page breaks an SEO rule:
 *   - exactly one <h1>, a <title>, a self canonical and a robots meta on every page
 *   - every file the pages link to under /wp-content/ or /images/ exists in dist/
 *   - no WordPress boilerplate line or "Coming soon" text
 * The page JSON fields themselves are validated while building (src/lib/pages.ts).
 */
import fs from 'node:fs'
import path from 'node:path'
import { SITE } from './lib/site.mjs'

const pages = JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8'))
const errors = []
const missingFiles = new Set()

for (const p of pages) {
  const file = path.join('dist', decodeURIComponent(p.path), 'index.html')
  if (!fs.existsSync(file)) {
    errors.push(`${p.path}: not built`)
    continue
  }
  const html = fs.readFileSync(file, 'utf8')
  const h1 = (html.match(/<h1[\s>]/g) || []).length
  if (h1 !== 1) errors.push(`${p.path}: ${h1} <h1> elements (need exactly 1)`)
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${p.path}: no <title>`)
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
  if (canonical !== SITE + p.path) errors.push(`${p.path}: canonical ${canonical}`)
  if (!/<meta name="robots" content="[^"]+"/.test(html)) errors.push(`${p.path}: no robots meta`)
  if (/thank you for reading this post|coming soon/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) {
    errors.push(`${p.path}: boilerplate or "Coming soon" text`)
  }
  for (const m of html.matchAll(/(?:src|href|srcset)="(\/(?:wp-content|images)\/[^"\s]+)/g)) {
    let u = m[1].split(/[?#]/)[0]
    try {
      u = decodeURIComponent(u)
    } catch {}
    if (!fs.existsSync(path.join('dist', u))) missingFiles.add(`${u} (on ${p.path})`)
  }
}
for (const f of ['404.html', 'sitemap.xml', 'robots.txt', 'llms.txt']) {
  if (!fs.existsSync(path.join('dist', f))) errors.push(`dist/${f} missing`)
}
for (const f of missingFiles) errors.push(`missing file ${f}`)

if (errors.length) {
  console.error(`verify-build: ${errors.length} problem(s)\n  ` + errors.slice(0, 50).join('\n  '))
  process.exit(1)
}
console.log(`verify-build: ${pages.length} pages OK (one H1, title, self canonical, robots, files present)`)
