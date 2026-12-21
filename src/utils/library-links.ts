import { libraryUrl, sitePathToLibraryPath } from '@/api/files'

function rewriteImageUrl(value: string): string {
  const hashIndex = value.indexOf('#')
  const hash = hashIndex >= 0 ? value.slice(hashIndex) : ''
  const withoutHash = hashIndex >= 0 ? value.slice(0, hashIndex) : value
  const libraryPath = sitePathToLibraryPath(withoutHash)
  if (!libraryPath) return value
  return `${libraryUrl(libraryPath)}${hash}`
}

/** Rewrites inline images that used to live under public/. Document links stay as written. */
export function rewriteLibraryHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  for (const image of doc.querySelectorAll('img[src]')) {
    const source = image.getAttribute('src')
    if (source) image.setAttribute('src', rewriteImageUrl(source))
  }
  return doc.body.innerHTML
}
