/**
 * Vercel Routing Middleware (runs only for the paths in config.matcher).
 * 410 Gone for spam posts that were injected into the old WordPress site (GO-LIVE check #8, 3 Dec 2026),
 * so Google drops them faster than with a 404. Every other URL never reaches this file.
 * scripts/serve-dist.mjs applies the same rule locally.
 *
 * matcher must be a static string array — Vercel cannot parse CallExpressions like flatMap().
 */
export const config = {
  matcher: [
    '/slot-big-bass-bonanza-megaways',
    '/slot-big-bass-bonanza-megaways/',
    '/founding-of-youtube-a-short-history',
    '/founding-of-youtube-a-short-history/',
    '/digital-marketing-trends-that-still-matter-in-2026',
    '/digital-marketing-trends-that-still-matter-in-2026/',
  ],
}

export default function middleware() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>410 Gone | ITC India</title></head><body><h1>This page has been removed</h1><p><a href="/">ITC India home</a></p></body></html>',
    { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } },
  )
}
