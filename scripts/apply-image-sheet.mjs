/**
 * Applies the image migration sheet to page JSON:
 * - KEEP: set the exact final alt on the named src
 * - REMOVE: drop that src from images, scrapedImages, section images, and contentHtml
 * - Every migrated-page hero: write heroAlt
 * - Regenerated heroes that already exist on disk: point heroPortrait at the new hero
 *   and set og:image to the cropped /og/<slug>.jpg
 */
import fs from 'node:fs'
import path from 'node:path'

const astroRoot = path.resolve(import.meta.dirname, '..')
const dataDir = path.join(astroRoot, 'src/data/migrated')
const sheet = JSON.parse(
  fs.readFileSync(path.resolve(astroRoot, '..', 'tmp-image-sheet.json'), 'utf8'),
)
/** Heroes actually replaced with a new photograph. Do not retarget every old hero file. */
const PLACED = new Set([
  'emc-emi-testing',
  'electrical-safety-testing-for-medical-device',
  'energy-meter-calibration-testing-nabl',
  'usability-testing-of-medical-devices-iec-62366',
  'testing-of-packing-for-transportations-lithium-ion-batteries',
  'battery-testing',
  'ip-67-waterproof-testing',
  'ip-testing-procedure',
  'pirpassive-infrared-sensor-testing',
  'insulation-resistance-test-on-cable-as-per-is-10810',
  'calibration-of-temperature-sensor',
  'drop-ball-impact-test',
  'calibration-of-volumetric-glassware',
  'iec-62304-medical-device-software-system-testing',
  'ip-66-ingress-protection-testing',
  'iec-60601-1',
  'medical-electrical-equipment',
  'testing-of-chemical-composition',
])

const CUSTOM = new Set([
  '/',
  '/about-us/',
  '/vibration-testing/',
  '/salt-spray-testing/',
  '/jss-55555-testing/',
])

function slugOf(url) {
  return (url.replace(/^\/+|\/+$/g, '') || 'home').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)
}

function load(url) {
  const file = path.join(dataDir, `${slugOf(url)}.json`)
  if (!fs.existsSync(file)) return null
  return { file, pack: JSON.parse(fs.readFileSync(file, 'utf8')) }
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function setImgAlt(html, src, alt) {
  if (!html || !html.includes(src)) return html
  const safeAlt = alt.replace(/"/g, '&quot;')
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    if (!tag.includes(src)) return tag
    if (/\salt=("[^"]*"|'[^']*')/i.test(tag)) {
      return tag.replace(/\salt=("[^"]*"|'[^']*')/i, ` alt="${safeAlt}"`)
    }
    return tag.replace(/<img\b/i, `<img alt="${safeAlt}"`)
  })
}

function replaceSrc(pack, from, to) {
  const swap = (im) => {
    if (im.src === from) im.src = to
  }
  walkImageArrays(pack, (_arr, _i, im) => swap(im))
  if (typeof pack.contentHtml === 'string' && pack.contentHtml.includes(from)) {
    pack.contentHtml = pack.contentHtml.split(from).join(to)
  }
}

function walkImageArrays(pack, fn) {
  const visit = (arr) => {
    if (!Array.isArray(arr)) return
    for (let i = arr.length - 1; i >= 0; i--) {
      const im = arr[i]
      if (im && typeof im.src === 'string') fn(arr, i, im)
    }
  }
  visit(pack.images)
  visit(pack.scrapedImages)
  for (const sec of pack.sections || []) visit(sec.images)
}

const changed = []
const missing = []
const files = new Map()

function get(url) {
  if (files.has(url)) return files.get(url)
  const loaded = load(url)
  files.set(url, loaded)
  if (!loaded) missing.push(url)
  return loaded
}

for (const row of sheet) {
  if (row.action === 'KEEP' && !row.slot.startsWith('Hero') && !row.slot.startsWith('Home') && !row.slot.startsWith('Share')) {
    const src = (row.where.match(/find src "([^"]+)"/) || [])[1]
    if (!src || !row.alt) continue
    const loaded = get(row.url)
    if (!loaded) continue
    let hits = 0
    walkImageArrays(loaded.pack, (_arr, _i, im) => {
      if (im.src === src && im.alt !== row.alt) {
        im.alt = row.alt
        hits++
      }
    })
    if (typeof loaded.pack.contentHtml === 'string') {
      const next = setImgAlt(loaded.pack.contentHtml, src, row.alt)
      if (next !== loaded.pack.contentHtml) {
        loaded.pack.contentHtml = next
        hits++
      }
    }
    if (hits) changed.push(`alt ${row.url} ${src}`)
  }

  if (row.action === 'REGENERATE' && !row.slot.startsWith('Hero')) {
    const from = (row.where.match(/replace src "([^"]+)"/) || [])[1]
    const to = (row.where.match(/with "([^"]+)"/) || [])[1]
    if (from && to && fs.existsSync(path.join(astroRoot, 'public', to.replace(/^\//, '')))) {
      const loaded = get(row.url)
      if (loaded) {
        replaceSrc(loaded.pack, from, to)
        walkImageArrays(loaded.pack, (_a, _i, im) => {
          if (im.src === to) im.alt = row.alt
        })
        if (typeof loaded.pack.contentHtml === 'string') {
          loaded.pack.contentHtml = setImgAlt(loaded.pack.contentHtml, to, row.alt)
        }
        changed.push(`content ${row.url} ${to}`)
      }
    }
  }

  if (row.action === 'REMOVE') {
    const src = (row.where.match(/src ([^\s)]+)/) || [])[1]
    if (!src) continue
    const loaded = get(row.url)
    if (!loaded) continue
    walkImageArrays(loaded.pack, (arr, i, im) => {
      if (im.src === src) arr.splice(i, 1)
    })
    if (typeof loaded.pack.contentHtml === 'string' && loaded.pack.contentHtml.includes(src)) {
      loaded.pack.contentHtml = loaded.pack.contentHtml.replace(
        new RegExp(`<img\\b[^>]*src=["']${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'gi'),
        '',
      )
    }
    changed.push(`remove ${row.url} ${src}`)
  }

  if (row.slot.startsWith('Hero') && row.alt && !CUSTOM.has(row.url)) {
    const loaded = get(row.url)
    if (!loaded) continue
    if (loaded.pack.heroAlt !== row.alt) {
      loaded.pack.heroAlt = row.alt
      changed.push(`heroAlt ${row.url}`)
    }
    const slug = slugOf(row.url)
    const heroFile = path.join(astroRoot, 'public/images/page-heroes', `${slug}.webp`)
    const ogFile = path.join(astroRoot, 'public/og', `${slug}.jpg`)
    if (row.action === 'REGENERATE' && PLACED.has(slug) && fs.existsSync(heroFile)) {
      const heroSrc = `/images/page-heroes/${slug}.webp`
      loaded.pack.hero = heroSrc
      loaded.pack.heroPortrait = heroSrc
      if (fs.existsSync(ogFile)) {
        loaded.pack.ogImage = `/og/${slug}.jpg`
        loaded.pack.ogImageWidth = 1200
        loaded.pack.ogImageHeight = 630
      }
      changed.push(`hero file ${row.url}`)
    }
  }
}

for (const loaded of files.values()) {
  if (!loaded) continue
  fs.writeFileSync(loaded.file, JSON.stringify(loaded.pack, null, 2) + '\n')
}

console.log(`files written: ${[...files.values()].filter(Boolean).length}`)
console.log(`changes: ${changed.length}`)
console.log(`missing json: ${missing.length}`)
if (missing.length) console.log(missing.slice(0, 15).join('\n'))
