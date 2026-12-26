import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import Posts from './posts.vue'
import PostDetail from './post-detail.vue'
import Home from './home.vue'
import Works from './works.vue'
import type { BlogPost } from '../utils/posts'
import type * as PostsApi from '@/api/posts'
import { PostNotFoundError } from '@/api/client'

const fetchPosts = vi.hoisted(() => vi.fn())
const fetchPost = vi.hoisted(() => vi.fn())
const fetchCategories = vi.hoisted(() => vi.fn())

vi.mock('@/api/posts', async () => {
  const actual = (await vi.importActual('@/api/posts')) as typeof PostsApi
  return { ...actual, fetchPosts, fetchPost, fetchCategories }
})

const posts: BlogPost[] = [
  {
    id: 1,
    slug: 'jev-test',
    title: 'Jev 介绍与使用',
    date: '2026-10-08 00:00:00',
    category: '开发记录',
    tags: ['Jev'],
    summary: '调用与结构化结果',
    body: '## 基础使用\n\n使用测试数据验证文章阅读。',
    author: 'Maple',
    status: 'PUBLISHED',
    source: 'MANUAL',
    sourceUrls: [],
    contentType: 'DEEP_DIVE',
    featured: false,
  },
]

const stub = { template: '<div />' }

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Home },
      { path: '/posts', component: Posts },
      { path: '/posts/:slug', component: PostDetail },
      { path: '/works', component: Works },
      { path: '/collection', component: stub },
      { path: '/archives', component: stub },
      { path: '/about', component: stub },
    ],
  })
}

function pageOf(list: BlogPost[], total = list.length) {
  return { list, pageIndex: 1, pageSize: 12, total }
}

let wrapper: ReturnType<typeof mount> | undefined

beforeEach(() => {
  fetchCategories.mockResolvedValue([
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
  ])
  fetchPosts.mockImplementation(
    async (query: { q?: string; category?: string; contentType?: string } = {}) => {
      if (query.q && !posts[0]!.title.includes(query.q) && !posts[0]!.summary.includes(query.q)) {
        return pageOf([])
      }
      if (query.category && query.category !== posts[0]!.category) return pageOf([])
      if (query.contentType && query.contentType !== posts[0]!.contentType) return pageOf([])
      return pageOf(posts)
    },
  )
  fetchPost.mockImplementation(async (slug: string) => {
    const post = posts.find((item) => item.slug === slug)
    if (!post) throw new PostNotFoundError()
    return post
  })
})

afterEach(() => {
  wrapper?.unmount()
  fetchPosts.mockReset()
  fetchPost.mockReset()
  fetchCategories.mockReset()
})

