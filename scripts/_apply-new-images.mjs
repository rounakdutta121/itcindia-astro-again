/**
 * Apply developer placement plan images into migrated contentHtml.
 * Skips handcrafted pages: /jss-55555-testing/, /vibration-testing/
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "scripts/_emphasis/new-images");
const DATA = path.join(ROOT, "src/data/migrated");
const PUBLIC = path.join(ROOT, "public/images");

function packSlug(p) {
  return (p.replace(/^\/+|\/+$/g, "") || "home")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(0, 120);
}

/** Steps from placement doc; handcrafted skipped. */
const STEPS = [
  // 1 jss-55555-testing SKIP handcrafted
  {
    n: 2,
    path: "/ip56-protection-rating-testing/",
    heading: "How Is the IPX6 Water Jet Test Performed?",
    file: "ip56-testing.webp",
    w: 1024,
    h: 1536,
    alt: "Portable monitor hit by a powerful water jet during IP56 ingress protection testing",
  },
  {
    n: 3,
    path: "/ip-testing-laboratory-india/",
    heading: "Protection against solid/dust entry:",
    file: "dust-particulate-testing-enclosures.webp",
    w: 1254,
    h: 1254,
    alt: "Enclosure inside a dust test chamber for protection against dust and particulate ingress",
  },
  {
    n: 4,
    path: "/mechanical-testing/",
    heading: null, // top of content, before list
    special: "mechanical-top",
    file: "mechanical-structural-testing-gasket-rod-entry.webp",
    w: 1536,
    h: 1024,
    alt: "Gasket compression set test and rod entry test rigs used for mechanical and structural testing",
  },
  {
    n: 5,
    path: "/ul-50e-testing/",
    heading: "What Does UL 50E Cover?",
    file: "ul-50e-water-ingress-testing.webp",
    w: 1254,
    h: 1254,
    alt: "Electrical enclosure inside a UL 50E water ingress test chamber with spray ring and control panel",
  },
  {
    n: 6,
    path: "/ul-50e-testing/",
    heading: "Major UL 50E Enclosure Tests",
    file: "ul-50e-material-environmental-durability-testing.webp",
    w: 1536,
    h: 1024,
    alt: "UL 50E material tests: salt spray, gasket ageing, oil immersion, icing, corrosion and UV exposure",
  },
  {
    n: 7,
    path: "/ul-50e-testing/",
    heading: "UL 50E Type Ratings and IP Ratings",
    file: "ul-50e-dust-particulate-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Enclosures under controlled and outdoor dust exposure for UL 50E dust testing",
  },
  {
    n: 8,
    path: "/iso-20653-ip-testing/",
    heading: "ISO 20653 IP Ratings",
    file: "iso-20653-ip-testing-services-poster.webp",
    w: 1197,
    h: 1314,
    alt: "Automotive control unit under IP5K, IP6K and IP9K water jet tests as per ISO 20653",
  },
  // 9 vibration-testing SKIP handcrafted
  {
    n: 10,
    path: "/iec-60068-2-6-vibration-testing-2-2/",
    heading: "What Is IEC 60068-2-6 Test Fc?",
    file: "iec-60068-2-6-sine-vibration-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Electronic unit mounted on a shaker table for IEC 60068-2-6 sine vibration testing",
  },
  {
    n: 11,
    path: "/iec-60571-testing-services-india/",
    heading: "Environmental Testing for Railway Electronics",
    file: "iec-60571-environmental-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Cold start, dry heat, salt mist and low-temperature storage chambers for IEC 60571 testing",
  },
  {
    n: 12,
    path: "/iec-61373-vibration-testing/",
    heading: "Functional Random Vibration Testing",
    file: "iec-61373-railway-vibration-shock-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Railway rolling stock equipment on an electrodynamic shaker for IEC 61373 vibration and shock testing",
  },
  {
    n: 13,
    path: "/jss-50101-testing/",
    heading: "JSS 50101 Environmental Tests",
    file: "jss-50101-environmental-testing-poster.webp",
    w: 1024,
    h: 1536,
    alt: "JSS 50101 environmental tests including shock, salt fog, damp heat, altitude, dust and driving rain",
  },
  {
    n: 14,
    path: "/iec-61000-6-1-emc-testing/",
    heading: "What Products May Require IEC 61000-6-1 Testing?",
    file: "iec-61000-6-1-environment-segments-table.webp",
    w: 1247,
    h: 1600,
    alt: "Residential, retail, public entertainment, outdoor and light-industrial locations covered by IEC 61000-6-1",
  },
  {
    n: 15,
    path: "/iec-61010-2-010-testing/",
    heading: "What Equipment Does IEC 61010-2-010 Cover?",
    file: "iec-61010-2-010-lab-heating-equipment-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Laboratory oven, hot plate and water bath set up for IEC 61010-2-010 safety testing",
  },
  {
    n: 16,
    path: "/iec-61010-2-011-testing/",
    heading: "What Does IEC 61010-2-011 Cover?",
    file: "iec-61010-2-011-lab-refrigerating-equipment-testing.webp",
    w: 1150,
    h: 1368,
    alt: "Laboratory freezer, refrigerator and ULT freezer set up for IEC 61010-2-011 safety testing",
  },
  {
    n: 17,
    path: "/iec-61010-2-101-testing-services/",
    heading: "Major IEC 61010-2-101 Safety Evaluations",
    file: "ivd-analyzer-safety-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Engineer measuring leakage current on an in vitro diagnostic analyser during safety testing",
  },
  {
    n: 18,
    path: "/iec-61010-2-101-testing-services/",
    heading: "IEC 61010-2-101 Testing with ITC India",
    file: "iec-61010-2-101-ivd-risk-assessment-workflow.webp",
    w: 1149,
    h: 1369,
    alt: "11-step risk assessment and compliance workflow for IEC 61010-2-101 IVD equipment testing",
  },
  {
    n: 19,
    path: "/iec-61010-2-051-testing/",
    heading: "What Does IEC 61010-2-051 Cover?",
    file: "iec-61010-2-051-lab-mixing-stirring-equipment-testing.webp",
    w: 1254,
    h: 1254,
    alt: "Magnetic stirrers and overhead mixer set up for IEC 61010-2-051 safety testing",
  },
  {
    n: 20,
    path: "/iec-61010-1-testing/",
    heading: "What Equipment Is Covered by IEC 61010-1?",
    file: "iec-61010-1-electrical-lab-equipment-safety-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Oscilloscope, hipot tester, multimeter and power supply tested for IEC 61010-1 safety",
  },
  {
    n: 21,
    path: "/iec-60601-1-testing/",
    heading: "Medical Equipment Covered by IEC 60601-1",
    file: "iec-60601-1-medical-electrical-equipment-safety-testing.webp",
    w: 1148,
    h: 1370,
    alt: "Patient monitors, infusion pumps and defibrillator in a medical equipment safety test lab",
  },
  {
    n: 22,
    path: "/iec-60335-2-24-safety-testing-india/",
    heading: "Refrigerating Products That Can Be Evaluated",
    file: "iec-60335-2-24-refrigeration-icecream-icemaker-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Refrigerator, chest freezer, ice maker and display cooler for IEC 60335-2-24 safety testing",
  },
  {
    n: 23,
    path: "/iec-60335-2-23-testing/",
    heading: "Products Covered by IEC 60335-2-23",
    file: "iec-60335-2-23-skin-hair-appliance-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Hair dryer, straightener, curling iron, epilator and shaver for IEC 60335-2-23 testing",
  },
  {
    n: 24,
    path: "/household/",
    heading: "Heating Appliance Safety Testing",
    file: "iec-60335-2-21-electric-water-heater-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Storage electric water heater connected to test instruments for IEC 60335-2-21 safety testing",
  },
  {
    n: 25,
    path: "/iec-60335-2-3-safety-testing-india/",
    heading: "Dry Irons, Steam Irons and Ironing Systems",
    file: "iec-60335-2-3-electric-iron-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Steam iron in an appliance safety lab for IEC 60335-2-3 and IS 302-2-3 testing",
  },
  {
    n: 26,
    path: "/washing-machine-safety-testing/",
    heading: "Products Covered",
    file: "iec-60335-2-7-washing-machine-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Front-load washing machine in an appliance safety lab for IEC 60335-2-7 testing",
  },
  {
    n: 27,
    path: "/iec-60335-2-12-warming-plate-testing-india/",
    heading: "Products Covered by IEC 60335-2-12",
    file: "iec-60335-2-12-warming-plate-testing.webp",
    w: 1148,
    h: 1370,
    alt: "Electric warming plate on a test bench for IEC 60335-2-12 safety testing",
  },
  {
    n: 28,
    path: "/electric-shaver-safety-testing/",
    heading: "Products Covered",
    file: "iec-60335-2-8-shaver-hair-clipper-testing.webp",
    w: 1148,
    h: 1370,
    alt: "Electric shavers, hair clippers, trimmers and epilator for IEC 60335-2-8 safety testing",
  },
  {
    n: 29,
    path: "/electrical-kitchen-machine-testing/",
    heading: "Products Covered by IEC 60335-2-14",
    file: "iec-60335-2-14-kitchen-machine-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Stand mixer, blender and food processor for IEC 60335-2-14 safety testing",
  },
  {
    n: 30,
    path: "/jss-5855-11-testing/",
    heading: "Environmental Tests Under JSS 5855-11",
    file: "jss-5855-11-optical-electro-optical-testing.webp",
    w: 1024,
    h: 1536,
    alt: "Electro-optical binocular system with temperature, humidity, vibration and shock tests per JSS 5855-11",
  },
  {
    n: 31,
    path: "/rdso-environmental-testing-for-led-based-luminaries/",
    heading: "Vibration and Shock Testing",
    file: "rdso-led-luminaire-vibration-shock-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Railway LED luminaire mounted on a vibration and shock test system as per RDSO",
  },
  {
    n: 32,
    path: "/rdso-photometry-testing-led-luminaries/",
    heading: "Photometric Parameters Evaluated",
    file: "rdso-led-luminaire-photometry-testing.webp",
    w: 1149,
    h: 1369,
    alt: "LED luminaire in a photometry test system measuring lux and colour rendering index",
  },
  {
    n: 33,
    path: "/rdso-tl-0091-testing/",
    heading: "Tests Under RDSO TL 0091",
    file: "rdso-tl-0091-railway-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Temperature, humidity, salt spray, vibration and shock testing for RDSO TL 0091",
  },
  {
    n: 34,
    path: "/iso-10218-robotics-safety-testing/",
    heading: "Industrial Robot Safety Tests and Evaluations",
    file: "iso-10218-industrial-robot-safety-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Industrial robot cell with safety light curtains during ISO 10218-1 and 10218-2 testing",
  },
  {
    n: 35,
    path: "/jss-0256-01-testing/",
    heading: "Environmental Tests for Missile Systems",
    file: "jss-0256-01-environmental-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Temperature, salt fog, driving rain, humidity, vibration and altitude chambers for JSS 0256-01",
  },
  {
    n: 36,
    path: "/mil-std-810h-vibration-shock-testing/",
    heading: "MIL-STD-810H Method 514.8 – Vibration Testing",
    file: "mil-std-810h-vibration-shock-testing.webp",
    w: 1536,
    h: 1024,
    alt: "Rugged military equipment on vibration and shock test tables for MIL-STD-810H testing",
  },
  {
    n: 37,
    path: "/solar-radiation-testing/",
    heading: "Products That May Require Solar Radiation Testing",
    file: "solar-radiation-testing.webp",
    w: 1149,
    h: 1369,
    alt: "Solar panel inside a solar radiation test chamber with irradiance and temperature display",
  },
];

