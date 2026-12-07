#!/usr/bin/env node
/**
 * Local preview server for dist/ with the same redirects a real server uses.
 * Reads src/data/redirect-rules.json (from scripts/build-redirects.mjs).
 *   - redirects in order, first match wins
 *   - gone paths → 410 + public/410.html (or dist/410.html)
 *   - "/path/" → dist/path/index.html
 *   - anything else → dist/404.html with HTTP 404
 * Usage: node scripts/serve-dist.mjs [port]   (default 4173)
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const DIST = path.resolve('dist')
const PORT = Number(process.argv[2] || 4173)
const rulesFile = fs.existsSync('src/data/redirect-rules.json')
  ? 'src/data/redirect-rules.json'
  : 'vercel.json'
const data = JSON.parse(fs.readFileSync(rulesFile, 'utf8'))
const redirects = data.redirects || data
const gone = new Set(
  (data.gone || []).flatMap((g) => {
    const base = g.replace(/\/$/, '')
    return [base, `${base}/`]
  }),
)

/** Converts the source patterns used in redirect-rules.json to a RegExp. */
function toRegExp(source) {
  let re = ''
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (ch === '(') {
      let depth = 0
      let j = i
      for (; j < source.length; j++) {
        if (source[j] === '\\') {
          j++
          continue
        }
        if (source[j] === '(') depth++
        if (source[j] === ')' && --depth === 0) break
      }
      re += source.slice(i, j + 1)
      i = j + 1
    } else if (ch === ':') {
      const m = source.slice(i).match(/^:(\w+)([*+?]?)/)
      const name = m[1]
      const mod = m[2]
      if (mod === '*' && re.endsWith('/')) re = `${re.slice(0, -1)}(?:/(?<${name}>.*))?`
      else re += `(?<${name}>[^/]+)${mod === '?' ? '?' : ''}`
      i += m[0].length
    } else {
      re += ch.replace(/[.*+?^${}|[\]\\]/g, '\\$&')
      i++
    }
  }
  return new RegExp(`^${re}$`)
}

const rules = redirects.map((r) => ({ ...r, re: toRegExp(r.source) }))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function send(res, status, file, extra = {}) {
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
    ...extra,
  })
  fs.createReadStream(file).pipe(res)
}

const goneHtml = [
  path.join(DIST, '410.html'),
  path.resolve('public/410.html'),
].find((f) => fs.existsSync(f))

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const pathname = url.pathname

    if (pathname === '/api/contact' && req.method === 'POST') {
      const { default: handler } = await import(new URL('../api/contact.js', import.meta.url))
      return handler(req, res)
    }
    if (pathname === '/api/lead-event' && (req.method === 'POST' || req.method === 'OPTIONS')) {
      const { default: handler } = await import(new URL('../api/lead-event.js', import.meta.url))
      return handler(req, res)
    }

    if (gone.has(pathname)) {
      if (goneHtml) {
        return send(res, 410, goneHtml, { 'X-Robots-Tag': 'noindex' })
      }
      res.writeHead(410, { 'Content-Type': 'text/plain', 'X-Robots-Tag': 'noindex' })
      return res.end('Gone')
    }

    for (const r of rules) {
      const m = pathname.match(r.re)
      if (!m) continue
      let dest = r.destination
        .replace(/\$(\d)/g, (_, n) => m[n] ?? '')
        .replace(/:(\w+)\*?/g, (_, k) => m.groups?.[k] ?? '')
      dest += url.search
      res.writeHead(r.statusCode || 301, { Location: dest })
      return res.end()
    }

    let rel
    try {
      rel = decodeURIComponent(pathname)
    } catch {
      rel = pathname
    }
    const file = path.join(DIST, rel.endsWith('/') ? path.join(rel, 'index.html') : rel)
    if (file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return send(res, 200, file)
    }
    return send(res, 404, path.join(DIST, '404.html'))
  })
  .listen(PORT, () =>
    console.log(`dist/ served with redirect-rules.json on http://localhost:${PORT}`),
  )
