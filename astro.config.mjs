// @ts-check
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

// Static site. URLs end in "/" and every page is written as <path>/index.html, exactly like the
// old WordPress URLs. Redirects ship as public/.htaccess + deploy/nginx-redirects.conf
// (scripts/build-redirects.mjs). Local preview uses scripts/serve-dist.mjs.
export default defineConfig({
  site: 'https://www.itcindia.org',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [react()],
})