function findSourceFile(file) {
  const exact = path.join(SRC_DIR, file);
  if (fs.existsSync(exact)) return exact;
  // fuzzy: ignore case / slight name drift
  const files = fs.readdirSync(SRC_DIR).filter((f) => !f.startsWith("_"));
  const base = file.replace(/\.[^.]+$/, "").toLowerCase();
  const hit = files.find((f) => f.toLowerCase().replace(/\.[^.]+$/, "") === base);
  if (hit) return path.join(SRC_DIR, hit);
  const soft = files.find((f) =>
    f.toLowerCase().includes(base.slice(0, Math.min(20, base.length))),
  );
  return soft ? path.join(SRC_DIR, soft) : null;
}

function figureHtml(step, publicSrc) {
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  return `<figure class="mig-fig mig-fig--block" style="--w:${step.w}px"><img src="${publicSrc}" alt="${esc(step.alt)}" width="${step.w}" height="${step.h}" loading="lazy" decoding="async" /></figure>`;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function insertAfterHeadingFirstParagraph(html, heading, figure) {
  // Match h2/h3/h4 with exact text (ignore nested tags inside heading)
  const re = new RegExp(
    `(<(h[2-4])[^>]*>)([\\s\\S]*?)(${escapeRegExp(heading)})([\\s\\S]*?)(</\\2>)([\\s\\S]*?)(<p[\\s>])`,
    "i",
  );
  // Simpler approach: find heading close, then first <p>...</p>, insert after it
  const headingRe = new RegExp(
    `<h([2-4])([^>]*)>([\\s\\S]*?)</h\\1>`,
    "gi",
  );
  let match;
  let foundAt = -1;
  let headingEnd = -1;
  while ((match = headingRe.exec(html))) {
    const text = match[3].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    const want = heading.replace(/\s+/g, " ").trim();
    if (text === want || text.includes(want) || want.includes(text)) {
      foundAt = match.index;
      headingEnd = match.index + match[0].length;
      break;
    }
  }
  if (foundAt < 0) return { html, ok: false, reason: "heading-not-found" };

  // Don't double-insert — match on unique img src, not shared figure prefix
  const srcM = /src="([^"]+)"/.exec(figure);
  if (srcM && html.includes(srcM[1])) {
    return { html, ok: true, reason: "already-present" };
  }

  const after = html.slice(headingEnd);
  const pMatch = after.match(/<p\b[^>]*>[\s\S]*?<\/p>/i);
  if (!pMatch) {
    // insert right after heading
    const next = html.slice(0, headingEnd) + "\n" + figure + html.slice(headingEnd);
    return { html: next, ok: true, reason: "after-heading-no-p" };
  }
  const insertAt = headingEnd + pMatch.index + pMatch[0].length;
  const next =
    html.slice(0, insertAt) + "\n" + figure + html.slice(insertAt);
  return { html: next, ok: true, reason: "after-first-p" };
}

