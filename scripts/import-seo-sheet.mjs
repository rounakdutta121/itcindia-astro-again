#!/usr/bin/env node
/**
 * Step 1 – copies the SEO fields from ITC-India-Developer-SEO-Sheet.xlsx ("All URLs" tab)
 * into each page's JSON (src/data/migrated/<slug>.json):
 *   seoTitle, metaDescription, h1, canonical, robots, sheetAction
 * and writes src/data/pages.json (the list of URLs the site builds).
 *
 * Nothing is typed by hand. The Step 2 import (import-itc-content.mjs) writes the same
 * fields later and may overwrite them.
 *
 * Usage:
 *   node scripts/import-seo-sheet.mjs --xlsx "C:/path/ITC-India-Developer-SEO-Sheet.xlsx" [--dry]
 */
import fs from 'node:fs'
import path from 'node:path'
import { readXlsx } from './lib/xlsx-read.mjs'
import { SITE, packFileForPath, HANDCRAFTED_PATHS } from './lib/site.mjs'

const args = process.argv.slice(2)
const xlsx = args[args.indexOf('--xlsx') + 1]
const DRY = args.includes('--dry')
if (!xlsx || !fs.existsSync(xlsx)) {
  console.error('Pass --xlsx <path to ITC-India-Developer-SEO-Sheet.xlsx>')
  process.exit(1)
}

const sheet = readXlsx(xlsx)['All URLs']
if (!sheet) throw new Error('No "All URLs" tab in the workbook')
const header = sheet[0].map((h) => h.trim().toLowerCase())
const col = (startsWith) => {
  const i = header.findIndex((h) => h.startsWith(startsWith))
  if (i < 0) throw new Error(`Column "${startsWith}" not found. Header: ${sheet[0].join(' | ')}`)
  return i
}
const C = {
  path: col('url path'),
  canonical: col('live url'),
  action: col('action'),
  title: col('title tag'),
  meta: col('meta description'),
  h1: col('h1'),
}

const NOT_BUILT = new Set(['301', '410'])
const report = { updated: 0, created: 0, warnings: [] }
const pages = []

for (const row of sheet.slice(1)) {
  const urlPath = (row[C.path] || '').trim()
  if (!urlPath) continue
  const action = (row[C.action] || '').trim().toUpperCase()
  if (NOT_BUILT.has(action)) continue // redirects (vercel.json) and 410s are not built

  if (!urlPath.startsWith('/') || !urlPath.endsWith('/')) {
    report.warnings.push(`${urlPath}: path must start and end with "/"`)
    continue
  }
  const seoTitle = (row[C.title] || '').trim()
  const metaDescription = (row[C.meta] || '').trim()
  const h1 = (row[C.h1] || '').trim()
  if (!seoTitle || !h1 || (!metaDescription && action !== 'NOINDEX')) {
    report.warnings.push(`${urlPath}: missing title, meta or H1 in the sheet`)
  }
  const canonical = SITE + urlPath // always the page itself
  const sheetCanonical = (row[C.canonical] || '').trim()
  if (sheetCanonical && sheetCanonical !== canonical) {
    report.warnings.push(`${urlPath}: sheet canonical "${sheetCanonical}" differs; using ${canonical}`)
  }
  const robots = action === 'NOINDEX' ? 'noindex, follow' : 'index, follow'

  const file = packFileForPath(urlPath)
  let pack
  if (fs.existsSync(file)) {
    pack = JSON.parse(fs.readFileSync(file, 'utf8'))
    report.updated++
  } else {
    // No migrated content yet (Step 2 brings it). Hold only the SEO fields.
    pack = {
      path: urlPath.replace(/\/$/, '') || '/',
      slug: path.basename(file, '.json'),
      ok: false,
      seoOnly: true,
      source: canonical,
      sections: [],
      images: [],
      hero: null,
    }
    report.created++
  }
  Object.assign(pack, { seoTitle, metaDescription, h1, canonical, robots, sheetAction: action })
  if (!DRY) fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n')

  pages.push({
    path: urlPath,
    h1,
    kind: HANDCRAFTED_PATHS.includes(urlPath) ? 'handcrafted' : 'article',
    noindex: action === 'NOINDEX' || undefined,
  })
}

pages.sort((a, b) => a.path.localeCompare(b.path))
if (!DRY) fs.writeFileSync('src/data/pages.json', JSON.stringify(pages, null, 1) + '\n')

console.log(`Pages built: ${pages.length} (JSON updated ${report.updated}, created ${report.created})`)
for (const w of report.warnings) console.log('WARN', w)
