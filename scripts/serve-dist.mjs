#!/usr/bin/env node
/**
 * Local stand-in for Vercel: serves dist/ and applies vercel.json the same way.
 *   - "redirects" in order, first match wins (path-to-regexp style sources used in this repo)
 *   - "/path/" → dist/path/index.html, files served as-is
 *   - middleware.js matcher paths → its Response (410 for the spam posts)
 *   - anything else → dist/404.html with HTTP 404
 * Usage: node scripts/serve-dist.mjs [port]   (default 4173)
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const DIST = path.resolve('dist')
const PORT = Number(process.argv[2] || 4173)
const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))

/** Converts the source patterns used in vercel.json to a RegExp. */
function toRegExp(source) {
  let re = ''
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (ch === '(') {
      // raw regex group: copy up to the matching ")"
      let depth = 0
      let j = i
      for (; j < source.length; j++) {
        if (source[j] === '\\') { j++; continue }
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

const rules = vercel.redirects.map((r) => ({ ...r, re: toRegExp(r.source) }))

// middleware.js (Vercel Routing Middleware) runs after the redirects, only for its matcher paths
const mw = fs.existsSync('middleware.js') ? await import(new URL('../middleware.js', import.meta.url)) : null
const mwPaths = new Set(mw?.config?.matcher || [])

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.mp4': 'video/mp4',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}

function send(res, status, file, extra = {}) {
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...extra })
  fs.createReadStream(file).pipe(res)
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const pathname = url.pathname

    // Local stand-in for Vercel /api/*.js
    if (pathname === '/api/contact' && req.method === 'POST') {
      const { default: handler } = await import(new URL('../api/contact.js', import.meta.url))
      return handler(req, res)
    }
    if (pathname === '/api/lead-event' && (req.method === 'POST' || req.method === 'OPTIONS')) {
      const { default: handler } = await import(new URL('../api/lead-event.js', import.meta.url))
      return handler(req, res)
    }

    for (const r of rules) {
      const m = pathname.match(r.re)
      if (!m) continue
      let dest = r.destination
        .replace(/\$(\d)/g, (_, n) => m[n] ?? '')
        .replace(/:(\w+)\*?/g, (_, k) => m.groups?.[k] ?? '')
      dest += url.search
      res.writeHead(r.statusCode || 308, { Location: dest })
      return res.end()
    }
    if (mw && mwPaths.has(pathname)) {
      const r = mw.default(req)
      res.writeHead(r.status, Object.fromEntries(r.headers))
      return r.text().then((t) => res.end(t))
    }
    let rel
    try {
      rel = decodeURIComponent(pathname)
    } catch {
      rel = pathname
    }
    const file = path.join(DIST, rel.endsWith('/') ? path.join(rel, 'index.html') : rel)
    if (file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()) return send(res, 200, file)
    return send(res, 404, path.join(DIST, '404.html'))
  })
  .listen(PORT, () => console.log(`dist/ served with vercel.json rules on http://localhost:${PORT}`))
