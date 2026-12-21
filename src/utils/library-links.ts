import { libraryUrl, sitePathToLibraryPath } from '@/api/files'

function rewriteUrl(value: string, asImage: boolean): string {
  const hashIndex = value.indexOf('#')
  const hash = hashIndex >= 0 ? value.slice(hashIndex) : ''
  const withoutHash = hashIndex >= 0 ? value.slice(0, hashIndex) : value
  const libraryPath = sitePathToLibraryPath(withoutHash)
  if (!libraryPath) return value
  if (asImage) return `${libraryUrl(libraryPath)}${hash}`
  return `/library/p/${libraryPath}${hash}`
}

export function rewriteLibraryHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  for (const image of doc.querySelectorAll('img[src]')) {
    const source = image.getAttribute('src')
    if (source) image.setAttribute('src', rewriteUrl(source, true))
  }
  for (const anchor of doc.querySelectorAll('a[href]')) {
    const href = anchor.getAttribute('href')
    if (href) anchor.setAttribute('href', rewriteUrl(href, false))
  }
  return doc.body.innerHTML
}