it('renders the homepage with live posts, works, and dossier rail', async () => {
  const router = createTestRouter()
  await router.push('/')
  await router.isReady()
  wrapper = mount(Home, { global: { plugins: [createPinia(), router] } })
  await flushPromises()

  expect(wrapper.find('a[href="/library"]').exists()).toBe(false)
  expect(wrapper.find('a[href="/learn"]').exists()).toBe(false)
  expect(wrapper.find('a[href^="/learn/"]').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('资料库')
  expect(wrapper.text()).not.toContain('系统专题')
  expect(wrapper.find('a[href="/collection"]').exists()).toBe(true)
  expect(wrapper.text()).toContain('Jev 介绍与使用')
  expect(wrapper.text()).not.toContain('AI 速递')
  expect(wrapper.text()).not.toContain('原「开源发现」')
  expect(wrapper.text()).toContain('2026-10-08 00:00')
  expect(wrapper.text()).toContain('vork-ui 零依赖组件与动效图标库')
  expect(wrapper.text()).not.toContain('Vork 全栈工程平台')
  expect(wrapper.text()).not.toContain('Vork Bot')
  expect(wrapper.text()).not.toContain('Vork Monorepo')
  expect(wrapper.find('.dossier-primary-cta').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('阅读完整履历与项目拆解')
  expect(wrapper.get('.dossier-card-hit').attributes('href')).toBe('/about')
  expect(wrapper.get('.dossier-email').text()).toBe('skyiimaple@gmail.com')
  expect(wrapper.text()).not.toContain('@skyiimaple')
  expect(wrapper.text()).toContain('全栈工程师 · AI Agent')
  expect(wrapper.text()).not.toContain('全栈前端 · AI Agent 工程')
  expect(wrapper.text()).not.toContain('面试官快速入口')
  expect(wrapper.text()).not.toContain('复制邮箱')
  expect(wrapper.find('.dossier-rail a[href="https://svg.vorkweb.cn/"]').exists()).toBe(false)
  expect(wrapper.find('.dossier-rail .dossier-icon-row').exists()).toBe(false)
  expect(wrapper.find('.dossier-rail a[href="https://github.com/skyiimaple"]').exists()).toBe(false)
  expect(wrapper.find('.dossier-rail a[href="https://tools.vorkweb.cn/"]').exists()).toBe(false)
})

it('renders works showcase and filters by category', async () => {
  const router = createTestRouter()
  await router.push('/works')
  await router.isReady()
  wrapper = mount(Works, { global: { plugins: [createPinia(), router] } })

  expect(wrapper.findAll('.work-deep-card')).toHaveLength(2)
  expect(wrapper.text()).not.toContain('Agent 工程师 · 12 步实战体系')
  expect(wrapper.text()).not.toContain('vork-ui ↗')
  expect(wrapper.text()).not.toContain('体验在线工具箱 ↗')
  expect(wrapper.text()).not.toContain('去看看')
  expect(wrapper.find('.work-links-row').exists()).toBe(false)
  expect(wrapper.find('.work-link-arrow').exists()).toBe(false)
  const workHits = wrapper.findAll('.work-card-hit')
  expect(workHits).toHaveLength(2)
  expect(wrapper.get('a[href="https://github.com/skyiimaple/vork-ui"]').attributes('href')).toBe(
    'https://github.com/skyiimaple/vork-ui',
  )
  expect(
    wrapper.get('a[href="https://github.com/skyiimaple/vork-ui"]').attributes('aria-label'),
  ).toBe('打开 vork-ui 零依赖组件与动效图标库')
  expect(wrapper.get('a[href="https://github.com/skyiimaple/vork-ui"]').attributes('target')).toBe(
    '_blank',
  )
  expect(wrapper.get('a[href="https://tools.vorkweb.cn/"]').attributes('href')).toBe(
    'https://tools.vorkweb.cn/',
  )
  expect(wrapper.get('a[href="https://tools.vorkweb.cn/"]').attributes('aria-label')).toBe(
    '打开 Vork Toolbox & PickOne 跨端应用',
  )
  expect(wrapper.find('a[href="/posts/agent-engineering-12-steps"]').exists()).toBe(false)
  expect(wrapper.find('a[href="https://github.com/skyiimaple/vork"]').exists()).toBe(false)
  const libBtn = wrapper.findAll('.filter-tabs button').find((b) => b.text() === '组件库')
  expect(libBtn).toBeTruthy()
  await libBtn!.trigger('click')
  expect(wrapper.findAll('.work-deep-card')).toHaveLength(1)
  expect(wrapper.text()).toContain('vork-ui 零依赖组件与动效图标库')
})

it('searches articles and opens detail with a table of contents', async () => {
  const router = createTestRouter()
  await router.push('/posts?q=找不到这篇文章')
  await router.isReady()
  const pinia = createPinia()
  wrapper = mount(Posts, { global: { plugins: [pinia, router] } })
  await flushPromises()
  expect(wrapper.text()).toContain('没有找到这篇记录')
  wrapper.unmount()

  await router.push('/posts?q=Jev 介绍与使用')
  wrapper = mount(Posts, { global: { plugins: [pinia, router] } })
  await flushPromises()
  expect(wrapper.findAll('.article-row').length).toBeGreaterThan(0)
  expect(wrapper.text()).toContain('Jev 介绍与使用')
  wrapper.unmount()

  await router.push(`/posts/${posts[0]!.slug}`)
  wrapper = mount(PostDetail, { global: { plugins: [pinia, router] } })
  await flushPromises()
  expect(wrapper.get('h1').text()).toBe(posts[0]!.title)
  expect(
    wrapper.findAll('.article-toc a').length + wrapper.findAll('.mobile-toc a').length,
  ).toBeGreaterThan(0)
  wrapper.unmount()

  await router.push('/posts/missing')
  wrapper = mount(PostDetail, { global: { plugins: [pinia, router] } })
  await flushPromises()
  expect(wrapper.text()).toContain('这条小路，还没有记录')
})

it('filters by category from the article listing', async () => {
  const router = createTestRouter()
  await router.push('/posts')
  await router.isReady()
  wrapper = mount(Posts, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  const categoryButtons = wrapper.findAll('.filter-tabs button')
  const target = categoryButtons.find((button) => button.text() === '开发记录')
  expect(target).toBeTruthy()
  await target!.trigger('click')
  await flushPromises()
  expect(fetchPosts).toHaveBeenCalledWith(expect.objectContaining({ category: '开发记录' }))
  expect(wrapper.text()).toContain('Jev 介绍与使用')
})

it('keeps the current article list visible while category filters reload', async () => {
  const router = createTestRouter()
  await router.push('/posts')
  await router.isReady()
  wrapper = mount(Posts, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  expect(wrapper.findAll('.article-row')).toHaveLength(1)

  let release: (value: ReturnType<typeof pageOf>) => void = () => undefined
  fetchPosts.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve
      }),
  )
  const target = wrapper
    .findAll('.filter-tabs button')
    .find((button) => button.text() === '开发记录')
  await target!.trigger('click')
  await flushPromises()
  expect(wrapper.text()).not.toContain('正在加载文章')
  expect(wrapper.findAll('.article-row')).toHaveLength(1)
  expect(wrapper.text()).toContain('Jev 介绍与使用')

  release(pageOf(posts))
  await flushPromises()
  expect(wrapper.findAll('.article-row')).toHaveLength(1)
})

it('filters by content type from the dropdown before search', async () => {
  const router = createTestRouter()
  await router.push('/posts')
  await router.isReady()
  wrapper = mount(Posts, {
    attachTo: document.body,
    global: { plugins: [createPinia(), router] },
  })
  await flushPromises()

  const tools = wrapper.get('.filter-tools')
  const typeField = tools.get('.type-field')
  const searchField = tools.get('.search-field')
  expect(
    typeField.element.compareDocumentPosition(searchField.element) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(wrapper.find('.content-type-tabs').exists()).toBe(false)

  await typeField.get('button[role="combobox"]').trigger('click')
  await flushPromises()
  const option = [...document.body.querySelectorAll('[role="option"]')].find((item) =>
    item.textContent?.includes('深度文章'),
  )
  expect(option).toBeTruthy()
  ;(option as HTMLButtonElement).click()
  await flushPromises()
  expect(fetchPosts).toHaveBeenCalledWith(expect.objectContaining({ contentType: 'DEEP_DIVE' }))
  expect(wrapper.text()).toContain('Jev 介绍与使用')
})
