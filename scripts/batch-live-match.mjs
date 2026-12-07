#!/usr/bin/env node
/**
 * Batch live-match all non-handcrafted migrated pages to itcindia.org.
 *
 * Usage:
 *   node scripts/batch-live-match.mjs
 *   node scripts/batch-live-match.mjs --resume
 *   node scripts/batch-live-match.mjs --limit 10
 *   node scripts/batch-live-match.mjs --only /ip-66-ingress-protection-testing/
 */
import * as cheerio from "cheerio";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "src/data/migrated");
const PAGES = path.join(ROOT, "src/data/pages.json");
const PLACE = path.join(ROOT, "src/data/image-placement.json");
const LOG_DIR = path.join(ROOT, "scripts/_emphasis");
const LOG_PATH = path.join(LOG_DIR, "batch-live-match-log.json");
const SITE = "https://itcindia.org";
const UA = "Mozilla/5.0 (compatible; ITC-migrate/1.0)";

const HANDCRAFTED = new Set([
  "/",
  "/about-us/",
  "/vibration-testing/",
  "/salt-spray-testing/",
  "/jss-55555-testing/",
  "/atex-testing-certification/",
]);

const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, v, i, arr) => {
    if (v.startsWith("--")) {
      a.push([
        v.slice(2),
        arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : true,
      ]);
    }
    return a;
  }, []),
);

const RESUME = !!args.resume;
const LIMIT = args.limit ? Number(args.limit) : 0;
const ONLY = typeof args.only === "string" ? args.only : "";
const CONCURRENCY = Number(args.concurrency || 4);

function packSlug(p) {
  const slug = p.replace(/^\/+|\/+$/g, "") || "home";
  return slug.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 120);
}

function absUrl(src) {
  if (!src) return "";
  if (src.startsWith("data:")) return "";
  if (src.startsWith("//")) return "https:" + src;
  if (src.startsWith("/")) return "https://www.itcindia.org" + src;
  return src;
}

function preferFull(src) {
  return src
    .replace(/-\d+x\d+(\.(?:jpg|jpeg|png|webp))/i, "$1")
    .replace(/\.jpg\.webp$/i, ".jpg")
    .replace(/\.jpeg\.webp$/i, ".jpeg")
    .replace(/\.png\.webp$/i, ".png");
}

function cleanText(s) {
  return (s || "").replace(/\s+/g, " ").trim();
}

function tidyInline(htmlStr) {
  return (htmlStr || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#038;/g, "&amp;")
    .replace(/[ \t]+/g, " ")
    .trim();
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * (i + 1));
        lastErr = new Error(`HTTP ${res.status}`);
        continue;
      }
      const text = await res.text();
      return { status: res.status, text };
    } catch (e) {
      lastErr = e;
      await sleep(600 * (i + 1));
    }
  }
  throw lastErr || new Error("fetch failed");
}

