import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import type * as PostsApi from '@/api/posts'
import { PostNotFoundError } from '@/api/client'
import NotFound from './not-found.vue'
import PostDetail from './post-detail.vue'

const fetchPost = vi.hoisted(() => vi.fn())
vi.mock('@/api/posts', async () => {
  const actual = (await vi.importActual('@/api/posts')) as typeof PostsApi
  return { ...actual, fetchPost }
})

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => {
  wrapper?.unmount()
  fetchPost.mockReset()
})

it('renders the not-found view and marks the page noindex', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: NotFound }],
  })
  await router.push('/missing-page')
  await router.isReady()
  wrapper = mount(NotFound, { global: { plugins: [router] } })
  await flushPromises()
  expect(wrapper.text()).toContain('这条小路，还没有记录')
  expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
    'noindex,follow',
  )
})

it('shows the not-found view when a post slug returns 404', async () => {
  fetchPost.mockRejectedValue(new PostNotFoundError())
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/posts/:slug', component: PostDetail }],
  })
  await router.push('/posts/missing-slug')
  await router.isReady()
  wrapper = mount(PostDetail, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  expect(wrapper.text()).toContain('这条小路，还没有记录')
})