function insertMechanicalTop(html, figure) {
  const srcM = /src="([^"]+)"/.exec(figure);
  if (srcM && html.includes(srcM[1])) {
    return { html, ok: true, reason: "already-present" };
  }
  // before first ul/ol if present, else after first paragraph, else at start
  const ul = html.search(/<(ul|ol)\b/i);
  if (ul >= 0) {
    return {
      html: html.slice(0, ul) + figure + "\n" + html.slice(ul),
      ok: true,
      reason: "before-list",
    };
  }
  const p = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/i);
  if (p) {
    const at = p.index + p[0].length;
    return {
      html: html.slice(0, at) + "\n" + figure + html.slice(at),
      ok: true,
      reason: "after-first-p",
    };
  }
  return { html: figure + "\n" + html, ok: true, reason: "top" };
}

function addWidthHeightToContentImages(html) {
  // Add width/height only when missing, using existing attributes if present
  return html.replace(/<img\b([^>]*)>/gi, (full, attrs) => {
    if (/\bwidth\s*=/.test(attrs) && /\bheight\s*=/.test(attrs)) return full;
    // leave as-is if we can't know dimensions; caller may pass known sizes per page
    return full;
  });
}

const results = [];
const available = fs.existsSync(SRC_DIR)
  ? fs.readdirSync(SRC_DIR).filter((f) => !f.startsWith("_"))
  : [];