async function downloadBuf(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`download ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

function isImageBlock(el, $) {
  const tag = el.tagName.toLowerCase();
  if (tag === "figure") return true;
  if (tag === "p" && $(el).find("img").length) return true;
  if (tag === "div" && /wp-block-image/.test($(el).attr("class") || ""))
    return true;
  return false;
}

function emitBrParagraph(rawHtml, parts) {
  const htmlStr = tidyInline(rawHtml)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\n{2,}/g, "\n\n");

  const chunks = htmlStr
    .split(/\n\n+/)
    .map((c) => c.trim())
    .filter(Boolean);

  let pendingLis = [];
  const flushLis = () => {
    if (!pendingLis.length) return;
    parts.push(
      `<ul>${pendingLis
        .map((t) => {
          const plain = t.replace(/<[^>]+>/g, "").trim();
          if (/<strong|<b/i.test(t)) return `<li>${t}</li>`;
          return `<li><strong>${plain}</strong></li>`;
        })
        .join("")}</ul>`,
    );
    pendingLis = [];
  };

  for (const chunk of chunks) {
    const lines = chunk
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const isDashLine = (l) =>
      /^[-–—]\s*\S/.test(l.replace(/<[^>]+>/g, "").trim()) ||
      /^[-–—]/.test(l.replace(/<[^>]+>/g, "").trim());

    if (lines.length && lines.every(isDashLine)) {
      for (const line of lines) {
        pendingLis.push(
          line
            .replace(/^[-–—]\s*/, "")
            .replace(/^[-–—]/, "")
            .replace(/<[^>]+>/g, "")
            .trim(),
        );
      }
      flushLis();
      continue;
    }

    if (lines.some(isDashLine)) {
      for (const line of lines) {
        const plainLine = line.replace(/<[^>]+>/g, "").trim();
        if (/^[-–—]/.test(plainLine)) {
          pendingLis.push(plainLine.replace(/^[-–—]\s*/, ""));
        } else {
          flushLis();
          const lineHtml = tidyInline(line);
          if (
            /^Pros:$/i.test(plainLine) ||
            /^<strong>\s*Pros:\s*<\/strong>$/i.test(
              lineHtml.replace(/\s+/g, " ").trim(),
            )
          ) {
            parts.push("<p><strong>Pros:</strong></p>");
          } else if (
            /^Cons:$/i.test(plainLine) ||
            /^<strong>\s*Cons:\s*<\/strong>$/i.test(
              lineHtml.replace(/\s+/g, " ").trim(),
            )
          ) {
            parts.push("<p><strong>Cons:</strong></p>");
          } else {
            parts.push(`<p>${lineHtml}</p>`);
          }
        }
      }
      flushLis();
      continue;
    }

    flushLis();
    // Bullet lines with • in one paragraph
    const plain = chunk.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (plain.includes("•")) {
      const bits = plain
        .split(/•/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (bits.length >= 2) {
        const first = bits[0];
        if (/:$/.test(first) || /includes|with|support/i.test(first)) {
          parts.push(`<p>${first.replace(/:$/, "")}:</p>`);
          parts.push(
            `<ul>${bits
              .slice(1)
              .map((c) => `<li><strong>${c}</strong></li>`)
              .join("")}</ul>`,
          );
          continue;
        }
      }
    }
    parts.push(`<p>${tidyInline(chunk.replace(/\n/g, " "))}</p>`);
  }
  flushLis();
}

function serializeList(el, $) {
  const tag = el.tagName.toLowerCase();
  const items = [];
  $(el)
    .find("> li")
    .each((_, li) => {
      let inner = tidyInline($(li).html());
      const text = cleanText($(li).text());
      if (!/<strong|<b/i.test(inner)) {
        const dash = text.match(/^(.+?)(\s+[–—-]\s+|:\s+)(.+)$/);
        if (dash && dash[1].length <= 90) {
          inner = dash[2].includes(":")
            ? `<strong>${dash[1]}:</strong> ${dash[3]}`
            : `<strong>${dash[1]}</strong>${dash[2]}${dash[3]}`;
        } else if (text.length <= 140) {
          inner = `<strong>${text}</strong>`;
        }
      }
      items.push(`<li>${inner}</li>`);
    });
  return `<${tag}>${items.join("")}</${tag}>`;
}

function serializeTable(el, $) {
  const $orig = $(el).clone();
  $orig.find("*").removeAttr("style").removeAttr("width").removeAttr("height");
  $orig.removeAttr("style").removeAttr("class").removeAttr("width");
  $orig.find("td,th").removeAttr("class").removeAttr("width");
  return `<div class="table-wrap">${$.html($orig)}</div>`;
}

function figureHtml(local) {
  return `<figure class="wp-block-image aligncenter"><img src="${local.src}" alt="${local.alt.replace(/"/g, "&quot;")}" /><figcaption>${local.caption}</figcaption></figure>`;
}

