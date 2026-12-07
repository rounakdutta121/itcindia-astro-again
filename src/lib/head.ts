/**
 * One place that decides every SEO tag in <head> (layouts/BaseLayout.astro, at build time).
 * Values come only from the page JSON (seoTitle, metaDescription, canonical, robots).
 * Never from the URL slug.
 */
import { SITE, pageIndex } from './site'
import { company } from '../data/content'

export type PageSeo = {
  path: string
  seoTitle: string
  metaDescription?: string
  h1: string
  canonical: string
  robots: string
  /** From the live WordPress page (scripts/import-wp-meta.mjs) */
  wpType?: 'post' | 'page'
  datePublished?: string
  dateModified?: string
  ogImage?: string
  ogImageWidth?: number
  ogImageHeight?: number
}

/**
 * Staging builds are noindex everywhere. On launch day set SITE_ENV=production in Vercel
 * (VITE_SITE_ENV, the name the React build used, works too) and redeploy.
 */
const SITE_ENV = process.env.SITE_ENV || process.env.VITE_SITE_ENV
export const IS_PRODUCTION = SITE_ENV === 'production'
export const STAGING_ROBOTS = 'noindex, nofollow'
/** Same preview rules the live site sends today (Yoast), added to every indexable page. */
export const PREVIEW_ROBOTS = 'max-image-preview:large, max-snippet:-1, max-video-preview:-1'
export const OG_IMAGE = '/og/itc-india-lab.jpg'

export function robotsFor(robots: string) {
  if (!IS_PRODUCTION) return STAGING_ROBOTS
  return /noindex/i.test(robots) ? robots : `${robots}, ${PREVIEW_ROBOTS}`
}

type Tag =
  | { tag: 'meta'; attrs: Record<string, string> }
  | { tag: 'link'; attrs: Record<string, string> }
  | { tag: 'script'; json: unknown }

export type Head = { title: string; tags: Tag[] }

const ORG_ID = `${SITE}/#org`
const LAB_ID = `${SITE}/#lab`
const PHONE_SCHEMA = '+91-9316473033'

const imageUrl = (page: PageSeo) => SITE + (page.ogImage || OG_IMAGE)

/** WebPage node (or Article for old blog posts), with the live site's dates. */
function pageNode(page: PageSeo) {
  const dates = {
    ...(page.datePublished && { datePublished: page.datePublished }),
    ...(page.dateModified && { dateModified: page.dateModified }),
  }
  const webPage = {
    '@type': 'WebPage',
    '@id': page.canonical,
    url: page.canonical,
    name: page.seoTitle,
    ...(page.metaDescription && { description: page.metaDescription }),
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE}/#website` },
    primaryImageOfPage: { '@type': 'ImageObject', url: imageUrl(page) },
    ...(page.path !== '/' && { breadcrumb: { '@id': `${page.canonical}#breadcrumb` } }),
    ...dates,
  }
  if (page.wpType !== 'post') return [webPage]
  return [
    webPage,
    {
      '@type': 'Article',
      '@id': `${page.canonical}#article`,
      headline: page.h1.slice(0, 110),
      mainEntityOfPage: { '@id': page.canonical },
      image: imageUrl(page),
      inLanguage: 'en-IN',
      author: { '@type': 'Organization', '@id': ORG_ID, name: 'ITC India Pvt Ltd', url: `${SITE}/` },
      publisher: {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: 'ITC India Pvt Ltd',
        logo: { '@type': 'ImageObject', url: `${SITE}/logo.webp` },
      },
      ...dates,
    },
  ]
}

function homeSchema(page: PageSeo) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...pageNode(page),
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: 'ITC India Pvt Ltd',
        alternateName: 'Institute of Testing and Certification India',
        url: `${SITE}/`,
        logo: `${SITE}/logo.webp`,
        email: company.email,
        telephone: PHONE_SCHEMA,
        areaServed: 'IN',
      },
      {
        '@type': ['LocalBusiness', 'ProfessionalService'],
        '@id': LAB_ID,
        name: 'ITC India Pvt Ltd – NABL Accredited Testing Laboratory',
        parentOrganization: { '@id': ORG_ID },
        url: `${SITE}/`,
        image: `${SITE}${OG_IMAGE}`,
        telephone: PHONE_SCHEMA,
        email: company.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Plot No. 146, JLPL Industrial Area, Sector 82',
          addressLocality: 'Mohali',
          addressRegion: 'Punjab',
          postalCode: '160062',
          addressCountry: 'IN',
        },
        areaServed: 'IN',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        name: 'ITC India',
        url: `${SITE}/`,
        publisher: { '@id': ORG_ID },
      },
    ],
  }
}