console.log("source images available:", available.length);

for (const step of STEPS) {
  const srcFile = findSourceFile(step.file);
  if (!srcFile) {
    results.push({ n: step.n, status: "missing-file", file: step.file });
    console.error(`#${step.n} MISSING ${step.file}`);
    continue;
  }

  const slug = packSlug(step.path);
  const destDir = path.join(PUBLIC, slug);
  fs.mkdirSync(destDir, { recursive: true });
  const destName = path.basename(srcFile).endsWith(".webp")
    ? path.basename(srcFile)
    : step.file;
  const destPath = path.join(destDir, destName);
  fs.copyFileSync(srcFile, destPath);
  const publicSrc = `/images/${slug}/${destName}`;

  const packPath = path.join(DATA, `${slug}.json`);
  if (!fs.existsSync(packPath)) {
    results.push({ n: step.n, status: "missing-pack", path: step.path });
    console.error(`#${step.n} no pack ${step.path}`);
    continue;
  }
  const pack = JSON.parse(fs.readFileSync(packPath, "utf8"));
  if (!pack.contentHtml) {
    results.push({ n: step.n, status: "no-contentHtml", path: step.path });
    console.error(`#${step.n} no contentHtml ${step.path}`);
    continue;
  }

  const fig = figureHtml(step, publicSrc);
  let out;
  if (step.special === "mechanical-top") {
    out = insertMechanicalTop(pack.contentHtml, fig);
  } else {
    out = insertAfterHeadingFirstParagraph(
      pack.contentHtml,
      step.heading,
      fig,
    );
  }

  if (!out.ok) {
    // fuzzy heading search: try without trailing punctuation differences
    results.push({
      n: step.n,
      status: "heading-miss",
      path: step.path,
      heading: step.heading,
      reason: out.reason,
    });
    console.error(`#${step.n} heading miss: ${step.heading} on ${step.path}`);
    // still keep copied image file
    continue;
  }

  pack.contentHtml = out.html;
  // track in images array
  const imgRef = { src: publicSrc, alt: step.alt };
  pack.images = Array.isArray(pack.images) ? pack.images : [];
  if (!pack.images.some((i) => i.src === publicSrc)) pack.images.push(imgRef);
  pack.scrapedImages = Array.isArray(pack.scrapedImages)
    ? pack.scrapedImages
    : [];
  if (!pack.scrapedImages.some((i) => i.src === publicSrc)) {
    pack.scrapedImages.push(imgRef);
  }

  fs.writeFileSync(packPath, JSON.stringify(pack, null, 2) + "\n");
  results.push({
    n: step.n,
    status: "ok",
    path: step.path,
    how: out.reason,
    src: publicSrc,
  });
  console.log(`#${step.n} ok ${step.path} (${out.reason})`);
}

