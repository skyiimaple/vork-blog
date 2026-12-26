import axios, { type AxiosResponse } from 'axios'
import { readVisitorId } from '@/analytics'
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

export function apiBase(): string {
  return (import.meta.env.VITE_BLOG_API_BASE ?? '').replace(/\/$/, '')
}

/** Absolute API origin used when an article image still lives in the file library. */
export function contentOrigin(): string {
  return apiBase() || 'https://api.vorkweb.cn'
}

export function requestTargets(path: string): string[] {
  const base = apiBase()
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  if (base && origin && base !== origin) return [`${base}${path}`, path]
  return [`${base}${path}`]
}

function errorCode(reason: unknown): string {
  if (axios.isAxiosError(reason) && reason.code) return reason.code
  return reason && typeof reason === 'object' && 'code' in reason ? String(reason.code) : ''
}

function errorName(reason: unknown): string {
  return reason && typeof reason === 'object' && 'name' in reason ? String(reason.name) : ''
}

export async function requestBlog<T>(
  path: string,
  notFoundMessage?: string,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const targets = requestTargets(path)
  const hasHeaders = extraHeaders && Object.keys(extraHeaders).length > 0
  let response: AxiosResponse<Envelope<T>> | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await axios.get<Envelope<T>>(target, {
        timeout: 8000,
        validateStatus: () => true,
        ...(hasHeaders ? { headers: extraHeaders } : {}),
      })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const code = errorCode(reason)
      const name = errorName(reason)
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || name === 'TimeoutError') {
        throw new Error('文章加载超时，请稍后重试。')
      }
      if (code === 'ERR_CANCELED' || name === 'AbortError' || name === 'CanceledError') {
        throw new Error('文章加载已取消，请重试。')
      }
      throw new Error('暂时无法连接文章服务，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接文章服务，请检查网络后重试。')

  const payload = response.data
  if (!payload || typeof payload !== 'object') {
    if (response.status === 404) throw new PostNotFoundError(notFoundMessage)
    throw new Error('文章暂时加载不到。博客接口返回了错误。')
  }

  if (response.status === 404) {
    throw new PostNotFoundError(payload.message || notFoundMessage || '文章不存在')
  }
  if (response.status < 200 || response.status >= 300) {
    throw new ApiError(payload.message || '文章暂时加载不到。博客接口返回了错误。', response.status)
  }
  return unwrap(payload)
}

export async function requestBlogWrite<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const targets = requestTargets(path)
  let response: AxiosResponse<Envelope<T>> | undefined
  for (const [index, target] of targets.entries()) {
    try {
      response = await axios.request<Envelope<T>>({
        method,
        url: target,
        data: body,
        headers: {
          'Content-Type': 'application/json',
          ...extraHeaders,
        },
        timeout: 10000,
        validateStatus: () => true,
      })
      break
    } catch (reason) {
      if (index < targets.length - 1) continue
      const code = errorCode(reason)
      const name = errorName(reason)
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || name === 'TimeoutError') {
        throw new Error('请求超时，请稍后重试。')
      }
      throw new Error('暂时无法连接服务，请检查网络后重试。')
    }
  }
  if (!response) throw new Error('暂时无法连接服务，请检查网络后重试。')
  const payload = response.data
  if (!payload || typeof payload !== 'object') {
    if (response.status >= 200 && response.status < 300) return undefined as T
    throw new ApiError('请求失败，请稍后重试。', response.status)
  }
  if (response.status === 404) {
    throw new PostNotFoundError(payload.message || '内容不存在')
  }
  if (response.status < 200 || response.status >= 300) {
    throw new ApiError(payload.message || '请求失败，请稍后重试。', response.status)
  }
  return unwrap(payload)
}

export function visitorHeaders(): Record<string, string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return {}
  try {
    const id = readVisitorId()
    if (id) return { 'X-Visitor-Id': id }
  } catch {
    // Ignore storage failures
  }
  return {}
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
