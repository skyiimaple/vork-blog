import { siteConfig } from '@/config'

export interface PageMetaInput {
  title: string
  description?: string
  type?: 'website' | 'article'
  path?: string
  robots?: string
}

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
    document.head.append(element)
  }
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value)
  }
}

function absoluteUrl(path = '/'): string {
  const normalized = path.startsWith('http')
    ? path
    : `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`
  return normalized
}

export function applyPageMeta(input: PageMetaInput) {
  const title = input.title.includes(siteConfig.title)
    ? input.title
    : `${input.title} · ${siteConfig.title}`
  const description = input.description?.trim() || siteConfig.description
  const path = input.path ?? (typeof window !== 'undefined' ? window.location.pathname : '/')
  const url = absoluteUrl(path)
  const type = input.type ?? 'website'

  document.title = title
  upsertMeta('meta[name="description"]', { name: 'description', content: description })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:description"]', {
    property: 'og:description',
    content: description,
  })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: url })
  upsertMeta('meta[name="robots"]', {
    name: 'robots',
    content: input.robots ?? 'index,follow',
  })
}
