#!/usr/bin/env node
/**
 * Writes the project's vercel.json and src/data/redirects.json from:
 *   --from  the SEO handover vercel.json (60 rules: 57 page redirects + tag/category rules)
 *   --xlsx  ITC-India-Developer-SEO-Sheet.xlsx ("Menu Link Fixes": old staging-only URLs)
 *   plus src/data/redirects-extra.json (redirects the live WordPress site answers today)
 *
 * Every redirect is a 301 to a URL ending in "/". Each page rule matches the old URL with
 * or without its trailing slash, so both reach the target in ONE hop.
 * Last rule: any other path without a trailing slash (and without a file extension) → "/".
 *
 * Usage:
 *   node scripts/make-vercel-json.mjs --from "C:/…/vercel.json" --xlsx "C:/…/ITC-India-Developer-SEO-Sheet.xlsx"
 */
import fs from 'node:fs'
import { readXlsx } from './lib/xlsx-read.mjs'
import { writeFileRetry } from './lib/site.mjs'

const args = process.argv.slice(2)
const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null)
const from = arg('--from')
const xlsx = arg('--xlsx')
if (!from || !xlsx) {
  console.error('Usage: node scripts/make-vercel-json.mjs --from <handover vercel.json> --xlsx <SEO sheet>')
  process.exit(1)
}

const pages = new Set(JSON.parse(fs.readFileSync('src/data/pages.json', 'utf8')).map((p) => p.path))
const handover = JSON.parse(fs.readFileSync(from, 'utf8'))
const problems = []
const exact = {} // old path with slash → target (for client-side links)
const redirects = []

const isPattern = (s) => /[:*(]/.test(s)
const checkTarget = (dest, src) => {
  if (!dest.endsWith('/')) problems.push(`${src}: destination "${dest}" has no trailing slash`)
  if (!pages.has(dest)) problems.push(`${src}: destination "${dest}" is not a page this site builds`)
}

function addExact(oldPath, dest) {
  const withSlash = oldPath.endsWith('/') ? oldPath : `${oldPath}/`
  if (pages.has(withSlash)) {
    problems.push(`${withSlash}: is a live page in the sheet, skipped redirect`)
    return
  }
  if (exact[withSlash]) return
  checkTarget(dest, withSlash)
  exact[withSlash] = dest
  redirects.push({
    source: `${withSlash.slice(0, -1)}(/?)`, // "/old-url" and "/old-url/"
    destination: dest,
    statusCode: 301,
  })
}

// 1) Page redirects from the handover file (exact URLs first, in file order)
const patternRules = []
for (const r of handover.redirects) {
  if (r.statusCode !== 301) problems.push(`${r.source}: status ${r.statusCode} changed to 301`)
  if (isPattern(r.source)) patternRules.push(r)
  else addExact(r.source, r.destination)
}

// 2) Staging-only URLs from "Menu Link Fixes" (only matters if they were ever shared)
const menuFixes = readXlsx(xlsx)['Menu Link Fixes'] || []
for (const [wrongCell, right] of menuFixes.slice(1)) {
  const wrong = (wrongCell || '').trim().split(/\s/)[0] // drop notes like "(linked from …)"
  if (/^\/[^ ]+$/.test(wrong) && /^\/[^ ]*\/$/.test(right || '')) addExact(wrong, right)
}

// 2b) Redirects the live WordPress site answers that the handover file does not list
//     (src/data/redirects-extra.json: WordPress slug guesses, old sitemap URLs, blog paging)
const extra = JSON.parse(fs.readFileSync('src/data/redirects-extra.json', 'utf8'))
for (const [oldPath, dest] of Object.entries(extra.exact || {})) addExact(oldPath, dest)
for (const [oldFile, dest] of Object.entries(extra.files || {})) {
  redirects.push({ source: oldFile, destination: dest, statusCode: 301 })
}

// 3) Pattern rules (/tag/*, /category/*, extra patterns) after the exact ones
for (const r of [...patternRules, ...(extra.patterns || [])]) {
  checkTarget(r.destination, r.source)
  // "/tag/:slug*" does not match "/tag/x/" (trailing slash) on Vercel, so old WordPress tag and
  // category URLs returned 404. A plain regex group matches every depth, with or without the slash.
  const source = r.source.replace(//:w+*$/, "/(.*)")
  redirects.push({ source, destination: r.destination, statusCode: 301 })
}

// 4) One hop to the trailing-slash URL for everything else (files with an extension excluded).
//    Vercel's own "trailingSlash": true would answer 308, so this explicit 301 is used instead.
redirects.push({ source: '/((?!.*\\.).*[^/])', destination: '/$1/', statusCode: 301 })

const vercel = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  cleanUrls: false,
  redirects,
  headers: [
    {
      // STAGING ONLY – delete this block on launch day (see docs/SEO-STEP-1.md)
      source: '/(.*)',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    },
  ],
}

writeFileRetry('vercel.json', JSON.stringify(vercel, null, 2) + '\n')
writeFileRetry('src/data/redirects.json', JSON.stringify(exact, null, 1) + '\n')
console.log(`vercel.json: ${redirects.length} redirects (${Object.keys(exact).length} exact URLs, ${patternRules.length} patterns, 1 trailing-slash rule)`)
for (const p of problems) console.log('WARN', p)
