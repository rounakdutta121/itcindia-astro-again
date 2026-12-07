/** Shared constants for the build scripts. Keep in sync with src/lib/site.ts. */
import fs from 'node:fs'
import path from 'node:path'

export const SITE = 'https://www.itcindia.org'

/** Pages with their own React component; every other built URL uses the MigratedPage template. */
export const HANDCRAFTED_PATHS = [
  '/',
  '/about-us/',
  '/vibration-testing/',
  '/salt-spray-testing/',
  '/jss-55555-testing/',
]

/** Same rule as packUrlForPath() in src/seo/site.ts. */
export function packSlug(urlPath) {
  const slug = urlPath.replace(/^\/+|\/+$/g, '') || 'home'
  return slug.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120)
}

export function packFileForPath(urlPath) {
  return path.join('src', 'data', 'migrated', `${packSlug(urlPath)}.json`)
}

/**
 * fs.writeFileSync with a few retries. On this Windows machine a file that was just written is
 * sometimes locked for a moment (antivirus / indexer) and the write fails with "UNKNOWN".
 */
export function writeFileRetry(file, data) {
  for (let attempt = 1; ; attempt++) {
    try {
      return fs.writeFileSync(file, data)
    } catch (e) {
      if (attempt >= 5 || !['UNKNOWN', 'EBUSY', 'EPERM'].includes(e.code)) throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200 * attempt)
    }
  }
}
