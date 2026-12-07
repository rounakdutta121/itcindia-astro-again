/**
 * Small list of every indexable page (H1 + URL) for the header search
 * (UI/UX big works #33, Dec 2026). Fetched only when a visitor opens the search.
 */
import type { APIRoute } from 'astro'
import { builtPages } from '../lib/pages'

const LABELS: Record<string, string> = {
  electrical: 'Electrical',
  electronic: 'Electrical',
  emc: 'EMC / EMI',
  ip: 'IP / Ingress',
  photometry: 'Photometry',
  medical: 'Medical',
  calibration: 'Calibration',
  mechanical: 'Mechanical',
  chemical: 'Chemical',
  battery: 'Battery',
}

const SKIP = new Set(['/thank-you/', '/payment/', '/confirm-subscription/'])

export const GET: APIRoute = () => {
  const items = builtPages
    .filter(({ entry }) => !entry.noindex && !SKIP.has(entry.path))
    .map(({ entry, page }) => ({
      t: (page.h1 || '').replace(/\s+/g, ' ').trim(),
      u: entry.path,
      c: LABELS[page.category || ''] || '',
      // blog posts are listed after the service pages
      a: page.wpType === 'post' ? 1 : 0,
    }))
    .filter((i) => i.t)
  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
