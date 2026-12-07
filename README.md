# ITC India website – Astro

The new www.itcindia.org, built with [Astro](https://astro.build) as a static site.
It is a one-to-one conversion of the React version in the parent folder: same URLs, same HTML,
same text, same design, same SEO tags. The React project is kept unchanged as a reference.

## Commands

```
npm install
npm run dev          # http://localhost:4321
npm run build        # prebuild (data scripts) → astro build → postbuild (verify-build)
npm run preview      # dist/ + the vercel.json redirects on http://localhost:4173
npm run seo:check    # every page, redirect, 404, sitemap and PDF against the preview server
npm run check        # TypeScript / Astro type check
```

## How it is built

- **Every URL** comes from `src/data/pages.json` (the SEO sheet). Each URL has a JSON file in
  `src/data/migrated/` with its `seoTitle`, `metaDescription`, `h1`, `canonical`, `robots` and text.
  `src/pages/[...slug].astro` builds one page per entry. The build stops if a page has no JSON,
  is missing an SEO field, or its canonical is not the page itself (`src/lib/pages.ts`).
- **Templates**: five URLs have their own design (`/`, `/about-us/`, `/vibration-testing/`,
  `/salt-spray-testing/`, `/jss-55555-testing/`, in `src/components/pages/`). All others use
  `MigratedPage.astro`. Its content rules (sections, images, sidebar, intro line) are in
  `src/lib/migrated.ts`.
- **`<head>`**: `src/lib/head.ts` writes title, meta description, canonical, robots, Open Graph and
  JSON-LD (Organization/LocalBusiness on the home page, WebPage/Article + BreadcrumbList elsewhere)
  from the page JSON. Nothing is built from the URL slug.
- **JavaScript**: the pages are plain HTML. Only these parts load JS: the header menu
  (`islands/Nav.tsx`), the home hero slider, the three forms (React islands), and
  `src/scripts/site.ts` (GSAP page motion, Lenis smooth scroll, back-to-top button).
- **CSS**: `src/styles/site.css` imports every stylesheet in the same order as the React build
  (the cascade depends on it).
- **Links**: internal links go through `SiteLink.astro` / `lib/site.ts`: trailing slash added,
  old URLs pointed straight at their 301 target.
- `/404.html`, `/sitemap.xml`, `/robots.txt` and `/llms.txt` are built too.

## Redirects and status codes (Vercel)

`vercel.json` holds every 301 (one hop, to a URL ending in "/"), the `/tag/*` and `/category/*`
rules, the trailing-slash 301 and the staging `X-Robots-Tag` header. There is no SPA rewrite, so
unknown URLs get `404.html` with status 404. Regenerate it with
`npm run seo:redirects -- --from <handover vercel.json> --xlsx <SEO sheet>`
(extra live-site redirects are in `src/data/redirects-extra.json`).

## Files

- `public/wp-content/uploads/` – the old WordPress uploads at the same paths (NABL PDFs and every
  old image URL keep working). Keep all of it.
- `public/images/` – only the images the pages use (1,131 files). `scripts/copy-used-images.mjs`
  made this list from the build.

## Data scripts (`scripts/`)

| Script | What it does |
|---|---|
| `import-seo-sheet.mjs` | SEO sheet → `pages.json` and the SEO fields in each page JSON |
| `import-itc-content.mjs` | WordPress text → `contentHtml` (Step 2 import, from the SEO pack) |
| `import-wp-meta.mjs` | live dates, post/page type and og:image per page |
| `clean-content.mjs` | removes dead WordPress forms, fixes hyphen links, header-only tables (runs every build) |
| `build-services-page.mjs` | `/services/` A–Z list (runs every build) |
| `write-main-pages.mjs` | contact, products and customer-support text (handover doc) |
| `sync-pages.mjs` | copies H1/noindex from page JSON into `pages.json` (runs every build) |
| `make-vercel-json.mjs` | writes `vercel.json` and `src/data/redirects.json` |
| `fetch-wp-uploads.mjs` | copies old uploads from the live site |
| `verify-build.mjs` | after the build: one H1, title, self canonical, robots, linked files exist |
| `check-seo.mjs` / `serve-dist.mjs` | full SEO check against a local or staging URL |

## Deploying on Vercel

- Root Directory: `itc-astro` · Framework preset: Astro (the build command and output folder are in `vercel.json`).
- Staging stays noindex (robots meta, `Disallow: /`, `X-Robots-Tag`).
- Launch day: set `SITE_ENV=production` and redeploy (pages get `index, follow, max-image-preview:large…`
  and the launch robots.txt), delete the `X-Robots-Tag` block from `vercel.json`, then run
  `node scripts/check-seo.mjs https://www.itcindia.org` and submit `/sitemap.xml` in Search Console.