/** Extra: width/height on three pages' existing figures when missing */
const SIZE_PAGES = [
  "ear-probe-for-audiometry",
  "iec-60601-2-2-testing-services",
  "ip-66-ingress-protection-testing",
];

async function ensureDims(slug) {
  const packPath = path.join(DATA, `${slug}.json`);
  if (!fs.existsSync(packPath)) return;
  const pack = JSON.parse(fs.readFileSync(packPath, "utf8"));
  if (!pack.contentHtml) return;
  let html = pack.contentHtml;
  const sharp = (await import("sharp")).default;
  const imgRe = /<img\b([^>]*)>/gi;
  let m;
  const replacements = [];
  while ((m = imgRe.exec(html))) {
    const attrs = m[1];
    if (/\bwidth\s*=/.test(attrs) && /\bheight\s*=/.test(attrs)) continue;
    const srcM = /\bsrc=(["'])([^"']+)\1/.exec(attrs);
    if (!srcM) continue;
    let src = srcM[2];
    if (!src.startsWith("/images/")) continue;
    const disk = path.join(ROOT, "public", src.replace(/^\//, ""));
    if (!fs.existsSync(disk)) continue;
    try {
      const meta = await sharp(disk).metadata();
      if (!meta.width || !meta.height) continue;
      // Strip trailing self-closing slash so attrs stay valid
      let newAttrs = attrs.replace(/\s*\/\s*$/, "");
      if (!/\bwidth\s*=/.test(newAttrs))
        newAttrs += ` width="${meta.width}"`;
      if (!/\bheight\s*=/.test(newAttrs))
        newAttrs += ` height="${meta.height}"`;
      if (!/\bloading\s*=/.test(newAttrs)) newAttrs += ` loading="lazy"`;
      if (!/\bdecoding\s*=/.test(newAttrs)) newAttrs += ` decoding="async"`;
      replacements.push({ from: m[0], to: `<img${newAttrs} />` });
    } catch {}
  }
  for (const r of replacements) html = html.replace(r.from, r.to);
  if (replacements.length) {
    pack.contentHtml = html;
    fs.writeFileSync(packPath, JSON.stringify(pack, null, 2) + "\n");
    console.log(`dims ${slug}: +${replacements.length}`);
  }
}

for (const slug of SIZE_PAGES) await ensureDims(slug);

fs.writeFileSync(
  path.join(SRC_DIR, "_apply-results.json"),
  JSON.stringify(results, null, 2),
);
const ok = results.filter((r) => r.status === "ok").length;
console.log(`\nApplied ${ok}/${STEPS.length}`);
const fail = results.filter((r) => r.status !== "ok");
if (fail.length) console.log("failures", fail);
