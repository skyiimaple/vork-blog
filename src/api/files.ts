import { contentOrigin, requestTargets } from './client'

export class FileNotFoundError extends Error {
  constructor(message = '文件不存在或未公开') {
    super(message)
    this.name = 'FileNotFoundError'
  }
}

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

function errorName(reason: unknown): string {
  return reason && typeof reason === 'object' && 'name' in reason ? String(reason.name) : ''
}

/** Reads a public file-library object as text. Does not list or browse the library. */
export async function fetchLibraryText(relativePath: string): Promise<string> {
  const path = `/api/v1/library/${encodeLibraryPath(relativePath)}`
  const targets = requestTargets(path)
  let response: Response | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await fetch(target, { signal: AbortSignal.timeout(15000) })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const name = errorName(reason)
      if (name === 'TimeoutError') throw new Error('正文加载超时，请稍后重试。')
      if (name === 'AbortError') throw new Error('正文加载已取消，请重试。')
      throw new Error('暂时无法连接文件库，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接文件库，请稍后重试。')
  if (response.status === 404) throw new FileNotFoundError()
  if (!response.ok) throw new Error('正文暂时加载不到。文件库接口返回了错误。')
  return response.text()
}
