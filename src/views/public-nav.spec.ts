import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import SiteFooter from '../components/site-footer.vue'
import SiteHeader from '../components/site-header.vue'
import Learn from './learn.vue'

const stub = { template: '<div />' }

let wrappers: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers = []
  vi.unstubAllGlobals()
})

it('keeps the public file library out of navigation and the learn page', async () => {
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
      { path: '/learn', component: Learn },
      { path: '/learn/:slug', component: stub },
      { path: '/about', component: stub },
      { path: '/collection', component: stub },
      { path: '/archives', component: stub },
    ],
  })
  await router.push('/learn')
  await router.isReady()
  const plugins = [createPinia(), router]
  const header = mount(SiteHeader, { global: { plugins } })
  const footer = mount(SiteFooter, { global: { plugins } })
  const learn = mount(Learn, { global: { plugins } })
  wrappers.push(header, footer, learn)
  await flushPromises()

  for (const page of [header, footer, learn]) {
    expect(page.text()).not.toContain('资料库')
    expect(page.find('a[href="/library"]').exists()).toBe(false)
  }
  expect(header.text()).toContain('专题')
  expect(header.text()).toContain('关于')
  expect(learn.text()).toContain('AI 编程工具观察')
  expect(learn.find('a[href="/learn/docs/ai-agent-guide"]').exists()).toBe(false)
  expect(learn.find('a[href="/learn/agent-roadmap"]').exists()).toBe(false)
  expect(learn.find('a[href="/learn/agent-engineering"]').exists()).toBe(false)
})
