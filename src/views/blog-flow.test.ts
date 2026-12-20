import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it } from 'vitest'
import { createPinia } from 'pinia'
import { usePostStore } from '../stores/post-store'
import Posts from './posts.vue'
import PostDetail from './post-detail.vue'
import Home from './home.vue'
import Works from './works.vue'
import type { BlogPost } from '../utils/posts'

const posts: BlogPost[] = [
  {
    slug: 'jev-test',
    title: 'Jev 介绍与使用',
    date: '2026-10-08 00:00:00',
    category: '开发记录',
    tags: ['Jev'],
    summary: '调用与结构化结果',
    body: '## 基础使用\n\n使用测试数据验证文章阅读。',
    author: 'Maple',
  },
]

function createTestPinia() {
  const pinia = createPinia()
  const store = usePostStore(pinia)
  store.posts = posts
  store.ready = true
  return pinia
}

const stub = { template: '<div />' }

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Home },
      { path: '/posts/agent-engineering-12-steps', component: stub },
      { path: '/learn/ai-agent-app-from-zero', component: stub },
      { path: '/posts', component: Posts },
      { path: '/posts/:slug', component: PostDetail },
      { path: '/works', component: Works },
      { path: '/learn', component: stub },
      { path: '/learn/:slug', component: stub },
      { path: '/collection', component: stub },
      { path: '/archives', component: stub },
      { path: '/about', component: stub },
    ],
  })
}

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => {
  wrapper?.unmount()
})

it('renders Direction B homepage with featured essay, live posts, works, and dossier rail', async () => {
  const router = createTestRouter()
  await router.push('/')
  await router.isReady()
  wrapper = mount(Home, { global: { plugins: [createTestPinia(), router] } })

  expect(wrapper.get('.editorial-pick').attributes('href')).toBe(
    '/posts/agent-engineering-12-steps',
  )
  expect(wrapper.text()).toContain('Jev 介绍与使用')
  expect(wrapper.text()).toContain('Vork 全栈工程平台与统一 AI 网关')
  expect(wrapper.get('.dossier-primary-cta').attributes('href')).toBe('/about')
})

it('renders works showcase and filters by category', async () => {
  const router = createTestRouter()
  await router.push('/works')
  await router.isReady()
  wrapper = mount(Works, { global: { plugins: [createTestPinia(), router] } })

  expect(wrapper.findAll('.work-deep-card')).toHaveLength(4)
  const libBtn = wrapper.findAll('.filter-tabs button').find((b) => b.text() === '组件库')
  expect(libBtn).toBeTruthy()
  await libBtn!.trigger('click')
  expect(wrapper.findAll('.work-deep-card')).toHaveLength(1)
  expect(wrapper.text()).toContain('vork-ui 零依赖组件与动效图标库')
})

it('searches articles and opens detail with a table of contents', async () => {
  const router = createTestRouter()
  await router.push('/posts')
  await router.isReady()
  const pinia = createTestPinia()
  wrapper = mount(Posts, { global: { plugins: [pinia, router] } })
  await wrapper.get('input').setValue('找不到这篇文章')
  expect(wrapper.text()).toContain('没有找到这篇记录')
  await wrapper.get('input').setValue('Jev 介绍与使用')
  expect(wrapper.findAll('.article-row')).toHaveLength(1)
  wrapper.unmount()
  await router.push(`/posts/${posts[0].slug}`)
  wrapper = mount(PostDetail, { global: { plugins: [pinia, router] } })
  await flushPromises()
  expect(wrapper.get('h1').text()).toBe(posts[0].title)
  expect(
    wrapper.findAll('.article-toc a').length + wrapper.findAll('.mobile-toc a').length,
  ).toBeGreaterThan(0)
  await router.push('/posts/missing')
  await flushPromises()
  expect(wrapper.text()).toContain('这条小路，还没有记录')
})

it('filters by category from the article listing', async () => {
  const router = createTestRouter()
  await router.push('/posts')
  await router.isReady()
  wrapper = mount(Posts, { global: { plugins: [createTestPinia(), router] } })
  const categoryButtons = wrapper.findAll('.filter-tabs button')
  const target = categoryButtons.find((button) => button.text() === '开发记录')
  expect(target).toBeTruthy()
  await target!.trigger('click')
  expect(wrapper.findAll('.article-row').length).toBeGreaterThan(0)
  expect(wrapper.text()).toContain('Jev 介绍与使用')
})
