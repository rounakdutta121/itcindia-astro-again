/**
 * Resize a generated hero into the public webp + a 1200×630 og jpg.
 * Usage: node scripts/place-hero.mjs <source> <slug>
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(path.resolve(import.meta.dirname, '../../package.json'))
const sharp = require('sharp')

const [, , source, slug] = process.argv
if (!source || !slug) {
  console.error('usage: node scripts/place-hero.mjs <source> <slug>')
  process.exit(1)
}

const root = path.resolve(import.meta.dirname, '..')
const heroOut = path.join(root, 'public/images/page-heroes', `${slug}.webp`)
const ogOut = path.join(root, 'public/og', `${slug}.jpg`)
fs.mkdirSync(path.dirname(heroOut), { recursive: true })
fs.mkdirSync(path.dirname(ogOut), { recursive: true })

const fitted = sharp(source).rotate().resize(1920, 1080, { fit: 'cover', position: 'attention' })
let quality = 78
let buf = await fitted.clone().webp({ quality }).toBuffer()
while (buf.length > 150 * 1024 && quality > 52) {
  quality -= 6
  buf = await fitted.clone().webp({ quality }).toBuffer()
}
fs.writeFileSync(heroOut, buf)

await sharp(source)
  .rotate()
  .resize(1200, 630, { fit: 'cover', position: 'attention' })
  .jpeg({ quality: 76, mozjpeg: true })
  .toFile(ogOut)

const heroKb = Math.round(buf.length / 1024)
const ogKb = Math.round(fs.statSync(ogOut).size / 1024)
console.log(`${slug}: hero ${heroKb} KB q${quality}, og ${ogKb} KB`)
