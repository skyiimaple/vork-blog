import axios from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import {
  clearBookmarkCatalogCache,
  fetchBlogBookmarkPage,
  fetchBlogBookmarks,
  orderBookmarkCategories,
  paginateBookmarks,
} from './blog-cms'
import type { OpenSourceProject } from '@/data/projects'

afterEach(() => {
  clearBookmarkCatalogCache()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

const remote = {
  id: 7,
  name: 'LangGraph',
  description: '审批工作流与 Harness',
  url: 'https://github.com/langchain-ai/langgraph',
  category: 'github',
  added: '2026-10-19',
  sortOrder: 1,
  visible: true,
}

function envelope(data: unknown) {
  return {
    status: 200,
    data: { success: true, data },
  }
}

const catalog: OpenSourceProject[] = Array.from({ length: 15 }, (_, index) => ({
  name: `Repo ${index + 1}`,
  description: index === 3 ? 'RTC 语音客服' : '示例项目',
  url: `https://github.com/example/repo-${index + 1}`,
  category: index < 12 ? 'github' : index === 12 ? 'huggingface' : 'skill',
  added: '2026-10-19',
  initial: 'R',
}))

it('orders bookmark categories with github, huggingface, skill, then extras', () => {
  expect(orderBookmarkCategories(['skill', 'docs', 'github', 'huggingface'])).toEqual([
    '全部',
    'github',
    'huggingface',
    'skill',
    'docs',
  ])
})

it('paginates a plain bookmark array after applying category and keyword filters', () => {
  const page = paginateBookmarks(catalog, {
    pageIndex: 1,
    pageSize: 12,
    category: 'github',
    q: '语音',
  })
  expect(page.total).toBe(1)
  expect(page.list.map((item) => item.name)).toEqual(['Repo 4'])
  expect(page.categories).toEqual(['github', 'huggingface', 'skill'])
})

it('requests a filtered bookmark page and maps the paginated payload', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const get = vi.spyOn(axios, 'get').mockResolvedValue(
    envelope({
      list: [remote],
      pageIndex: 2,
      pageSize: 12,
      total: 37,
      categories: ['github', 'huggingface', 'skill'],
    }),
  )
  const page = await fetchBlogBookmarkPage({
    pageIndex: 2,
    pageSize: 12,
    category: 'github',
    q: '  LangGraph  ',
  })
  expect(page.total).toBe(37)
  expect(page.pageIndex).toBe(2)
  expect(page.list).toEqual([
    expect.objectContaining({ name: 'LangGraph', initial: 'L', category: 'github' }),
  ])
  expect(page.categories).toEqual(['github', 'huggingface', 'skill'])
  expect(String(get.mock.calls[0]?.[0])).toContain('/api/v1/blog/bookmarks?')
  expect(String(get.mock.calls[0]?.[0])).toContain('pageIndex=2')
  expect(String(get.mock.calls[0]?.[0])).toContain('pageSize=12')
  expect(String(get.mock.calls[0]?.[0])).toContain('category=github')
  expect(String(get.mock.calls[0]?.[0])).toContain('q=LangGraph')
})

it('falls back to client-side filtering when the bookmarks API still returns an array', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.spyOn(axios, 'get').mockResolvedValue(
    envelope([
      remote,
      {
        ...remote,
        id: 8,
        name: 'PEFT',
        url: 'https://github.com/huggingface/peft',
        category: 'huggingface',
      },
    ]),
  )
  const page = await fetchBlogBookmarkPage({
    pageIndex: 1,
    pageSize: 12,
    category: 'huggingface',
  })
  expect(page.total).toBe(1)
  expect(page.list.map((item) => item.name)).toEqual(['PEFT'])
  expect(page.categories).toEqual(['github', 'huggingface'])
})

it('reuses a cached unpaged catalog for later client-side page changes', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const list = Array.from({ length: 24 }, (_, index) => ({
    ...remote,
    id: index + 1,
    name: `Repo ${index + 1}`,
    url: `https://github.com/example/repo-${index + 1}`,
    category: index < 12 ? 'github' : 'skill',
  }))
  const get = vi.spyOn(axios, 'get').mockResolvedValue(envelope(list))
  const first = await fetchBlogBookmarkPage({ pageIndex: 1, pageSize: 12 })
  const second = await fetchBlogBookmarkPage({ pageIndex: 2, pageSize: 12 })
  expect(first.list).toHaveLength(12)
  expect(second.total).toBe(24)
  expect(second.pageIndex).toBe(2)
  expect(second.list[0]?.name).toBe('Repo 13')
  expect(get).toHaveBeenCalledTimes(1)
})

it('omits the all-category filter and empty search from the request', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const get = vi
    .spyOn(axios, 'get')
    .mockResolvedValue(envelope({ list: [remote], pageIndex: 1, pageSize: 12, total: 1 }))
  await fetchBlogBookmarkPage({ pageIndex: 1, pageSize: 12, category: '全部', q: '   ' })
  expect(String(get.mock.calls[0]?.[0])).toBe('/api/v1/blog/bookmarks?pageIndex=1&pageSize=12')
})

it('collects every catalog page when the unpaged bookmarks API already paginates', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const get = vi
    .spyOn(axios, 'get')
    .mockResolvedValueOnce(
      envelope({
        list: [remote],
        pageIndex: 1,
        pageSize: 1,
        total: 2,
        categories: ['github'],
      }),
    )
    .mockResolvedValueOnce(
      envelope({
        list: [{ ...remote, id: 8, name: 'PEFT', url: 'https://github.com/huggingface/peft' }],
        pageIndex: 2,
        pageSize: 1,
        total: 2,
      }),
    )
  await expect(fetchBlogBookmarks()).resolves.toEqual([
    expect.objectContaining({ name: 'LangGraph' }),
    expect.objectContaining({ name: 'PEFT' }),
  ])
  expect(get.mock.calls.map(([url]) => url)).toEqual([
    '/api/v1/blog/bookmarks',
    '/api/v1/blog/bookmarks?pageIndex=2&pageSize=1',
  ])
})
