/** robots.txt: staging blocks everything; production (SITE_ENV=production) is the launch version. */
import type { APIRoute } from 'astro'
import { IS_PRODUCTION } from '../lib/head'
import { SITE } from '../lib/site'

export const GET: APIRoute = () => {
  const lines = IS_PRODUCTION
    ? ['User-agent: *', 'Allow: /', 'Disallow: /thank-you/', 'Disallow: /payment/', 'Disallow: /confirm-subscription/', '', `Sitemap: ${SITE}/sitemap.xml`]
    : ['# Staging – do not index. The launch version is written when SITE_ENV=production.', 'User-agent: *', 'Disallow: /']
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
