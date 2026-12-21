import { unwrap, type Envelope } from './response'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class PostNotFoundError extends ApiError {
  constructor(message = '文章不存在') {
    super(message, 404)
    this.name = 'PostNotFoundError'
  }
}

export class FileNotFoundError extends ApiError {
  constructor(message = '文件不存在') {
    super(message, 404)
    this.name = 'FileNotFoundError'
  }
}

export function apiBase(): string {
  return (import.meta.env.VITE_BLOG_API_BASE ?? '').replace(/\/$/, '')
}

/** Absolute API origin used for framed HTML and media, so stored documents stay off the blog origin. */
export function contentOrigin(): string {
  return apiBase() || 'https://api.vorkweb.cn'
}

export function requestTargets(path: string): string[] {
  const base = apiBase()
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  if (base && origin && base !== origin) return [`${base}${path}`, path]
  return [`${base}${path}`]
}

function errorName(reason: unknown): string {
  return reason && typeof reason === 'object' && 'name' in reason ? String(reason.name) : ''
}

export async function requestBlog<T>(path: string, notFoundMessage?: string): Promise<T> {
  const targets = requestTargets(path)
  let response: Response | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await fetch(target, { signal: AbortSignal.timeout(8000) })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const name = errorName(reason)
      if (name === 'TimeoutError') throw new Error('文章加载超时，请稍后重试。')
      if (name === 'AbortError') throw new Error('文章加载已取消，请重试。')
      throw new Error('暂时无法连接文章服务，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接文章服务，请稍后重试。')

  let payload: Envelope<T> | undefined
  try {
    payload = (await response.json()) as Envelope<T>
  } catch {
    if (response.status === 404) throw new PostNotFoundError(notFoundMessage)
    throw new Error('文章暂时加载不到。博客接口返回了错误。')
  }

  if (response.status === 404) {
    throw new PostNotFoundError(payload.message || notFoundMessage || '文章不存在')
  }
  if (!response.ok)
    throw new ApiError(payload.message || '文章暂时加载不到。博客接口返回了错误。', response.status)
  return unwrap(payload)
}

export function toQuery(query: Record<string, unknown> | object): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const encoded = params.toString()
  return encoded ? `?${encoded}` : ''
}
