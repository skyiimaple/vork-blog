import { contentOrigin, FileNotFoundError, requestTargets, toQuery } from './client'
import { unwrap, type Envelope, type Page } from './response'
import type { FileGroup, FileKind, FileListQuery, PublicFile } from './file-types'

export type { FileGroup, FileKind, FileListQuery, PublicFile } from './file-types'
export { FileNotFoundError } from './client'

const LIBRARY_PREFIXES = ['/learning/', '/interview/', '/images/', '/assets/', '/content/']

function errorName(reason: unknown): string {
  return reason && typeof reason === 'object' && 'name' in reason ? String(reason.name) : ''
}

export function encodeLibraryPath(relativePath: string): string {
  return relativePath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

export function libraryApiPath(relativePath: string, download = false): string {
  const encoded = encodeLibraryPath(relativePath)
  return `/api/v1/library/${encoded}${download ? '?download=1' : ''}`
}

export function libraryUrl(relativePath: string, download = false): string {
  return `${contentOrigin()}${libraryApiPath(relativePath, download)}`
}

export function fileContentUrl(id: number, download = false): string {
  return `${contentOrigin()}/api/v1/files/${id}/content${download ? '?download=1' : ''}`
}

export function fileViewPath(file: Pick<PublicFile, 'id' | 'relativePath'>): string {
  return file.relativePath ? `/library/p/${file.relativePath}` : `/library/files/${file.id}`
}

export function isLibrarySitePath(path: string): boolean {
  return LIBRARY_PREFIXES.some((prefix) => path === prefix.slice(0, -1) || path.startsWith(prefix))
}

export function sitePathToLibraryPath(path: string): string | undefined {
  if (!path.startsWith('/') || path.startsWith('//')) return undefined
  const clean = path.split('#')[0]?.split('?')[0] ?? ''
  if (!isLibrarySitePath(clean)) return undefined
  return clean.replace(/^\//, '')
}

export function fileKind(extension: string, mimeType = ''): FileKind {
  const ext = extension.replace(/^\./, '').toLowerCase()
  if (ext === 'md' || ext === 'markdown') return 'markdown'
  if (ext === 'txt' || ext === 'csv' || ext === 'json' || ext === 'py' || ext === 'css')
    return 'text'
  if (ext === 'html' || ext === 'htm') return 'html'
  if (ext === 'pdf') return 'pdf'
  if (ext === 'svg') return 'svg'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext) || mimeType.startsWith('image/'))
    return 'image'
  return 'download'
}

export function extensionOf(name: string): string {
  const base = name.split('/').pop() ?? name
  const index = base.lastIndexOf('.')
  return index >= 0 ? base.slice(index + 1).toLowerCase() : ''
}

async function requestJson<T>(
  path: string,
  notFoundMessage?: string,
  missingAsNotFound = true,
): Promise<T> {
  const targets = requestTargets(path)
  let response: Response | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await fetch(target, { signal: AbortSignal.timeout(8000) })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const name = errorName(reason)
      if (name === 'TimeoutError') throw new Error('资料库加载超时，请稍后重试。')
      if (name === 'AbortError') throw new Error('资料库加载已取消，请重试。')
      throw new Error('暂时无法连接资料库，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接资料库，请稍后重试。')

  let payload: Envelope<T> | undefined
  try {
    payload = (await response.json()) as Envelope<T>
  } catch {
    if (response.status === 404) {
      if (missingAsNotFound) throw new FileNotFoundError(notFoundMessage)
      throw new Error('资料库暂时加载不到。请确认文件库接口已发布。')
    }
    throw new Error('资料库暂时加载不到。接口返回了错误。')
  }

  if (response.status === 404) {
    if (missingAsNotFound)
      throw new FileNotFoundError(payload.message || notFoundMessage || '文件不存在')
    throw new Error('资料库暂时加载不到。请确认文件库接口已发布。')
  }
  if (!response.ok) throw new Error(payload.message || '资料库暂时加载不到。接口返回了错误。')
  return unwrap(payload)
}

async function requestRaw(path: string, notFoundMessage?: string): Promise<Response> {
  const targets = requestTargets(path)
  let response: Response | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await fetch(target, { signal: AbortSignal.timeout(15000) })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const name = errorName(reason)
      if (name === 'TimeoutError') throw new Error('资料加载超时，请稍后重试。')
      if (name === 'AbortError') throw new Error('资料加载已取消，请重试。')
      throw new Error('暂时无法连接资料库，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接资料库，请稍后重试。')
  if (response.status === 404) {
    let message = ''
    try {
      const payload = (await response.clone().json()) as { message?: string }
      message = payload.message ?? ''
    } catch {
      message = ''
    }
    if (!message || message.startsWith('Cannot GET')) {
      throw new Error('资料暂时加载不到。请确认文件库接口已发布。')
    }
    throw new FileNotFoundError(notFoundMessage || message || '文件不存在')
  }
  if (!response.ok) throw new Error('资料暂时加载不到。接口返回了错误。')
  return response
}

export function normalizeFileListQuery(
  query: FileListQuery = {},
): Required<Pick<FileListQuery, 'pageIndex' | 'pageSize'>> & FileListQuery {
  const pageIndex = Math.max(1, Number(query.pageIndex) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20))
  return { ...query, pageIndex, pageSize }
}

export async function fetchFiles(query: FileListQuery = {}): Promise<Page<PublicFile>> {
  const normalized = normalizeFileListQuery(query)
  const page = await requestJson<Page<PublicFile>>(
    `/api/v1/files${toQuery(normalized)}`,
    undefined,
    false,
  )
  if (!Array.isArray(page.list) || page.pageIndex !== normalized.pageIndex || page.pageSize <= 0) {
    throw new Error('资料库分页响应无效')
  }
  return {
    list: page.list.filter((item) => item.visibility === 'PUBLIC'),
    pageIndex: page.pageIndex,
    pageSize: page.pageSize,
    total: Number(page.total) || 0,
  }
}

export async function fetchFileGroups(): Promise<FileGroup[]> {
  const groups = await requestJson<FileGroup[]>('/api/v1/files/groups', undefined, false)
  return Array.isArray(groups) ? groups.filter((item) => item.folder && item.count > 0) : []
}

export async function fetchFile(id: number): Promise<PublicFile> {
  const file = await requestJson<PublicFile>(`/api/v1/files/${id}`, '文件不存在或未公开')
  if (file.visibility !== 'PUBLIC') throw new FileNotFoundError('文件不存在或未公开')
  return file
}

export async function fetchLibraryText(relativePath: string): Promise<string> {
  const response = await requestRaw(libraryApiPath(relativePath), '文件不存在或未公开')
  return response.text()
}

export async function fetchFileText(id: number): Promise<string> {
  const response = await requestRaw(`/api/v1/files/${id}/content`, '文件不存在或未公开')
  return response.text()
}

export async function probeLibraryPath(relativePath: string): Promise<void> {
  await requestRaw(libraryApiPath(relativePath), '文件不存在或未公开')
}
