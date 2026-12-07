import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const OUT = "d:/itcindia-astro-1/scripts/_emphasis/new-images";
fs.mkdirSync(OUT, { recursive: true });

const ids = `
17Q6Teec2Yql443G_eKBchG__CRHgQcgK
1w7q7ArnML9cHzkjbWfRNu9-68WksfLdJ
1t8__EGCNWqriQeM6EJsZtJ4VzihXa6rg
1lwYJfLBHyI0p2vuP3HqyZ1i1YCy18qJT
1i96Rj_SP0MEkVW9BJeY-r-IAwKYiENVQ
15glOxmQRaBEaqRIPEUXBOC7DNAKTuROc
1FpJGmL8dKUuDhmqcoIdAO8F1YVFQxAJi
1TgNjdPH0HmsZDt354jAV_S1kcWmKaSjg
1SEgv6eCZWwKXtT3cvrAIdzdnGvRc_1gb
1ZSHo7DQsFrV-e5hN5fhCeBiJPHbFiwk9
1hh8zBfY5uTMCusqwm0qVd2d0tib_3m37
1Z-8UlFRsukeLpNccukhNYxPDG7j7WF88
1G1qZkNT-j_EXOY0gT3BqxG-lB_YO-uzN
1gSB3kiY_rZi7Z2sXLGEstQGeeaXXObCC
1eCtUk-p5Uu55VFnLK3PNwhpc9YDmU257
1Sv6OyUI6BAPqGhmiF4LzJzxUOF0gl1Yq
1bY0eWfNwDIjK1QPhDHcy_P9CGnll_RgY
1oHTZjIuywAJ-f4xm2iBTaZt-ZrDO2pn9
1BWjt2_5rS78-ftyEJ7ThwqlxptfQh11j
1NlmD5UoiB8rKULBt2ysrrRy6de_PC1mT
1_XL4iv1iQrNvQGu4k5PHrTCnDMRJKmR2
18-tgIR9RigHeDMKTTSqI54ESEZ1LXws1
13LO6ifHPi05gBegPkwglW3osc-VvnytE
1cKhGTDBsplkSlmTYgwcqZbua-4pVLLPj
17ktmGvDdVjqFpvm1oKLu897sfujCZApq
1fi9JqZqYsT-UOD5YkY8m3nTXQk-DLWY2
1iuv9SnL_pQX5yhDNNRKtoeh4XTN2WxTu
1MzQD44IoDqBs0T4vVwsuEziojUIchq5c
1vU0bPGb_F39xGl0F9D0fpV1kxW7o2Cll
198956UKgitaKFwxHT838TWAaDGOewUj5
14r0qK49ILKAF6SHzDL653NSbp3GBuXrw
1zCQI9ZoccniUQUrD3ryo8TqNGRGrdBF9
1CUUjdL71-tc5L-sQ6ATBzkNwawiv-5BB
1KtDES2Ux0D1NpC_L_Ivters_K5t428Sh
1UNXUGKe2y2nAHIbkZyV3KcOor-cN6o4y
1J9w68bWhiOTKBUnoTpfSNW4OdTJdE-7G
1bNavFOttHJMvBSvC0AUVmss6Pymwf-Va
1x_Tghga2KhP9f-SzzUkd0Q-VIOcnWxCS
1QAI_pWrjPgulUJzHXinthAywGmV3doHy
1FpkypvJhCU5-lWVkBjUYnBLYsQhD69f-
1i0AmwngFuaBOzEzLC1PvYyUS1H2GVZm9
1uRetSVjZnog3i-hUwYGBz1ICQISG2yVp
1G_vSq254lIjK4K5kf5kOCruQ5UEtN4FS
1cV58f2f3XnTdlMcr4abziHy3sUXjE9WY
1QsZ6Zy3tTLQhTyBUJhHD-5_Tn2n5kDHp
1b-lB6RcD-U1AXaYvhNKb9F1yc70ZtXXI
1h569yzNTKxqvuHU46dDmPHFVCH-q93BF
1ppNM6-OeUQHFdmfIn_fqvDYF_miBmk0N
13zFJDUcCdthzZU1gdi3Ljp4KD5Ufnwb1
1Lhp2QS_hLPHheYwK2NjuFeEFnvVZUH4w
1W19lUyBG4xusC8J5Y9FwfrqiULy8_-iT
1kNeAwk1jj2GP7D_yt6alv4SftQ9z45RS
1yNW2kUzhizfYstHsstcB281DpAyPW6ZA
1d5oU-ZIvpj9gB7FGf_Gl9OQTWWlkSVrv
1nCti9Iv1uveIUqINMuANK0EMXcP42KEO
1bSLitJaZy_XRDbSonN5d5iSvw-dfubiY
1hp16dg-mv6TtxtMWZIcBkhZRNK9g3zmG
1CawZgS14gZfHtsaYGeryMhkaGz3PalJm
13H1SMk4hUHZGqvHX_WSgXplCOpHt03Qh
1T-Kzs_pDokyyeMg6TnwF7eMSTKQIsh75
1QLOFNWv0cg3-wUrqx1mIYxgBpsU1jKEn
1O2UUyhIJKRsn2d5p64ayywT6E8f8dIFb
1A3dR13BJCFXAVvW5OaVGpdSqrQ1vtUhA
1cUStQ0asnooCP8eYRQ9bCfs76VVFyGlV
1HtsohTpKxtvuWWlqV2GOBK7mc5NHwEe3
1aU1hYIfu45TA_PUTmYxfYI76ItUU4KgH
`
  .trim()
  .split(/\s+/)
  .filter(Boolean);