/** Home › (parent page, for nested URLs that are real pages) › this page. */
function breadcrumbSchema(page: PageSeo) {
  const items = [{ name: 'Home', item: `${SITE}/` }]
  const parts = page.path.split('/').filter(Boolean)
  for (let i = 1; i < parts.length; i++) {
    const parentPath = `/${parts.slice(0, i).join('/')}/`
    const parent = pageIndex.get(parentPath)
    if (parent) items.push({ name: parent.h1, item: SITE + parentPath })
  }
  items.push({ name: page.h1, item: page.canonical })
  return {
    '@type': 'BreadcrumbList',
    '@id': `${page.canonical}#breadcrumb`,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, ...it })),
  }
}

function innerSchema(page: PageSeo) {
  return { '@context': 'https://schema.org', '@graph': [...pageNode(page), breadcrumbSchema(page)] }
}

export function buildHead(page: PageSeo): Head {
  const robots = robotsFor(page.robots)
  const description = page.metaDescription || ''
  const image = imageUrl(page)
  // Own image from the live page: its size if WordPress sent one. Default image: 1200×630.
  const size = page.ogImage
    ? page.ogImageWidth && page.ogImageHeight
      ? [page.ogImageWidth, page.ogImageHeight]
      : null
    : [1200, 630]
  const isPost = page.wpType === 'post'
  const tags: Tag[] = []
  if (description) tags.push({ tag: 'meta', attrs: { name: 'description', content: description } })
  tags.push(
    { tag: 'link', attrs: { rel: 'canonical', href: page.canonical } },
    { tag: 'meta', attrs: { name: 'robots', content: robots } },
    { tag: 'meta', attrs: { property: 'og:type', content: isPost ? 'article' : 'website' } },
    { tag: 'meta', attrs: { property: 'og:site_name', content: 'ITC India' } },
    { tag: 'meta', attrs: { property: 'og:locale', content: 'en_IN' } },
    { tag: 'meta', attrs: { property: 'og:title', content: page.seoTitle } },
  )
  if (description) tags.push({ tag: 'meta', attrs: { property: 'og:description', content: description } })
  tags.push(
    { tag: 'meta', attrs: { property: 'og:url', content: page.canonical } },
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
  )
  if (size) {
    tags.push(
      { tag: 'meta', attrs: { property: 'og:image:width', content: String(size[0]) } },
      { tag: 'meta', attrs: { property: 'og:image:height', content: String(size[1]) } },
    )
  }
  if (isPost && page.datePublished) {
    tags.push({ tag: 'meta', attrs: { property: 'article:published_time', content: page.datePublished } })
  }
  if (isPost && page.dateModified) {
    tags.push({ tag: 'meta', attrs: { property: 'article:modified_time', content: page.dateModified } })
  }
  tags.push({ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } })
  tags.push({ tag: 'script', json: page.path === '/' ? homeSchema(page) : innerSchema(page) })
  return { title: page.seoTitle, tags }
}

export const NOT_FOUND_HEAD: Head = {
  title: 'Page not found | ITC India',
  tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, follow' } }],
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Static HTML for <head> (rendered once per page at build time). */
export function headHtml(head: Head) {
  const lines = [`<title>${esc(head.title)}</title>`]
  for (const t of head.tags) {
    if (t.tag === 'script') {
      const json = JSON.stringify(t.json).replace(/</g, '\\u003c')
      lines.push(`<script type="application/ld+json">${json}</script>`)
    } else {
      const attrs = Object.entries(t.attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')
      lines.push(`<${t.tag} ${attrs} />`)
    }
  }
  return lines.join('\n    ')
}

