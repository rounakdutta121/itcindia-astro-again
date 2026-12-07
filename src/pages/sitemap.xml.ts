/**
 * sitemap.xml: built pages only (so no 301/410), without noindex pages, trailing slash.
 * lastmod is the live WordPress dateModified (scripts/import-wp-meta.mjs), else the build date.
 */
import type { APIRoute } from 'astro'
import { builtPages } from '../lib/pages'
import { SITE } from '../lib/site'

export const GET: APIRoute = () => {
  const today = new Date().toISOString().slice(0, 10)
  const urls = builtPages
    .filter(({ entry }) => !entry.noindex)
    .map(({ entry, page }) => {
      const lastmod = (page.dateModified || '').slice(0, 10) || today
      return `  <url><loc>${SITE}${entry.path}</loc><lastmod>${lastmod}</lastmod></url>`
    })
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
