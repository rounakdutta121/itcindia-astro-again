// Merge redirect-map CSV into redirects.json + redirects-extra.json, then rebuild server configs.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CSV = process.argv[2];
if (!CSV) {
  console.error("Usage: node scripts/_apply-redirect-map.mjs <redirect-map.csv>");
  process.exit(1);
}

function withSlash(p) {
  if (!p) return p;
  let s = String(p).trim();
  if (!s.startsWith("/")) s = `/${s}`;
  if (/\.[a-z0-9]{2,5}$/i.test(s)) return s;
  return s.endsWith("/") ? s : `${s}/`;
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      if (row.length > 1 || row[0]) rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = (cells[i] || "").trim();
    });
    return obj;
  });
}

const rows = parseCSV(fs.readFileSync(CSV, "utf8"));
console.log("csv rows", rows.length);

const pages = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/pages.json"), "utf8"),
);
const pageSet = new Set(pages.map((p) => withSlash(p.path)));

const redirects = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/redirects.json"), "utf8"),
);
const extra = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/redirects-extra.json"), "utf8"),
);
extra.exact = extra.exact || {};
extra.patterns = extra.patterns || [];

const report = {
  added: 0,
  updated: 0,
  skippedSame: 0,
  missingDest: [],
  sourceWasPage: [],
};

for (const row of rows) {
  const fromRaw =
    row["old_url (301 from)"] || row.old_url || row.from || row.source;
  const toRaw =
    row["new_url (301 to)"] || row.new_url || row.to || row.destination;
  const note = row.note || "";
  if (!fromRaw || !toRaw) continue;

  const from = withSlash(fromRaw);
  const to = withSlash(toRaw);
  if (from === to) {
    report.skippedSame++;
    continue;
  }

  if (!pageSet.has(to)) report.missingDest.push({ from, to, note });
  if (pageSet.has(from)) report.sourceWasPage.push(from);

  const prev = redirects[from];
  if (prev === to) {
    // already correct
  } else if (prev) {
    redirects[from] = to;
    report.updated++;
  } else {
    redirects[from] = to;
    report.added++;
  }
  extra.exact[from] = to;
}

const ampPattern = {
  source: "/:path*/amp(/?)",
  destination: "/:path*/",
  statusCode: 301,
};
extra.patterns = (extra.patterns || []).filter(
  (p) => !String(p.source).includes("/amp"),
);
extra.patterns.unshift(ampPattern);

const removePaths = new Set(report.sourceWasPage);
if (removePaths.size) {
  const nextPages = pages.filter((p) => !removePaths.has(withSlash(p.path)));
  fs.writeFileSync(
    path.join(ROOT, "src/data/pages.json"),
    JSON.stringify(nextPages, null, 2) + "\n",
  );
  console.log("removed conflicting pages from pages.json:", removePaths.size);
}

fs.writeFileSync(
  path.join(ROOT, "src/data/redirects.json"),
  JSON.stringify(redirects, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(ROOT, "src/data/redirects-extra.json"),
  JSON.stringify(extra, null, 2) + "\n",
);

const built = spawnSync(
  process.execPath,
  [path.join(ROOT, "scripts/build-redirects.mjs")],
  { cwd: ROOT, encoding: "utf8" },
);
if (built.stdout) process.stdout.write(built.stdout);
if (built.stderr) process.stderr.write(built.stderr);
if (built.status !== 0) process.exit(built.status || 1);

console.log(
  JSON.stringify(
    {
      csv: rows.length,
      redirectsTotal: Object.keys(redirects).length,
      added: report.added,
      updated: report.updated,
      skippedSame: report.skippedSame,
      sourceWasPage: report.sourceWasPage,
      missingDestCount: report.missingDest.length,
      missingDestSample: report.missingDest.slice(0, 20),
    },
    null,
    2,
  ),
);
