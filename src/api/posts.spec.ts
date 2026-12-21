import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchCategories, fetchPost, fetchPosts, mapPost } from './posts'
import { PostNotFoundError } from './client'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const summary = {
  id: 7,
  slug: 'shanghai-note',
  title: '上海时间',
  summary: '一句话',
  category: '开发记录',
  tags: ['笔记'],
  status: 'PUBLISHED' as const,
  publishedAt: '2026-10-08T08:38:22.000Z',
  createdAt: '2026-10-08T00:00:00.000Z',
  updatedAt: '2026-10-08T08:38:22.000Z',
  authorName: 'Maple',
  source: 'AI' as const,
  sourceUrls: ['https://example.com/note'],
  contentType: 'AI_BRIEF' as const,
  featured: true,
}

describe('mapPost', () => {
  it('formats published time in Asia/Shanghai and keeps P0 fields', () => {
    const post = mapPost({ ...summary, bodyMarkdown: '正文' })
    expect(post.date).toBe('2026-10-08 16:38:22')
    expect(post.author).toBe('Maple')
    expect(post.body).toBe('正文')
    expect(post.contentType).toBe('AI_BRIEF')
    expect(post.featured).toBe(true)
    expect(post.sourceUrls).toEqual(['https://example.com/note'])
  })

  it('maps slim list items without requiring bodyMarkdown', () => {
    const post = mapPost(summary)
    expect(post.body).toBe('')
    expect(post.source).toBe('AI')
  })

  it('defaults missing P0 fields for older payloads', () => {
    const post = mapPost({
      slug: 'legacy',
      title: '旧接口',
      summary: '摘要',
      bodyMarkdown: '正文',
      category: '开发记录',
      tags: ['笔记'],
      publishedAt: '2026-10-08 08:38:22+00',
      createdAt: '2026-10-08T00:00:00.000Z',
      authorName: 'Maple',
    })
    expect(post.date).toBe('2026-10-08 16:38:22')
    expect(post.contentType).toBe('DEEP_DIVE')
    expect(post.featured).toBe(false)
    expect(post.source).toBe('MANUAL')
    expect(post.sourceUrls).toEqual([])
  })
})

function pageResponse(list: unknown[], total = list.length) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      success: true,
      data: { list, pageIndex: 1, pageSize: 12, total },
    }),
  }
}

it('requests a single filtered page instead of collecting the full catalog', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const fetch = vi.fn().mockResolvedValue(pageResponse([summary], 42))
  vi.stubGlobal('fetch', fetch)
  const page = await fetchPosts({
    pageIndex: 1,
    pageSize: 12,
    category: '开发记录',
    contentType: 'AI_BRIEF',
    q: '上海',
    featured: true,
  })
  expect(page.total).toBe(42)
  expect(page.list).toHaveLength(1)
  expect(page.list[0]?.body).toBe('')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(String(fetch.mock.calls[0]?.[0])).toContain('/api/v1/posts?')
  expect(String(fetch.mock.calls[0]?.[0])).toContain('contentType=AI_BRIEF')
  expect(String(fetch.mock.calls[0]?.[0])).toContain('category=')
  expect(String(fetch.mock.calls[0]?.[0])).toContain('featured=true')
})

it('falls back to the same-origin gateway when the configured domain cannot connect', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', 'https://api.vorkweb.cn')
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(pageResponse([], 0))
  vi.stubGlobal('fetch', fetch)
  await expect(fetchPosts({ pageIndex: 1, pageSize: 12 })).resolves.toMatchObject({
    list: [],
    total: 0,
  })
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    'https://api.vorkweb.cn/api/v1/posts?pageIndex=1&pageSize=12',
    '/api/v1/posts?pageIndex=1&pageSize=12',
  ])
})

it('distinguishes request timeout from connection failure', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError')))
  await expect(fetchPosts()).rejects.toThrow('文章加载超时，请稍后重试。')
})

it('preserves server errors without sending a second request', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', 'https://api.vorkweb.cn')
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: false, status: 500, json: async () => ({ message: '服务暂时维护' }) })
  vi.stubGlobal('fetch', fetch)
  await expect(fetchPosts()).rejects.toThrow('服务暂时维护')
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('loads a post by slug and surfaces HTTP 404 as PostNotFoundError', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { ...summary, bodyMarkdown: '正文' } }),
    })
    .mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ success: false, message: '文章不存在' }),
    })
  vi.stubGlobal('fetch', fetch)
  await expect(fetchPost('shanghai-note')).resolves.toMatchObject({
    slug: 'shanghai-note',
    body: '正文',
  })
  await expect(fetchPost('missing-slug')).rejects.toBeInstanceOf(PostNotFoundError)
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/v1/posts/shanghai-note',
    '/api/v1/posts/missing-slug',
  ])
})

it('loads the enabled category dictionary', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: [
          {
            id: 1,
            name: '开发记录',
            slug: 'dev-notes',
            description: null,
            sortOrder: 1,
            enabled: true,
            createdAt: '',
            updatedAt: '',
          },
        ],
      }),
    }),
  )
  await expect(fetchCategories()).resolves.toEqual([
    expect.objectContaining({ name: '开发记录', slug: 'dev-notes' }),
  ])
})
