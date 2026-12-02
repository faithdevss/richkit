import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { PAGES, SITE_NAME, canonicalUrl, exampleMeta, type PageMeta } from './src/seo'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function headTags(meta: PageMeta, url: string): string {
  const title = escapeHtml(meta.title)
  const desc = escapeHtml(meta.description)
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${desc}" />`,
  ].join('\n    ')
}

/**
 * GitHub Pages has no rewrites and answers an unknown path with 404.html *and*
 * a 404 status, which search engines will not index. Writing a copy of the
 * built index.html at every route makes each one a real 200 page, with its own
 * title, description and canonical baked in. The page body is still rendered
 * client-side. 404.html stays as the generic fallback for unknown URLs.
 *
 * Also emits sitemap.xml and robots.txt.
 */
export function seoPlugin(opts: { base: string; origin: string; examplesFile: string }): Plugin {
  const { base, origin } = opts
  return {
    name: 'showcase-seo',
    apply: 'build',
    closeBundle() {
      const dist = resolve(import.meta.dirname, 'dist')
      const template = readFileSync(resolve(dist, 'index.html'), 'utf8')
      if (!/<title>[^<]*<\/title>/.test(template)) throw new Error('seo: no <title> in index.html')

      const render = (meta: PageMeta, url: string) =>
        template.replace(/<title>[^<]*<\/title>/, headTags(meta, url))

      const write = (file: string, body: string) => {
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, body)
      }

      // Example doc pages are generated from data/examples.tsx. That file pulls
      // in React and ?raw imports, so read the ids from its source instead.
      const ids = [
        ...readFileSync(opts.examplesFile, 'utf8').matchAll(/^ {4}id: '([^']+)'/gm),
      ].map((m) => m[1]!)
      if (ids.length === 0) throw new Error('seo: found no example ids')

      const routes: [string, PageMeta][] = [
        ...Object.entries(PAGES),
        ...ids.map((id): [string, PageMeta] => [`/docs/examples/${id}`, exampleMeta(id)]),
      ]

      for (const [path, meta] of routes) {
        const url = canonicalUrl(origin, base, path)
        write(resolve(dist, path.slice(1), 'index.html'), render(meta, url))
      }

      // /docs redirects to /docs/introduction on the client; canonicalise it there.
      write(
        resolve(dist, 'docs', 'index.html'),
        render(PAGES['/docs/introduction']!, canonicalUrl(origin, base, '/docs/introduction')),
      )

      // Generic fallback for URLs that are not real routes.
      write(resolve(dist, '404.html'), template)

      const urls = routes
        .filter(([, m]) => !m.skipSitemap)
        .map(([p]) => `  <url><loc>${canonicalUrl(origin, base, p)}</loc></url>`)
      write(
        resolve(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      )
      write(
        resolve(dist, 'robots.txt'),
        `User-agent: *\nAllow: /\n\nSitemap: ${origin.replace(/\/+$/, '')}${base}sitemap.xml\n`,
      )
    },
  }
}
