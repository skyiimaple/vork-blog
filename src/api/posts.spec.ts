import { describe, expect, it } from 'vitest'
import { mapPost } from './posts'

describe('mapPost', () => {
  it('formats published time in Asia/Shanghai', () => {
    const post = mapPost({
      slug: 'shanghai-note',
      title: '上海时间',
      summary: '一句话',
      bodyMarkdown: '正文',
      category: '开发记录',
      tags: ['笔记'],
      publishedAt: '2026-10-08T08:38:22.000Z',
      createdAt: '2026-10-08T00:00:00.000Z',
      authorName: 'Maple',
    })
    expect(post.date).toBe('2026-10-08 16:38:22')
    expect(post.author).toBe('Maple')
    expect(post.body).toBe('正文')
  })
})

import { afterEach, vi } from 'vitest'
import { fetchPublishedPosts } from './posts'
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
const emptyPage = () => ({
  ok: true,
  json: async () => ({ success: true, data: { list: [], pageIndex: 1, pageSize: 100, total: 0 } }),
})
it('falls back to the same-origin gateway when the configured domain cannot connect', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', 'https://api.vorkweb.cn')
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(emptyPage())
  vi.stubGlobal('fetch', fetch)
  await expect(fetchPublishedPosts()).resolves.toEqual([])
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    'https://api.vorkweb.cn/api/v1/posts?pageIndex=1&pageSize=100',
    '/api/v1/posts?pageIndex=1&pageSize=100',
  ])
})
it('distinguishes request timeout from connection failure', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError')))
  await expect(fetchPublishedPosts()).rejects.toThrow('文章加载超时，请稍后重试。')
})
it('preserves server errors without sending a second request', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', 'https://api.vorkweb.cn')
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: false, json: async () => ({ message: '服务暂时维护' }) })
  vi.stubGlobal('fetch', fetch)
  await expect(fetchPublishedPosts()).rejects.toThrow('服务暂时维护')
  expect(fetch).toHaveBeenCalledTimes(1)
})
