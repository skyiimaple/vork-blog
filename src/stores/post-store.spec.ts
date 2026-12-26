import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { PostNotFoundError } from '@/api/client'
import type { BlogPost } from '@/utils/posts'

const fetchPosts = vi.hoisted(() => vi.fn())
const fetchPost = vi.hoisted(() => vi.fn())
const fetchCategories = vi.hoisted(() => vi.fn())
const fetchArchiveYears = vi.hoisted(() => vi.fn())

vi.mock('@/api/posts', () => ({ fetchPosts, fetchPost, fetchCategories, fetchArchiveYears }))

import { usePostStore } from './post-store'

const sample: BlogPost = {
  id: 1,
  slug: 'jev-test',
  title: 'Jev 介绍与使用',
  date: '2026-10-08 09:30:00',
  category: '开发记录',
  tags: ['Jev'],
  summary: '调用与结构化结果',
  body: '',
  author: 'Maple',
  status: 'PUBLISHED',
  source: 'MANUAL',
  sourceUrls: [],
  contentType: 'DEEP_DIVE',
  featured: false,
}

beforeEach(() => {
  setActivePinia(createPinia())
  fetchPosts.mockReset()
  fetchPost.mockReset()
  fetchCategories.mockReset()
  fetchArchiveYears.mockReset()
})

it('loads a filtered page and keeps the accurate total', async () => {
  fetchPosts.mockResolvedValue({
    list: [sample],
    pageIndex: 2,
    pageSize: 12,
    total: 37,
  })
  const store = usePostStore()
  await store.loadListing({
    pageIndex: 2,
    pageSize: 12,
    category: '开发记录',
    contentType: 'DEEP_DIVE',
    q: 'Jev',
  })
  expect(fetchPosts).toHaveBeenCalledWith({
    pageIndex: 2,
    pageSize: 12,
    category: '开发记录',
    contentType: 'DEEP_DIVE',
    q: 'Jev',
  })
  expect(store.listing.items).toEqual([sample])
  expect(store.listing.total).toBe(37)
  expect(store.listingError).toBe('')
  expect(store.listingReady).toBe(true)
})

it('keeps the listing ready while a later filter reload is in flight', async () => {
  fetchPosts.mockResolvedValueOnce({
    list: [sample],
    pageIndex: 1,
    pageSize: 12,
    total: 1,
  })
  const store = usePostStore()
  await store.loadListing({ pageIndex: 1, pageSize: 12 })

  let release: (value: {
    list: BlogPost[]
    pageIndex: number
    pageSize: number
    total: number
  }) => void
  fetchPosts.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve
      }),
  )
  const pending = store.loadListing({ pageIndex: 1, pageSize: 12, category: '开发记录' })
  expect(store.listingLoading).toBe(true)
  expect(store.listingReady).toBe(true)
  expect(store.listing.items).toEqual([sample])
  release!({ list: [sample], pageIndex: 1, pageSize: 12, total: 1 })
  await pending
  expect(store.listingLoading).toBe(false)
})

it('applies local query matching when a page still contains unrelated posts', async () => {
  fetchPosts.mockResolvedValue({
    list: [sample, { ...sample, slug: 'other', title: '另一篇', summary: '无关', tags: ['其他'] }],
    pageIndex: 1,
    pageSize: 12,
    total: 2,
  })
  const store = usePostStore()
  await store.loadListing({ pageIndex: 1, pageSize: 12, q: 'Jev' })
  expect(store.listing.items.map((post) => post.slug)).toEqual(['jev-test'])
})

it('loads home slices for featured, deep dives, and weekly digests without AI_BRIEF', async () => {
  fetchPosts.mockImplementation(async (query: { featured?: boolean; contentType?: string }) => ({
    list: query.featured || query.contentType ? [sample] : [],
    pageIndex: 1,
    pageSize: 8,
    total: 1,
  }))
  const store = usePostStore()
  await store.loadHome()
  expect(fetchPosts).toHaveBeenCalledWith(expect.objectContaining({ featured: true, pageSize: 4 }))
  expect(fetchPosts).toHaveBeenCalledWith(
    expect.objectContaining({ contentType: 'DEEP_DIVE', pageSize: 8 }),
  )
  expect(fetchPosts).toHaveBeenCalledWith(
    expect.objectContaining({ contentType: 'WEEKLY_DIGEST', pageSize: 5 }),
  )
  expect(fetchPosts).not.toHaveBeenCalledWith(expect.objectContaining({ contentType: 'AI_BRIEF' }))
  expect(store.deepDives).toHaveLength(1)
  expect(store.homeReady).toBe(true)
})

it('loads dynamic archive years', async () => {
  fetchArchiveYears.mockResolvedValue([{ year: 2026, count: 12 }])
  const store = usePostStore()
  await store.loadArchiveYears()
  expect(store.archiveYears).toEqual([{ year: 2026, count: 12 }])
})

it('marks missing slugs without treating them as transport errors', async () => {
  fetchPost.mockRejectedValue(new PostNotFoundError())
  const store = usePostStore()
  await store.loadPost('missing')
  expect(store.detailMissing).toBe(true)
  expect(store.currentPost).toBeNull()
  expect(store.detailError).toBe('')
})

it('clears listing errors during retry', async () => {
  fetchPosts.mockRejectedValueOnce(new Error('文章加载超时，请稍后重试。'))
  const store = usePostStore()
  await store.loadListing({ pageIndex: 1, pageSize: 12 })
  expect(store.listingError).toContain('超时')
  fetchPosts.mockResolvedValueOnce({ list: [sample], pageIndex: 1, pageSize: 12, total: 1 })
  await store.loadListing({ pageIndex: 1, pageSize: 12 })
  expect(store.listingError).toBe('')
  expect(store.listing.items).toHaveLength(1)
})
