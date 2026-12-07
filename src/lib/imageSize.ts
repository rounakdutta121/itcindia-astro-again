/**
 * Real pixel size of an image in public/, read from the file header at build time
 * (WebP, PNG, JPEG, GIF). Used to size article figures without cropping or stretching them,
 * and to write correct width/height attributes (no layout shift).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export type ImageSize = { w: number; h: number }
const cache = new Map<string, ImageSize | null>()

function readSize(file: string): ImageSize | null {
  let b: Buffer
  try {
    b = fs.readFileSync(file)
  } catch {
    return null
  }
  // WebP
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const t = b.toString('ascii', 12, 16)
    if (t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }
    if (t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
    if (t === 'VP8L') {
      const n = b.readUInt32LE(21)
      return { w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) }
    }
    return null
  }
  // PNG
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  // GIF
  if (b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) }
  // JPEG: walk the segments to the first SOF marker
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++
        continue
      }
      const marker = b[i + 1]
      const len = b.readUInt16BE(i + 2)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }
      }
      i += 2 + len
    }
  }
  return null
}

export function imageSize(src: string): ImageSize | null {
  if (!src || !src.startsWith('/')) return null
  if (cache.has(src)) return cache.get(src)!
  let rel = src.split(/[?#]/)[0]
  try {
    rel = decodeURIComponent(rel)
  } catch {}
  const size = readSize(path.join(process.cwd(), 'public', rel))
  const ok = size && size.w > 0 && size.h > 0 ? size : null
  cache.set(src, ok)
  return ok
}

const digests = new Map<string, string>()
/** md5 of the file's bytes (to spot the same picture saved under two names). */
export function fileDigest(src: string): string {
  if (!src || !src.startsWith('/')) return ''
  if (digests.has(src)) return digests.get(src)!
  let d = ''
  try {
    let rel = src.split(/[?#]/)[0]
    try {
      rel = decodeURIComponent(rel)
    } catch {}
    d = crypto.createHash('md5').update(fs.readFileSync(path.join(process.cwd(), 'public', rel))).digest('hex')
  } catch {}
  digests.set(src, d)
  return d
}
