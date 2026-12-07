/**
 * Resize a generated content photo to 1200×900 WebP under 120 KB.
 * Usage: node scripts/place-content.mjs <source> <public-path-without-leading-slash>
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(path.resolve(import.meta.dirname, '../../package.json'))
const sharp = require('sharp')

const [, , source, rel] = process.argv
if (!source || !rel) {
  console.error('usage: node scripts/place-content.mjs <source> <public/images/content/file.webp>')
  process.exit(1)
}

const out = path.resolve(import.meta.dirname, '..', rel)
fs.mkdirSync(path.dirname(out), { recursive: true })
const fitted = sharp(source).rotate().resize(1200, 900, { fit: 'cover', position: 'attention' })
let quality = 78
let buf = await fitted.clone().webp({ quality }).toBuffer()
while (buf.length > 120 * 1024 && quality > 50) {
  quality -= 6
  buf = await fitted.clone().webp({ quality }).toBuffer()
}
fs.writeFileSync(out, buf)
console.log(`${rel}: ${Math.round(buf.length / 1024)} KB q${quality}`)
