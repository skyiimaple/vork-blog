import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import * as blogCmsApi from '@/api/blog-cms'
import SiteFooter from '../components/site-footer.vue'
import SiteHeader from '../components/site-header.vue'

const stub = { template: '<div />' }

let wrappers: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers = []
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function stubBrowserApis() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve() },
  })
}

it('keeps the file library and learning topics out of public navigation', async () => {
  stubBrowserApis()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/posts', component: stub },
      { path: '/works', component: stub },
      { path: '/about', component: stub },
      { path: '/collection', component: stub },
      { path: '/archives', component: stub },
    ],
  })
  await router.push('/')
  await router.isReady()
  const plugins = [createPinia(), router]
  const header = mount(SiteHeader, { global: { plugins } })
  const footer = mount(SiteFooter, { global: { plugins } })
  wrappers.push(header, footer)
  await flushPromises()

  for (const page of [header, footer]) {
    expect(page.text()).not.toContain('资料库')
    expect(page.text()).not.toContain('专题')
    expect(page.find('a[href="/library"]').exists()).toBe(false)
    expect(page.find('a[href="/learn"]').exists()).toBe(false)
  }
  expect(header.text()).toContain('文章')
  expect(header.text()).toContain('作品')
  expect(header.text()).toContain('关于')
  expect(footer.find('a[href="/collection"]').text()).toBe('开源书签')
  expect(footer.find('a[href="/archives"]').exists()).toBe(true)
  expect(footer.find('a[href="https://ui.vorkweb.cn/"]').text()).toBe('UI')
  expect(footer.find('a[href="https://tools.vorkweb.cn/"]').text()).toBe('工具箱')
  expect(footer.find('a[href="https://svg.vorkweb.cn/"]').text()).toBe('SVG')
  expect(footer.find('a[href="https://svg.vorkweb.cn/"]').attributes('target')).toBe('_blank')
  expect(footer.text()).not.toContain('全栈工程师与 AI Agent 工程记录')
  expect(header.find('a[href="https://ui.vorkweb.cn/"]').attributes('aria-label')).toBe(
    'vork-ui 组件库',
  )
  expect(header.find('a[href="https://ui.vorkweb.cn/"]').attributes('target')).toBe('_blank')
  expect(header.find('a[href="https://ui.vorkweb.cn/"] .vk-motion-svg').exists()).toBe(true)
  expect(header.find('a[href="https://tools.vorkweb.cn/"]').attributes('aria-label')).toBe(
    "Maple's 工具箱",
  )
  expect(header.find('a[href="https://svg.vorkweb.cn/"]').attributes('aria-label')).toBe(
    'MotionSVG Studio',
  )
  expect(header.find('a[href="https://svg.vorkweb.cn/"]').attributes('target')).toBe('_blank')
})

it('renders dynamic nav items and header links from remote blog config', async () => {
  stubBrowserApis()
  vi.spyOn(blogCmsApi, 'fetchBlogConfig').mockResolvedValue({
    commentRequireReview: false,
    archiveSubtitle: '',
    archiveHiddenYears: [],
    navItems: [
      { label: '精选作品', path: '/works', external: false, visible: true },
      { label: '隐藏项', path: '/hidden', external: false, visible: false },
      { label: '外部文档', path: 'https://docs.vorkweb.cn/', external: true, visible: true },
    ],
    headerLinks: [
      {
        label: '自定义动效入口',
        url: 'https://space.vorkweb.cn/',
        iconType: 'motion',
        icon: 'brand-vork-space',
        visible: true,
        external: true,
      },
      {
        label: '隐藏图标',
        url: 'https://hidden.example.com/',
        iconType: 'icon',
        icon: 'globe',
        visible: false,
        external: true,
      },
      {
        label: '站内书签',
        url: '/collection',
        iconType: 'icon',
        icon: 'bookmark',
        visible: true,
        external: false,
      },
    ],
  })

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/works', component: stub },
      { path: '/collection', component: stub },
      { path: '/archives', component: stub },
    ],
  })
  await router.push('/works')
  await router.isReady()

  const header = mount(SiteHeader, { global: { plugins: [createPinia(), router] } })
  wrappers.push(header)
  await flushPromises()

  const desktopLinks = header.findAll('.desktop-nav a')
  expect(desktopLinks.map((a) => a.text())).toEqual(['精选作品', '外部文档'])
  expect(desktopLinks[0]!.classes()).toContain('selected')
  expect(desktopLinks[1]!.attributes('href')).toBe('https://docs.vorkweb.cn/')
  expect(desktopLinks[1]!.attributes('target')).toBe('_blank')
  expect(header.text()).not.toContain('隐藏项')

  const iconLinks = header.findAll('.header-actions .icon-link')
  expect(iconLinks).toHaveLength(2)
  expect(iconLinks[0]!.attributes('aria-label')).toBe('自定义动效入口')
  expect(iconLinks[0]!.find('.vk-motion-svg').exists()).toBe(true)
  expect(iconLinks[1]!.attributes('aria-label')).toBe('站内书签')
  expect(iconLinks[1]!.attributes('href')).toBe('/collection')
  expect(header.find('a[href="https://hidden.example.com/"]').exists()).toBe(false)

  await header.get('.menu-toggle').trigger('click')
  await flushPromises()
  const mobileText = header.get('#mobile-nav').text()
  expect(mobileText).toContain('精选作品')
  expect(mobileText).toContain('外部文档')
  expect(mobileText).not.toContain('隐藏项')
})
