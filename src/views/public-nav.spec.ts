import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import SiteFooter from '../components/site-footer.vue'
import SiteHeader from '../components/site-header.vue'

const stub = { template: '<div />' }

let wrappers: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers = []
  vi.unstubAllGlobals()
})

it('keeps the file library and learning topics out of public navigation', async () => {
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
