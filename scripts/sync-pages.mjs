#!/usr/bin/env node
/**
 * Keeps src/data/pages.json (the list of URLs the site builds) in step with the page JSON files:
 * h1 and noindex come from src/data/migrated/<slug>.json, which the imports write.
 * Runs at the start of every build, so a re-run of import-itc-content.mjs needs no manual edit.
 * Adding or removing URLs is still done with scripts/import-seo-sheet.mjs.
 */
import fs from 'node:fs'
import { packFileForPath } from './lib/site.mjs'

const file = 'src/data/pages.json'
const pages = JSON.parse(fs.readFileSync(file, 'utf8'))
let changed = 0
for (const p of pages) {
  const json = packFileForPath(p.path)
  if (!fs.existsSync(json)) continue // the build reports the missing file
  const page = JSON.parse(fs.readFileSync(json, 'utf8'))
  const noindex = /noindex/i.test(page.robots || '') || undefined
  if ((page.h1 && page.h1 !== p.h1) || noindex !== p.noindex) {
    if (page.h1) p.h1 = page.h1
    p.noindex = noindex
    changed++
  }
}
fs.writeFileSync(file, JSON.stringify(pages, null, 1) + '\n')
console.log(`pages.json: ${pages.length} pages, ${changed} updated from page JSON`)
