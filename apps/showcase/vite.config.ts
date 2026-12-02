import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import remarkGfm from 'remark-gfm'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { seoPlugin } from './seo-plugin'

// GitHub Pages serves a project site from /<repo>/, so the base has to be set
// at build time. The Pages workflow derives it from GITHUB_REPOSITORY, which
// keeps this working if the repo is ever renamed. Unset (Vercel, dev) means
// the site is at the domain root.
// configure-pages reports the base without a trailing slash ("/richkit"); the
// SEO plugin joins paths onto it, so normalise to always end in one.
const rawBase = process.env.VITE_BASE ?? '/'
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

// Absolute origin for canonical and sitemap URLs. The Pages workflow passes the
// real one (custom domain or github.io); this default only matters locally.
const origin = process.env.VITE_SITE_ORIGIN ?? 'https://faithdevss.github.io'

export default defineConfig({
  base,
  // remark-gfm enables pipe tables in .mdx; providerImportSource is what makes
  // the MDXProvider in DocsLayout actually apply mdxComponents — without it the
  // component map is inert and markdown-generated elements render unstyled.
  plugins: [
    mdx({
      jsxImportSource: 'react',
      providerImportSource: '@mdx-js/react',
      remarkPlugins: [remarkGfm],
    }),
    react(),
    seoPlugin({
      base,
      origin,
      examplesFile: resolve(import.meta.dirname, 'src/data/examples.tsx'),
    }),
  ],
  server: { port: 5174 },
})