async function saveImage(el, $, slug, imgDir) {
  const img = $(el).find("img").first().length
    ? $(el).find("img").first()
    : $(el);
  const srcRaw = absUrl(img.attr("data-src") || img.attr("src") || "");
  if (!srcRaw) return null;
  const alt = (img.attr("alt") || "").trim();
  const caption =
    $(el).find("figcaption").text().replace(/\s+/g, " ").trim() || alt;
  const candidates = [
    preferFull(srcRaw),
    srcRaw.replace(/\.webp$/i, ""),
    srcRaw,
  ];
  let buf = null;
  let used = "";
  for (const u of [...new Set(candidates.filter(Boolean))]) {
    try {
      buf = await downloadBuf(u);
      used = u;
      break;
    } catch {
      /* try next */
    }
  }
  if (!buf) return null;

  fs.mkdirSync(imgDir, { recursive: true });
  const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 12);
  let outName = `${hash}.jpg`;
  let outPath = path.join(imgDir, outName);
  try {
    const sharp = (await import("sharp")).default;
    await sharp(buf).jpeg({ quality: 88 }).toFile(outPath);
  } catch {
    const ext = path.extname(new URL(used).pathname) || ".jpg";
    outName = `${hash}${ext.replace(/\.webp$/i, ".jpg")}`;
    outPath = path.join(imgDir, outName);
    fs.writeFileSync(outPath, buf);
  }
  return {
    src: `/images/migrated/${slug}/${outName}`,
    alt: alt || caption || slug,
    caption: caption || alt || slug,
  };
}

function collectBlocks($, content) {
  const skipTags = new Set([
    "header",
    "footer",
    "nav",
    "aside",
    "script",
    "style",
    "hr",
  ]);
  const blocks = [];
  content.children().each((_, el) => {
    const tag = (el.tagName || "").toLowerCase();
    if (!tag || skipTags.has(tag) || tag === "h1") return;
    const cls = ($(el).attr("class") || "").toLowerCase();
    if (
      /entry-meta|post-meta|sharedaddy|jp-|nav-|sidebar|related|comment|social/.test(
        cls,
      )
    )
      return;
    blocks.push(el);
  });
  return blocks;
}

function rebuildSections(contentHtml) {
  const $c = cheerio.load(`<div id="root">${contentHtml}</div>`);
  const sections = [];
  let cur = {
    heading: "",
    paragraphs: [],
    bullets: [],
    tables: [],
    images: [],
  };
  const pushCur = () => {
    if (
      cur.heading ||
      cur.paragraphs.length ||
      cur.images.length ||
      cur.bullets.length ||
      cur.tables.length
    ) {
      sections.push({ ...cur });
    }
  };
  $c("#root")
    .children()
    .each((_, el) => {
      const tag = el.tagName?.toLowerCase();
      if (tag === "h2" || tag === "h3" || tag === "h4") {
        pushCur();
        cur = {
          heading: $c(el).text().trim(),
          paragraphs: [],
          bullets: [],
          tables: [],
          images: [],
          ...(tag === "h3"
            ? { level: 3 }
            : tag === "h4"
              ? { level: 4 }
              : {}),
        };
      } else if (tag === "p") {
        const t = $c(el).text().replace(/\s+/g, " ").trim();
        if (t) cur.paragraphs.push(t);
      } else if (tag === "ol" || tag === "ul") {
        $c(el)
          .find("> li")
          .each((__, li) => {
            cur.bullets.push($c(li).text().replace(/\s+/g, " ").trim());
          });
      } else if (tag === "figure") {
        const img = $c(el).find("img").first();
        cur.images.push({
          src: img.attr("src"),
          alt: img.attr("alt") || "",
        });
      } else if (tag === "div" && $c(el).find("table").length) {
        const table = $c(el).find("table").first();
        const rows = [];
        table.find("tr").each((__, tr) => {
          const row = [];
          $c(tr)
            .children("th,td")
            .each((___, cell) => {
              row.push($c(cell).text().replace(/\s+/g, " ").trim());
            });
          if (row.length) rows.push(row);
        });
        if (rows.length) {
          cur.tables.push({ headers: rows[0], rows: rows.slice(1) });
        }
      }
    });
  pushCur();
  return sections;
}

