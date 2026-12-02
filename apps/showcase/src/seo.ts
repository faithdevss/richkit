/**
 * Per-route SEO metadata. Kept free of imports so vite.config.ts (Node) and the
 * browser bundle read the same table: the build step bakes it into one HTML file
 * per route, and SiteShell keeps document.head in step on client navigation.
 */

export const SITE_NAME = 'RichKit'

export interface PageMeta {
  title: string
  description: string
  /** Kept out of the sitemap (still indexable). */
  skipSitemap?: boolean
}

const DEFAULT: PageMeta = {
  title: 'RichKit — The rich text editor toolkit for React',
  description:
    'Headless, transaction-based rich text editor core with React bindings. Track changes, comments, DOCX round-tripping and agent workflows. MIT core, Pro from $99/yr.',
}

const t = (page: string) => `${page} · ${SITE_NAME}`

/** Keyed by path without a trailing slash; the root is ''. */
export const PAGES: Record<string, PageMeta> = {
  '': DEFAULT,
  '/pricing': {
    title: t('Pricing'),
    description:
      'RichKit core is MIT. Pro packages start at $99 a year, with no activation server, no hosted backend and no vendor account.',
  },
  '/templates': {
    title: t('Editor templates'),
    description:
      'Five editors built from one core: Markdown, Agent, Docx, Notion-like and Classic. Copy the one closest to your product.',
  },
  '/examples': {
    title: t('Live examples'),
    description:
      'Try RichKit in the browser: comments, track changes, mentions, find and replace, and more. Each example links to its source.',
  },
  '/terms': { title: t('Terms of service'), description: 'Terms of service for RichKit.', skipSitemap: true },
  '/privacy': { title: t('Privacy policy'), description: 'Privacy policy for RichKit.', skipSitemap: true },
  '/refunds': { title: t('Refund policy'), description: 'Refund policy for RichKit Pro licences.', skipSitemap: true },

  '/docs/introduction': {
    title: t('Introduction'),
    description:
      'RichKit is a headless, transaction-based rich text editor core with a first-class React binding. Start here for the model and the package map.',
  },
  '/docs/installation': {
    title: t('Installation'),
    description:
      'Install the RichKit React binding and starter kit from npm with any package manager, then render your first editor.',
  },
  '/docs/core-concepts': {
    title: t('Core concepts'),
    description:
      'The RichKit editor model: schema, extensions, transactions and the command chain.',
  },
  '/docs/styling': {
    title: t('Styling'),
    description: 'RichKit ships no CSS for the editor content. Style .ProseMirror and the toolbar class names to match your product.',
  },
  '/docs/sanitize': {
    title: t('Sanitizing content'),
    description: 'Clean untrusted HTML with sanitizeHtml, renderHtml and RichViewer. Only what your extensions define survives.',
  },
  '/docs/ai': {
    title: t('AI and agent edits'),
    description:
      'Stream model output into the document with @richkitjs/extension-ai. No provider dependency and no network calls from the extension.',
  },
  '/docs/licensing': {
    title: t('Licensing'),
    description:
      'RichKit is open-core: MIT core and basic extensions, plus Pro packages such as DOCX and track changes.',
  },
  '/docs/api/editor': {
    title: t('Editor API'),
    description: 'Reference for the Editor class in @richkitjs/core.',
  },
  '/docs/api/react': {
    title: t('React API'),
    description: 'Reference for the React bindings in @richkitjs/react.',
  },
  '/docs/api/editors': {
    title: t('Editors API'),
    description: 'Reference for the ready-made editors in @richkitjs/editors.',
  },
  '/docs/api/commands': {
    title: t('Commands API'),
    description: 'Reference for the command chain used to change RichKit document state.',
  },
  '/docs/api/starter-kit': {
    title: t('Starter kit API'),
    description: 'Reference for @richkitjs/starter-kit and the extensions it bundles.',
  },
  '/docs/extensions': {
    title: t('Extensions'),
    description:
      'Every RichKit package and extension: core, React, starter kit, DOCX, Markdown, track changes, comments and more.',
  },
  '/docs/comparison': {
    title: t('RichKit compared'),
    description:
      'How RichKit compares with other rich text editors for React on licensing, features and price.',
  },
  '/docs/usecases/agent-workflows': {
    title: t('Agent workflows'),
    description: 'Drive a RichKit editor from an AI agent through the same public API a toolbar button uses.',
  },
  '/docs/usecases/docx-editing': {
    title: t('DOCX editing in React'),
    description: 'Open, edit and export Word documents in React with RichKit DOCX round-tripping.',
  },
  '/docs/usecases/notion-blocks': {
    title: t('Notion-style block editor'),
    description: 'A Notion-like block editor with a drag-handle gutter, slash command menu and Markdown shortcuts.',
  },
  '/docs/usecases/simple-editor': {
    title: t('Simple editor'),
    description: 'The shortest path from pnpm add to a working editor: a fixed toolbar over StarterKit.',
  },
  '/docs/usecases/classic-editor': {
    title: t('Classic editor'),
    description: 'A menubar over a full toolbar, wired into a validated form control that emits HTML and plain text.',
  },
}

/** `/docs/examples/:id`, one page per example in data/examples.tsx. */
export function exampleMeta(id: string): PageMeta {
  const name = id.replace(/-/g, ' ')
  return {
    title: t(`${name[0]!.toUpperCase()}${name.slice(1)} example`),
    description: `RichKit ${name} example: install, how it works and the source.`,
  }
}

/** Normalises a router pathname to the PAGES key: no trailing slash, root is ''. */
export function normalisePath(pathname: string): string {
  const p = pathname.replace(/\/+$/, '')
  return p === '/docs' ? '/docs/introduction' : p
}

export function pageMeta(pathname: string): PageMeta {
  const path = normalisePath(pathname)
  const hit = PAGES[path]
  if (hit) return hit
  const ex = /^\/docs\/examples\/([^/]+)$/.exec(path)
  return ex ? exampleMeta(ex[1]!) : DEFAULT
}

/**
 * GitHub Pages redirects /docs/x to /docs/x/ when it serves a directory index,
 * so the trailing-slash form is the canonical one. `base` ends with a slash.
 */
export function canonicalUrl(origin: string, base: string, pathname: string): string {
  const path = normalisePath(pathname)
  return `${origin.replace(/\/+$/, '')}${base}${path ? `${path.slice(1)}/` : ''}`
}