function filenameFromDisposition(h) {
  if (!h) return null;
  const m =
    /filename\*=UTF-8''([^;]+)|filename="([^"]+)"|filename=([^;]+)/i.exec(h);
  if (!m) return null;
  const raw = decodeURIComponent((m[1] || m[2] || m[3] || "").trim());
  return raw.replace(/[/\\?%*:|"<>]/g, "_");
}

function sniffExt(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return ".jpg";
  if (buf[0] === 0x89 && buf[1] === 0x50) return ".png";
  if (buf[0] === 0x52 && buf[1] === 0x49) return ".webp"; // RIFF....WEBP rough
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return ".webp";
  return ".bin";
}

async function downloadOne(id) {
  const url = `https://drive.google.com/uc?export=download&id=${id}`;
  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });
  let buf = Buffer.from(await res.arrayBuffer());
  let name = filenameFromDisposition(res.headers.get("content-disposition"));

  // virus-scan interstitial for large files
  const asText = buf.toString("utf8", 0, Math.min(buf.length, 4000));
  if (asText.includes("confirm=") && asText.includes("download_warning")) {
    const m = /confirm=([0-9A-Za-z_]+)/.exec(asText);
    const confirm = m?.[1] || "t";
    const res2 = await fetch(
      `https://drive.google.com/uc?export=download&confirm=${confirm}&id=${id}`,
      {
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Cookie: res.headers.getSetCookie?.()?.join("; ") || "",
        },
      },
    );
    buf = Buffer.from(await res2.arrayBuffer());
    name =
      filenameFromDisposition(res2.headers.get("content-disposition")) || name;
  }

  if (!name) {
    // try gdrive title via HTML view
    try {
      const page = await fetch(`https://drive.google.com/file/d/${id}/view`, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });
      const html = await page.text();
      const t = /<meta property="og:title" content="([^"]+)"/.exec(html);
      if (t) name = t[1];
    } catch {}
  }

  const ext = path.extname(name || "") || sniffExt(buf);
  const base = (name || id).replace(/\.[^.]+$/, "");
  const safe = base.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  const outName = `${safe}${ext.startsWith(".") ? ext : "." + ext}`;
  const outPath = path.join(OUT, outName);
  fs.writeFileSync(outPath, buf);
  return {
    id,
    name: outName,
    bytes: buf.length,
    ok: buf.length > 1000 && !buf.toString("utf8", 0, 200).includes("<!DOCTYPE"),
  };
}

const results = [];
for (let i = 0; i < ids.length; i++) {
  const id = ids[i];
  try {
    const r = await downloadOne(id);
    results.push(r);
    console.log(`[${i + 1}/${ids.length}] ${r.ok ? "ok" : "BAD"} ${r.name} (${r.bytes})`);
  } catch (e) {
    results.push({ id, error: String(e.message || e) });
    console.error(`[${i + 1}/${ids.length}] FAIL ${id}`, e.message);
  }
}

fs.writeFileSync(
  path.join(OUT, "_manifest.json"),
  JSON.stringify(results, null, 2),
);
console.log(
  "done",
  results.filter((r) => r.ok).length,
  "/",
  results.length,
);