function placementsFromSections(sections) {
  const placements = [];
  let hi = -1;
  for (const s of sections) {
    if (s.heading) hi++;
    for (const img of s.images || []) {
      const after = (s.paragraphs[s.paragraphs.length - 1] || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .slice(0, 6)
        .join(" ");
      placements.push({
        src: img.src,
        section: Math.max(hi, 0),
        heading: s.heading || "(top of page)",
        after,
        oldHeading: s.heading || "(top of page)",
      });
    }
  }
  return placements;
}

async function processPage(pagePath, places) {
  const slug = packSlug(pagePath);
  const packPath = path.join(DATA, `${slug}.json`);
  if (!fs.existsSync(packPath)) {
    return { path: pagePath, status: "missing-pack" };
  }

  const liveUrl = SITE + pagePath;
  const { status, text } = await fetchText(liveUrl);
  if (status === 404) return { path: pagePath, status: "404" };
  if (status >= 400) return { path: pagePath, status: `http-${status}` };

  const $ = cheerio.load(text);
  const content = $("article.post, article.hentry, article").first();
  if (!content.length) return { path: pagePath, status: "no-article" };

  const blocks = collectBlocks($, content);
  if (!blocks.length) return { path: pagePath, status: "empty" };

  const imgDir = path.join(ROOT, "public/images/migrated", slug);
  const localImgs = [];
  const bySrc = new Map(); // remote src -> local img
  const parts = [];

  async function emitImage(el) {
    const img = $(el).find("img").first().length
      ? $(el).find("img").first()
      : $(el);
    const srcRaw = absUrl(img.attr("data-src") || img.attr("src") || "");
    if (!srcRaw) return;
    if (bySrc.has(srcRaw)) {
      parts.push(figureHtml(bySrc.get(srcRaw)));
      return;
    }
    const local = await saveImage(el, $, slug, imgDir);
    if (!local) return;
    bySrc.set(srcRaw, local);
    localImgs.push(local);
    parts.push(figureHtml(local));
  }

  async function handleParagraph(el) {
    if ($(el).find("img").length) {
      await emitImage(el);
      return;
    }
    const text = cleanText($(el).text());
    if (!text) return;
    if (/^https?:\/\/(www\.)?iec\.ch\/?$/i.test(text)) return;
    const raw = $(el).html() || "";
    if (/<br\s*\/?>/i.test(raw)) {
      emitBrParagraph(raw, parts);
      return;
    }
    parts.push(`<p>${tidyInline(raw)}</p>`);
  }

  async function flattenDiv(el) {
    const children = $(el).children().toArray();
    for (const child of children) {
      const ct = (child.tagName || "").toLowerCase();
      if (/^h[2-6]$/.test(ct)) {
        parts.push(`<${ct}>${cleanText($(child).text())}</${ct}>`);
      } else if (ct === "p") {
        await handleParagraph(child);
      } else if (ct === "ul" || ct === "ol") {
        parts.push(serializeList(child, $));
      } else if (ct === "table") {
        parts.push(serializeTable(child, $));
      } else if (isImageBlock(child, $)) {
        await emitImage(child);
      } else if (ct === "div") {
        await flattenDiv(child);
      }
    }
  }

  for (const el of blocks) {
    const tag = el.tagName.toLowerCase();
    if (/^h[2-6]$/.test(tag)) {
      parts.push(`<${tag}>${cleanText($(el).text())}</${tag}>`);
      continue;
    }
    if (tag === "p") {
      await handleParagraph(el);
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      parts.push(serializeList(el, $));
      continue;
    }
    if (tag === "table") {
      parts.push(serializeTable(el, $));
      continue;
    }
    if (isImageBlock(el, $)) {
      await emitImage(el);
      continue;
    }
    if (tag === "div") {
      await flattenDiv(el);
    }
  }

  const contentHtml = parts.join("\n").replace(/🌐\s*|📧\s*|📞\s*/g, "");
  const words = contentHtml
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

  if (words < 20 && !/<table|<ul|<ol|<figure/.test(contentHtml)) {
    return { path: pagePath, status: "empty", words };
  }

  const sections = rebuildSections(contentHtml);
  const pack = JSON.parse(fs.readFileSync(packPath, "utf8"));
  pack.sections = sections;
  pack.contentHtml = contentHtml;
  pack.images = localImgs.map(({ src, alt }) => ({ src, alt }));
  pack.scrapedImages = localImgs.map(({ src, alt }) => ({ src, alt }));
  pack.note =
    "– | KEEP – headings + image positions matched to live itcindia.org";
  if (pack.action === "EXPAND" || pack.action === "FIX_TITLE") {
    pack.action = "KEEP";
  }
  fs.writeFileSync(packPath, JSON.stringify(pack, null, 2) + "\n");

  places[pagePath] = placementsFromSections(sections);

  return {
    path: pagePath,
    status: "ok",
    words,
    imgs: localImgs.length,
    sections: sections.length,
    strongs: (contentHtml.match(/<strong>/g) || []).length,
  };
}

async function poolMap(items, concurrency, fn) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

fs.mkdirSync(LOG_DIR, { recursive: true });
const pages = JSON.parse(fs.readFileSync(PAGES, "utf8"));
let targets = pages
  .map((p) => p.path)
  .filter((p) => p && !HANDCRAFTED.has(p));

if (ONLY) {
  const onlyPath = ONLY.endsWith("/") ? ONLY : ONLY + "/";
  targets = targets.filter((p) => p === onlyPath || p === ONLY);
}

let log = { startedAt: new Date().toISOString(), results: {} };
if (RESUME && fs.existsSync(LOG_PATH)) {
  try {
    log = JSON.parse(fs.readFileSync(LOG_PATH, "utf8"));
    log.results = log.results || {};
  } catch {
    /* fresh */
  }
}

if (RESUME) {
  targets = targets.filter((p) => log.results[p]?.status !== "ok");
}

if (LIMIT > 0) targets = targets.slice(0, LIMIT);

console.log(
  `batch-live-match: ${targets.length} pages (concurrency ${CONCURRENCY})${RESUME ? " [resume]" : ""}`,
);

const places = JSON.parse(fs.readFileSync(PLACE, "utf8"));
let done = 0;
const t0 = Date.now();

await poolMap(targets, CONCURRENCY, async (pagePath) => {
  try {
    const result = await processPage(pagePath, places);
    log.results[pagePath] = { ...result, at: new Date().toISOString() };
    done++;
    const mark =
      result.status === "ok"
        ? `ok w=${result.words} img=${result.imgs}`
        : result.status;
    console.log(`[${done}/${targets.length}] ${pagePath} → ${mark}`);
  } catch (e) {
    done++;
    log.results[pagePath] = {
      path: pagePath,
      status: "error",
      error: String(e?.message || e),
      at: new Date().toISOString(),
    };
    console.error(`[${done}/${targets.length}] ${pagePath} → error`, e.message);
  }
  // persist log periodically
  if (done % 10 === 0) {
    log.updatedAt = new Date().toISOString();
    fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));
    fs.writeFileSync(PLACE, JSON.stringify(places, null, 2) + "\n");
  }
});

log.finishedAt = new Date().toISOString();
log.elapsedMs = Date.now() - t0;
fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));
fs.writeFileSync(PLACE, JSON.stringify(places, null, 2) + "\n");

const counts = {};
for (const r of Object.values(log.results)) {
  counts[r.status] = (counts[r.status] || 0) + 1;
}
console.log("\nSummary:", counts);
console.log(`Log: ${LOG_PATH}`);
console.log(`Elapsed: ${Math.round(log.elapsedMs / 1000)}s`);
