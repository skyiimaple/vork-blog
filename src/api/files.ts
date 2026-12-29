import axios, { type AxiosResponse } from 'axios'
import { apiBase, contentOrigin, requestTargets } from './client'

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
  const assetsBase = (import.meta.env.VITE_ASSETS_BASE_URL ?? '').trim().replace(/\/+$/, '')
  const encoded = encodeLibraryPath(relativePath)
  if (assetsBase) return `${assetsBase}/${encoded}`
  return `${contentOrigin()}/api/v1/library/${encoded}`
}

export function resolveMediaUrl(url: string | null | undefined): string {
  const trimmed = (url ?? '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/api/')) return `${apiBase()}${trimmed}`
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  return ''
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

function errorCode(reason: unknown): string {
  if (axios.isAxiosError(reason) && reason.code) return reason.code
  return reason && typeof reason === 'object' && 'code' in reason ? String(reason.code) : ''
}

function errorName(reason: unknown): string {
  return reason && typeof reason === 'object' && 'name' in reason ? String(reason.name) : ''
}

/** Reads a public file-library object as text. Does not list or browse the library. */
export async function fetchLibraryText(relativePath: string): Promise<string> {
  const path = `/api/v1/library/${encodeLibraryPath(relativePath)}`
  const targets = requestTargets(path)
  let response: AxiosResponse<string> | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await axios.get<string>(target, {
        timeout: 15000,
        responseType: 'text',
        validateStatus: () => true,
      })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const code = errorCode(reason)
      const name = errorName(reason)
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || name === 'TimeoutError') {
        throw new Error('正文加载超时，请稍后重试。')
      }
      if (code === 'ERR_CANCELED' || name === 'AbortError' || name === 'CanceledError') {
        throw new Error('正文加载已取消，请重试。')
      }
      throw new Error('暂时无法连接文件库，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接文件库，请检查网络后重试。')
  if (response.status === 404) throw new FileNotFoundError()
  if (response.status < 200 || response.status >= 300) {
    throw new Error('正文暂时加载不到。文件库接口返回了错误。')
  }
  return typeof response.data === 'string' ? response.data : String(response.data ?? '')
}
