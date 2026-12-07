/**
 * Sync /blog/ and all WordPress posts into the Astro site:
 * - import any missing posts as migrated packs
 * - add them to pages.json
 * - rebuild blog.json as a full index with internal Read More links only
 * - rewrite absolute itcindia.org hrefs to site-relative paths in post/blog packs
 */
import fs from "fs";
import path from "path";
import * as cheerio from "cheerio";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "src/data/migrated");
const PAGES = path.join(ROOT, "src/data/pages.json");
const SITE = "https://www.itcindia.org";

function withSlash(u) {
  if (!u) return u;
  const [p, h = ""] = u.split("#");
  const [pathOnly, qs = ""] = p.split("?");
  if (/\.[a-z0-9]{2,5}$/i.test(pathOnly) || pathOnly.endsWith("/")) return u;
  return pathOnly + "/" + (qs ? "?" + qs : "") + (h ? "#" + h : "");
}

function packSlug(p) {
  return (p.replace(/^\/+|\/+$/g, "") || "home")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(0, 120);
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) =>
      String.fromCharCode(parseInt(n, 16)),
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function fixHref(href) {
  if (!href) return { href };
  let h = href.trim();
  const m = h.match(/^https?:\/\/(www\.)?itcindia\.org(\/.*)?$/i);
  if (m) h = m[2] || "/";
  if (h.startsWith("/") && !h.startsWith("//")) {
    h = h.replace(/\/{2,}/g, "/");
    if (/^\/(tag|category)\//.test(h)) return { unwrap: true };
    h = withSlash(h);
  }
  return { href: h };
}

function cleanWordPressHtml(html) {
  const $ = cheerio.load(`<div id="__root">${html || ""}</div>`, {
    decodeEntities: false,
  });
  const root = $("#__root");
  root
    .find(
      'script,style,noscript,iframe[src*="facebook"],.sharedaddy,.jp-relatedposts,[class*="itc-su-posts"]',
    )
    .remove();
  root.find("h1").each((_, el) => {
    el.tagName = "h2";
    el.name = "h2";
  });
  root.find("[style]").removeAttr("style");
  root.find("a[href]").each((_, el) => {
    const r = fixHref($(el).attr("href"));
    if (r.unwrap) $(el).replaceWith($(el).html() || "");
    else $(el).attr("href", r.href);
  });
  root.find("img").each((_, el) => {
    const fix = (v) =>
      v && v.replace(/https?:\/\/(www\.)?itcindia\.org/gi, "");
    if ($(el).attr("src")) $(el).attr("src", fix($(el).attr("src")));
    if ($(el).attr("srcset")) $(el).attr("srcset", fix($(el).attr("srcset")));
    if (!$(el).attr("alt")) $(el).attr("alt", "");
  });
  root.find("p,div,span").each((_, el) => {
    if (
      /thank you for reading this post,?\s*don.?t forget to subscribe!?/i.test(
        $(el).text(),
      ) &&
      $(el).text().trim().length < 90
    )
      $(el).remove();
  });
  return root
    .html()
    .replace(
      /thank you for reading this post,?\s*don.?t forget to subscribe!?/gi,
      "",
    )
    .replace(/<p>\s*(&nbsp;)?\s*<\/p>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function rewriteAbsoluteLinks(html) {
  if (!html) return html;
  return html.replace(
    /href=(["'])https?:\/\/(?:www\.)?itcindia\.org(\/[^"']*)?\1/gi,
    (_, q, p) => `href=${q}${withSlash(p || "/")}${q}`,
  );
}

function rewritePackLinks(pack) {
  if (pack.contentHtml)
    pack.contentHtml = rewriteAbsoluteLinks(pack.contentHtml);
  const walk = (v) => {
    if (typeof v === "string") return rewriteAbsoluteLinks(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      for (const k of Object.keys(v)) {
        if (k === "href" && typeof v[k] === "string") {
          const r = fixHref(v[k]);
          v[k] = r.href || v[k];
        } else v[k] = walk(v[k]);
      }
    }
    return v;
  };
  walk(pack);
  return pack;
}

async function fetchAllPosts() {
  const url = `${SITE}/wp-json/wp/v2/posts?per_page=100&page=1&_embed=1`;
  const r = await fetch(url, {
    headers: { "User-Agent": "ITC-astro-blog-migrate/1.0" },
  });
  if (!r.ok) throw new Error(`WP posts ${r.status}`);
  return r.json();
}

function seoBits(title, excerpt) {
  const cleanTitle = stripTags(title).replace(/\s+-\s+Electrical Safety Testing Laboratory$/i, "").trim();
  const seoTitle =
    cleanTitle.length > 55
      ? `${cleanTitle.slice(0, 52).trim()}… | ITC India`
      : `${cleanTitle} | ITC India`;
  let meta = stripTags(excerpt).slice(0, 155).trim();
  if (meta.length > 150) meta = meta.slice(0, 147).trim() + "…";
  if (!meta)
    meta = `${cleanTitle} — testing and certification insights from ITC India’s NABL laboratory.`;
  return { cleanTitle, seoTitle, meta };
}

function buildPackFromWp(post) {
  const slug = post.slug;
  const pagePath = withSlash(`/${slug}/`);
  const { cleanTitle, seoTitle, meta } = seoBits(
    post.title?.rendered,
    post.excerpt?.rendered,
  );
  const contentHtml = cleanWordPressHtml(post.content?.rendered || "");
  return {
    hero: "/images/hero-lab.webp",
    heroPortrait: "/images/hero-cinematic-portrait.webp",
    category: "electrical",
    action: "ADD",
    note: "Imported from live WordPress for Astro /blog/",
    slug,
    path: pagePath,
    source: `${SITE}${pagePath}`,
    ok: true,
    title: stripTags(post.title?.rendered) || cleanTitle,
    h1: cleanTitle,
    description: meta,
    sections: [],
    images: [],
    scrapedImages: [],
    relatedLinks: [],
    seoTitle,
    metaDescription: meta,
    canonical: `${SITE}${pagePath}`,
    robots: "index, follow",
    sheetAction: "ADD",
    contentTask: "IMPORT FROM WORDPRESS – blog sync",
    contentHtml,
    contentSource: post.link || `${SITE}${pagePath}`,
    contentImportedAt: new Date().toISOString(),
    wpType: "post",
    datePublished: post.date || null,
    dateModified: post.modified || post.date || null,
    heroAlt: `${cleanTitle} – ITC India Blog`,
  };
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function buildBlogIndexHtml(posts) {
  const parts = [];
  for (const post of posts) {
    const title = stripTags(post.title?.rendered || post.slug);
    const excerpt = stripTags(post.excerpt?.rendered || "")
      .replace(/Read More\+?/gi, "")
      .trim();
    const href = withSlash(`/${post.slug}/`);
    const dateIso = (post.date || "").slice(0, 10);
    const dateLabel = formatDate(post.date);
    parts.push(
      `<article class="blog-card">\n` +
        `<h2><a href="${href}">${title}</a></h2>\n` +
        (dateIso
          ? `<p class="blog-card__date"><time datetime="${dateIso}">${dateLabel}</time></p>\n`
          : "") +
        (excerpt ? `<p>${excerpt}</p>\n` : "") +
        `<p class="blog-card__more"><a href="${href}">Read More</a></p>\n` +
        `</article>`,
    );
  }
  return parts.join("\n");
}

function buildBlogSections(posts) {
  return posts.map((post) => {
    const title = stripTags(post.title?.rendered || post.slug);
    const excerpt = stripTags(post.excerpt?.rendered || "")
      .replace(/Read More\+?/gi, "")
      .trim();
    const href = withSlash(`/${post.slug}/`);
    return {
      heading: title,
      paragraphs: [excerpt, `Read More`].filter(Boolean),
      bullets: [],
      tables: [],
      images: [],
      links: [{ href, label: "Read More" }],
    };
  });
}

fs.mkdirSync(path.join(ROOT, "scripts/_emphasis"), { recursive: true });

const posts = await fetchAllPosts();
console.log("fetched", posts.length, "posts");

const pages = JSON.parse(fs.readFileSync(PAGES, "utf8"));
const pagePaths = new Set(pages.map((p) => withSlash(p.path)));
let created = 0;
let updated = 0;
let pagesAdded = 0;

for (const post of posts) {
  const slug = post.slug;
  const pagePath = withSlash(`/${slug}/`);
  const file = path.join(DATA, `${packSlug(pagePath)}.json`);
  let pack;
  if (fs.existsSync(file)) {
    pack = JSON.parse(fs.readFileSync(file, "utf8"));
    // Ensure post metadata and rewrite outbound host links
    pack.wpType = pack.wpType || "post";
    pack.path = pack.path || pagePath;
    pack.slug = pack.slug || slug;
    if (!pack.datePublished && post.date) pack.datePublished = post.date;
    if (!pack.dateModified && (post.modified || post.date))
      pack.dateModified = post.modified || post.date;
    // Fix HTML entities left in titles from the first import pass
    if (
      /&#\d+;|&quot;|&amp;/.test(
        `${pack.h1 || ""}${pack.seoTitle || ""}${pack.title || ""}`,
      )
    ) {
      const bits = seoBits(post.title?.rendered, post.excerpt?.rendered);
      pack.h1 = bits.cleanTitle;
      pack.title = stripTags(post.title?.rendered) || bits.cleanTitle;
      pack.seoTitle = bits.seoTitle;
      pack.metaDescription = bits.meta;
      pack.description = bits.meta;
      pack.heroAlt = `${bits.cleanTitle} – ITC India Blog`;
    }
    if (!pack.contentHtml || !String(pack.contentHtml).trim()) {
      pack.contentHtml = cleanWordPressHtml(post.content?.rendered || "");
      pack.contentSource = post.link || `${SITE}${pagePath}`;
      pack.contentImportedAt = new Date().toISOString();
    } else {
      pack.contentHtml = rewriteAbsoluteLinks(pack.contentHtml);
    }
    rewritePackLinks(pack);
    fs.writeFileSync(file, JSON.stringify(pack, null, 2) + "\n");
    updated++;
  } else {
    pack = buildPackFromWp(post);
    fs.writeFileSync(file, JSON.stringify(pack, null, 2) + "\n");
    created++;
    console.log("created", pagePath);
  }

  if (!pagePaths.has(pagePath)) {
    pages.push({
      path: pagePath,
      h1: pack.h1 || stripTags(post.title?.rendered),
      kind: "article",
    });
    pagePaths.add(pagePath);
    pagesAdded++;
  }
}

if (pagesAdded) {
  fs.writeFileSync(PAGES, JSON.stringify(pages, null, 2) + "\n");
  console.log("pages.json +", pagesAdded);
}

// Rebuild blog index
const blogPath = path.join(DATA, "blog.json");
const blog = JSON.parse(fs.readFileSync(blogPath, "utf8"));
blog.h1 = "Blog";
blog.title = "Blog - Electrical Safety Testing Laboratory";
blog.seoTitle = blog.seoTitle || "Testing & Certification Blog | ITC India";
blog.metaDescription =
  blog.metaDescription ||
  "Guides on IEC, IS and EN standards, IP ratings, EMC, battery, medical device and calibration testing from the engineers at ITC India's NABL lab.";
blog.canonical = `${SITE}/blog/`;
blog.path = "/blog/";
blog.slug = "blog";
blog.wpType = "page";
blog.contentHtml = buildBlogIndexHtml(posts);
blog.sections = buildBlogSections(posts);
blog.contentSource = `${SITE}/blog/`;
blog.contentImportedAt = new Date().toISOString();
blog.contentTask = "REBUILT – full WordPress blog index, internal links only";
blog.relatedLinks = posts.slice(0, 20).map((p) => ({
  href: withSlash(`/${p.slug}/`),
  label: stripTags(p.title?.rendered || p.slug),
}));
rewritePackLinks(blog);
fs.writeFileSync(blogPath, JSON.stringify(blog, null, 2) + "\n");

console.log(
  JSON.stringify(
    { fetched: posts.length, created, updated, pagesAdded, blogCards: posts.length },
    null,
    2,
  ),
);
