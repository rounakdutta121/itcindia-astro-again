#!/usr/bin/env node
/**
 * ITC India – one-run content & SEO import for the new site.
 *
 * Reads itc-import.csv (the "Import" tab of ITC-India-Content-Migration-Import.xlsx saved as CSV)
 * and, for every URL:
 *   - writes seoTitle, metaDescription, h1, canonical, robots into the page's data file
 *     (same file name rule as the site: /data/migrated/<slug>.json)
 *   - for CONTENT TASK = IMPORT… / RE-IMPORT…: downloads the page text from WordPress,
 *     cleans it and stores it as contentHtml
 *   - collects every 301 into vercel-redirects.json and every sitemap URL into sitemap-urls.txt
 *
 * Usage (either the Excel file or its CSV copy):
 *   npm i cheerio xlsx
 *   node import-itc-content.mjs --xlsx ITC-India-Content-Migration-Import.xlsx --data src/data/migrated
 *   node import-itc-content.mjs --csv itc-import.csv --data src/data/migrated [--out import-output] [--dry]
 *
 * Needs Node 18+ (built-in fetch). WordPress (www.itcindia.org) must be online while this runs.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, v, i, arr) => {
    if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
    return a;
  }, [])
);
const CSV = args.csv || 'itc-import.csv';
const DATA = args.data || 'src/data/migrated';
const OUT = args.out || 'import-output';
const DRY = !!args.dry;
const FIXTURES = args.fixtures; // optional: folder with <wpId>.json for offline testing
const SITE = 'https://www.itcindia.org';

// ---------- CSV (RFC 4180) ----------
function parseCSV(text) {
  const rows = []; let row = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { f += '"'; i++; }
      else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  const [head, ...rest] = rows.filter(r => r.length > 1);
  return rest.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

// same rule as the site: r5() in the app bundle
const dataFileFor = (p) =>
  `${(p.replace(/^\/+|\/+$/g, '') || 'home').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)}.json`;

const withSlash = (u) => {
  if (!u) return u;
  const [p, h = ''] = u.split('#');
  const [pathOnly, qs = ''] = p.split('?');
  if (/\.[a-z0-9]{2,5}$/i.test(pathOnly) || pathOnly.endsWith('/')) return u;
  return pathOnly + '/' + (qs ? '?' + qs : '') + (h ? '#' + h : '');
};

// ---------- link fixes ----------
// known broken links (SEO sheet, tab "Broken Links") → correct page
const BROKEN = {
  '/solar-radiation-testing-laboratory-in-india/': '/solar-radiation-testing/',
  '/ip/-testing-laboratory-india/-laboratory-india/': '/ip-testing-laboratory-india/',
  '/electrical-safety-testing/-for-medical-device/': '/electrical-safety-testing-for-medical-device/',
  '/electrical-safety-testing/-of-electromedical-equipment/': '/electro-medical-equipments-testing/',
  '/electrical-safety-testing/-for-lighting-products/': '/electrical-safety-testing-for-lighting-products/',
  '/iec-60529-testing/': '/ip-testing-laboratory-india/',
  '/iec-60601-1-2-testing/': '/iec-60601-1-2-emc-testing/',
  '/laboratory-measuring-instruments-testing/': '/iec-61010-testing-lab/',
  '/testing-of-micro-wave-ovens-as-per-iec-60335-2-25-and-is-302-part-2-sec-25/': '/testing-of-micro-wave-ovens/',
};
const REDIRECT_MAP = {}; // filled from the CSV: old URL → final URL
const UNWRAP = [/^\/tag\//, /^\/category\//, /^\/services\/penetration-testing/]; // links to remove (keep the text)

function fixHref(href) {
  if (!href) return { href };
  let h = href.trim().replace(/[?&]utm_source=chatgpt\.com/g, '').replace(/\?$/, '');
  const m = h.match(/^https?:\/\/(www\.)?itcindia\.org(\/.*)?$/i);
  if (m) h = m[2] || '/';
  if (h.startsWith('/') && !h.startsWith('//')) {
    h = h.replace(/\/{2,}/g, '/');
    if (UNWRAP.some((re) => re.test(h))) return { unwrap: true };
    h = withSlash(h);
    const [pathOnly, rest = ''] = h.split(/(?=[?#])/);
    let target = BROKEN[pathOnly] || pathOnly;
    for (let i = 0; i < 3 && REDIRECT_MAP[target]; i++) target = REDIRECT_MAP[target];
    h = target + rest;
  }
  return { href: h };
}
// fix hrefs inside existing staging text (sections stored as strings with <a href="…">)
function fixLinksInJsonValue(v) {
  if (typeof v === 'string') return v.replace(/href=(["'])(.*?)\1/g, (all, q, h) => {
    const r = fixHref(h); return r.unwrap ? 'href="#"' : `href=${q}${r.href}${q}`;
  });
  if (Array.isArray(v)) return v.map(fixLinksInJsonValue);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'href' && typeof x === 'string' ? (fixHref(x).href || x) : fixLinksInJsonValue(x)]));
  return v;
}

// ---------- WordPress text cleaning ----------
function cleanWordPressHtml(html) {
  const $ = cheerio.load(`<div id="__root">${html}</div>`, { decodeEntities: false });
  const root = $('#__root');

  // appended plugin blocks / junk
  root.find('script,style,noscript,iframe[src*="facebook"],.sharedaddy,.jp-relatedposts').remove();
  root.find('[class*="itc-su-posts"]').remove(); // appended "related posts" widget (removes its children too)

  // page H1 comes from the sheet → any H1 inside the text becomes H2
  root.find('h1').each((_, el) => { el.tagName = 'h2'; el.name = 'h2'; });

  // inline styles and WordPress layout classes are design noise
  root.find('[style]').removeAttr('style');

  // links
  root.find('a[href]').each((_, el) => {
    const r = fixHref($(el).attr('href'));
    if (r.unwrap) $(el).replaceWith($(el).html());
    else $(el).attr('href', r.href);
  });

  // images: keep /wp-content/uploads paths, relative; drop srcset to absolute host
  root.find('img').each((_, el) => {
    const fix = (v) => v && v.replace(/https?:\/\/(www\.)?itcindia\.org/gi, '');
    $(el).attr('src', fix($(el).attr('src')));
    if ($(el).attr('srcset')) $(el).attr('srcset', fix($(el).attr('srcset')));
    if (/^\/mnt\/data\//.test($(el).attr('src') || '')) { $(el).remove(); return; } // broken image pasted from ChatGPT
    if (!$(el).attr('alt')) $(el).attr('alt', ''); // alt must be filled in later (see SEO sheet S5)
  });

  // boilerplate line
  root.find('p,div,span').each((_, el) => {
    if (/thank you for reading this post,?\s*don.?t forget to subscribe!?/i.test($(el).text()) && $(el).text().trim().length < 90) $(el).remove();
  });
  let out = root.html()
    .replace(/thank you for reading this post,?\s*don.?t forget to subscribe!?/gi, '')
    .replace(/<p>\s*(&nbsp;)?\s*<\/p>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return out;
}

async function getWordPress(url) {
  if (FIXTURES) {
    const id = (url.match(/\/(\d+)\?/) || [])[1];
    return JSON.parse(fs.readFileSync(path.join(FIXTURES, `${id}.json`), 'utf8'));
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'ITC-migration-import/1.0' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  }
}

// ---------- main ----------
// Read the Excel sheet directly (--xlsx file.xlsx, tab "Import") or the CSV copy (--csv)
const XLSX_HEADERS = {
  'URL (keep exactly)': 'url', 'Final URL = canonical': 'canonical', 'Action': 'action', 'Status at launch': 'status',
  'Redirect to': 'redirect_to', 'In sitemap': 'in_sitemap', 'Robots meta': 'robots', 'SEO title  → seoTitle': 'seo_title',
  'Meta description → metaDescription': 'meta_description', 'H1 → h1': 'h1', 'CONTENT TASK': 'content_task',
  'WordPress content (JSON) – source for IMPORT': 'wp_json_url', 'Staging data file': 'data_file',
};
async function loadRows() {
  if (args.xlsx) {
    const XLSX = (await import('xlsx')).default;
    const wb = XLSX.readFile(args.xlsx);
    const sheet = wb.Sheets['Import'];
    if (!sheet) throw new Error('Tab "Import" not found in ' + args.xlsx);
    return XLSX.utils.sheet_to_json(sheet, { defval: '' }).map((o) =>
      Object.fromEntries(Object.entries(o).filter(([k]) => XLSX_HEADERS[k]).map(([k, v]) => [XLSX_HEADERS[k], String(v).trim()])));
  }
  return parseCSV(fs.readFileSync(CSV, 'utf8'));
}
const rows = await loadRows();
fs.mkdirSync(OUT, { recursive: true });
if (!DRY) fs.mkdirSync(DATA, { recursive: true });

for (const r of rows) if (r.status === '301' && r.redirect_to) REDIRECT_MAP[withSlash(r.url)] = withSlash(r.redirect_to.replace(SITE, ''));
const report = []; const redirects = []; const sitemap = [];
let imported = 0, seoOnly = 0, failed = 0;

for (const r of rows) {
  const url = r.url;
  const task = r.content_task || '';

  if (r.status === '301' && r.redirect_to) {
    redirects.push({ source: url, destination: withSlash(r.redirect_to.replace(SITE, '')), statusCode: 301 });
    report.push([url, '301', withSlash(r.redirect_to.replace(SITE, '')), 'ok']);
    continue;
  }
  if (r.status === '410') { report.push([url, '410', '', 'do not build this page']); continue; }
  if (r.in_sitemap === 'Yes') sitemap.push(r.canonical || SITE + url);

  const file = path.join(DATA, dataFileFor(url));
  let page = {};
  if (fs.existsSync(file)) { try { page = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { page = {}; } }

  page.path = url;
  page.seoTitle = r.seo_title;
  page.metaDescription = r.meta_description;
  page.h1 = r.h1;
  page.canonical = r.canonical || SITE + url;
  page.robots = r.robots || 'index, follow';
  page.contentTask = task;

  let note = 'seo fields';
  if (/^(IMPORT|RE-IMPORT)/.test(task)) {
    if (!r.wp_json_url) { note = 'ERROR: no WordPress link'; failed++; }
    else {
      try {
        const wp = await getWordPress(r.wp_json_url);
        page.contentHtml = cleanWordPressHtml(wp?.content?.rendered || '');
        page.contentSource = wp?.link || r.wp_json_url;
        page.contentImportedAt = new Date().toISOString();
        const words = cheerio.load(page.contentHtml).text().split(/\s+/).filter(Boolean).length;
        note = `content imported (${words} words)`;
        if (words < 50) note += ' – CHECK: very short';
        imported++;
      } catch (e) { note = 'ERROR: ' + e.message; failed++; }
    }
  } else {
    for (const k of ['sections', 'relatedLinks', 'contentHtml']) if (page[k]) page[k] = fixLinksInJsonValue(page[k]);
    seoOnly++;
  }

  if (!DRY) fs.writeFileSync(file, JSON.stringify(page, null, 2));
  report.push([url, r.status || '200', path.basename(file), note]);
}

fs.writeFileSync(path.join(OUT, 'vercel-redirects.json'), JSON.stringify({ trailingSlash: true, redirects }, null, 2));
fs.writeFileSync(path.join(OUT, 'sitemap-urls.txt'), sitemap.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'import-report.csv'),
  'url,status,file_or_target,result\n' + report.map(x => x.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n') + '\n');

console.log(`Rows: ${rows.length} | content imported: ${imported} | SEO fields only: ${seoOnly} | redirects: ${redirects.length} | errors: ${failed}`);
console.log(`Report: ${path.join(OUT, 'import-report.csv')}`);
if (failed) process.exitCode = 1;
