import { useEffect } from 'react'
import { canonicalUrl, pageMeta, SITE_NAME } from '../seo'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Keeps document.head in step with the route on client-side navigation. The
 * first load already has the right tags baked in by the build (seo-plugin.ts);
 * this covers every navigation after that.
 */
export function useSeo(pathname: string) {
  useEffect(() => {
    const meta = pageMeta(pathname)
    const url = canonicalUrl(window.location.origin, import.meta.env.BASE_URL, pathname)

    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', url)
    setMeta('name', 'twitter:card', 'summary')
    setMeta('name', 'twitter:title', meta.title)
    setMeta('name', 'twitter:description', meta.description)

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }
    link.href = url
  }, [pathname])
}
