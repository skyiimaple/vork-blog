import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type * as PostsApi from '@/api/posts'
import PostDetail from './post-detail.vue'

const fetchPost = vi.hoisted(() => vi.fn())
const fetchPostComments = vi.hoisted(() => vi.fn())
const recordPostView = vi.hoisted(() => vi.fn())
const togglePostLike = vi.hoisted(() => vi.fn())
const submitPostComment = vi.hoisted(() => vi.fn())
const toggleCommentLike = vi.hoisted(() => vi.fn())

vi.mock('@/api/posts', async () => {
  const actual = (await vi.importActual('@/api/posts')) as typeof PostsApi
  return {
    ...actual,
    fetchPost,
    fetchPostComments,
    recordPostView,
    togglePostLike,
    submitPostComment,
    toggleCommentLike,
  }
})

let wrapper: ReturnType<typeof mount> | undefined

beforeEach(() => {
  fetchPost.mockResolvedValue({
    id: 10,
    slug: 'demo-post',
    title: 'Demo 文章',
    summary: '摘要',
    body: '## 小节\n\n正文内容。',
    category: '开发记录',
    tags: ['Vue'],
    date: '2026-12-26 14:30:00',
    author: 'Maple',
    status: 'PUBLISHED',
    source: 'MANUAL',
    sourceUrls: [],
    contentType: 'DEEP_DIVE',
    featured: false,
    viewCount: 12,
    likeCount: 3,
    commentCount: 1,
    liked: false,
    prev: {
      slug: 'newer-post',
      title: '上一篇文章',
      publishedAt: '2026-12-27T01:00:00Z',
      category: '开发记录',
    },
    next: {
      slug: 'older-post',
      title: '下一篇文章',
      publishedAt: '2026-12-25T01:00:00Z',
      category: '开发记录',
    },
  })
  recordPostView.mockResolvedValue({ viewCount: 13, counted: true })
  togglePostLike.mockResolvedValue({ liked: true, likeCount: 4 })
  fetchPostComments.mockResolvedValue({
    list: [
      {
        id: 1,
        postId: 10,
        parentId: null,
        author: 'Alice',
        content: '写得不错',
        status: 'VISIBLE',
        likes: 2,
        liked: false,
        createdAt: '2026-12-26 15:00',
        replies: [],
      },
    ],
    total: 1,
  })
  submitPostComment.mockResolvedValue({
    comment: {
      id: 2,
      postId: 10,
      parentId: null,
      author: 'Bob',
      content: '支持一下',
      status: 'VISIBLE',
      likes: 0,
      liked: false,
      createdAt: '2026-12-26 16:00',
      replies: [],
    },
    pending: false,
    commentCount: 2,
  })
})

afterEach(() => {
  wrapper?.unmount()
  vi.clearAllMocks()
})

it('records views, toggles likes, renders article nav, and submits comments', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/posts', component: { template: '<div />' } },
      { path: '/posts/:slug', component: PostDetail },
      { path: '/works', component: { template: '<div />' } },
      { path: '/about', component: { template: '<div />' } },
    ],
  })
  await router.push('/posts/demo-post')
  await router.isReady()
  wrapper = mount(PostDetail, { global: { plugins: [createPinia(), router] } })
  await flushPromises()

  expect(wrapper.text()).toContain('2026-12-26 14:30')
  expect(recordPostView).toHaveBeenCalledWith('demo-post')
  expect(wrapper.text()).toContain('阅读 13')
  expect(wrapper.text()).toContain('上一篇文章')
  expect(wrapper.text()).toContain('下一篇文章')
  expect(wrapper.text()).toContain('写得不错')

  await wrapper.get('.article-engagement-bar .vk-like').trigger('click')
  await flushPromises()
  expect(togglePostLike).toHaveBeenCalledWith('demo-post')
  expect(wrapper.text()).toContain('点赞 4')

  const authorInput = wrapper.get('.vk-comments__author-input input')
  expect((authorInput.element as HTMLInputElement).value).toMatch(/^游客[0-9A-Za-z]{6}$/)

  await authorInput.setValue('Bob')
  await wrapper.get('.vk-comments__composer textarea').setValue('支持一下')
  await wrapper.get('.vk-comments__composer-actions button').trigger('click')
  await flushPromises()
  expect(submitPostComment).toHaveBeenCalledWith(
    'demo-post',
    expect.objectContaining({ author: 'Bob', content: '支持一下' }),
  )
})
