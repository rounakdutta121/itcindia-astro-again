/**
 * Minimal, dependency-free .xlsx reader: returns { [sheetName]: string[][] }.
 * Handles shared strings, inline strings and numbers. Enough for the SEO sheets.
 */
import fs from 'node:fs'
import zlib from 'node:zlib'

function unzip(buf) {
  // Find End Of Central Directory record
  let eocd = buf.length - 22
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--
  if (eocd < 0) throw new Error('Not a zip file')
  const count = buf.readUInt16LE(eocd + 10)
  let ptr = buf.readUInt32LE(eocd + 16)
  const files = {}
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(ptr + 10)
    const compSize = buf.readUInt32LE(ptr + 20)
    const nameLen = buf.readUInt16LE(ptr + 28)
    const extraLen = buf.readUInt16LE(ptr + 30)
    const commentLen = buf.readUInt16LE(ptr + 32)
    const localOff = buf.readUInt32LE(ptr + 42)
    const name = buf.toString('utf8', ptr + 46, ptr + 46 + nameLen)
    const lNameLen = buf.readUInt16LE(localOff + 26)
    const lExtraLen = buf.readUInt16LE(localOff + 28)
    const start = localOff + 30 + lNameLen + lExtraLen
    const data = buf.subarray(start, start + compSize)
    files[name] = method === 8 ? zlib.inflateRawSync(data) : data
    ptr += 46 + nameLen + extraLen + commentLen
  }
  return files
}

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')

const textOf = (xml) =>
  decode([...xml.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join(''))

const colIndex = (ref) => {
  let n = 0
  for (const c of ref.replace(/\d/g, '')) n = n * 26 + c.charCodeAt(0) - 64
  return n - 1
}

export function readXlsx(file) {
  const z = unzip(fs.readFileSync(file))
  const str = (name) => (z[name] ? z[name].toString('utf8') : '')
  const shared = (str('xl/sharedStrings.xml').match(/<si>[\s\S]*?<\/si>/g) || []).map(textOf)
  const rels = str('xl/_rels/workbook.xml.rels')
  const out = {}
  for (const m of str('xl/workbook.xml').matchAll(/<sheet [^>]*?name="([^"]+)"[^>]*?r:id="([^"]+)"/g)) {
    const rel = rels.match(new RegExp(`<Relationship [^>]*Id="${m[2]}"[^>]*>`))[0]
    const target = rel.match(/Target="([^"]+)"/)[1].replace(/^\/?xl\//, '')
    const xml = str(`xl/${target}`)
    const rows = []
    for (const r of xml.match(/<row[ >][\s\S]*?<\/row>/g) || []) {
      const row = []
      for (const c of r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const ref = c.match(/ r="([A-Z]+\d+)"/)[1]
        const type = (c.match(/ t="([^"]+)"/) || [])[1]
        let v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1]
        if (type === 's') v = shared[+v]
        else if (type === 'inlineStr') v = textOf(c)
        else if (v != null) v = decode(v)
        row[colIndex(ref)] = v ?? ''
      }
      rows.push(Array.from(row, (v) => (v ?? '').toString()))
    }
    out[decode(m[1])] = rows
  }
  return out
}
