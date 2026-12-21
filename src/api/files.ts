import { contentOrigin } from './client'

const LIBRARY_PREFIXES = ['/learning/', '/interview/', '/images/', '/assets/', '/content/']

function encodeLibraryPath(relativePath: string): string {
  return relativePath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

export function libraryUrl(relativePath: string): string {
  return `${contentOrigin()}/api/v1/library/${encodeLibraryPath(relativePath)}`
}

function isLibrarySitePath(path: string): boolean {
  return LIBRARY_PREFIXES.some((prefix) => path === prefix.slice(0, -1) || path.startsWith(prefix))
}

/** Maps a former static site path to a file-library relative path, for inline images. */
export function sitePathToLibraryPath(path: string): string | undefined {
  if (!path.startsWith('/') || path.startsWith('//')) return undefined
  const clean = path.split('#')[0]?.split('?')[0] ?? ''
  if (!isLibrarySitePath(clean)) return undefined
  return clean.replace(/^\//, '')
}
