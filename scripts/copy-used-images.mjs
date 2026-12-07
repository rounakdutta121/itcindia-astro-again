#!/usr/bin/env node
/**
 * One-off migration helper (kept for reference): copies into public/images/ only the image files
 * the built site actually references, from the React project's public/images/ folder.
 * Run after a build:  node scripts/copy-used-images.mjs ../public
 * /wp-content/uploads/ is copied whole (old image and PDF URLs must keep working).
 */
import fs from 'node:fs'
import path from 'node:path'

const from = process.argv[2]
if (!from) {
  console.error('Usage: node scripts/copy-used-images.mjs <old public folder>')
  process.exit(1)
}
const RE = /\/images\/[^"'\s)>,\\]+?\.(?:webp|jpe?g|png|svg|gif|avif)/gi
const used = new Set()
;(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f)
    if (fs.statSync(p).isDirectory()) {
      if (f !== 'wp-content' && f !== 'images') walk(p)
    } else if (/\.(html|js|css|xml)$/.test(f)) {
      for (const m of fs.readFileSync(p, 'utf8').matchAll(RE)) {
        let u = m[0]
        try {
          u = decodeURIComponent(u)
        } catch {}
        used.add(u)
      }
    }
  }
})('dist')

let bytes = 0
const missing = []
for (const u of used) {
  const src = path.join(from, u)
  const dst = path.join('public', u)
  if (!fs.existsSync(src)) {
    missing.push(u)
    continue
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  if (!fs.existsSync(dst)) fs.copyFileSync(src, dst)
  bytes += fs.statSync(src).size
}
console.log(`${used.size} images referenced · ${(bytes / 1e6).toFixed(1)} MB in public/images · missing: ${missing.length}`)
for (const m of missing.slice(0, 20)) console.log('  missing', m)
