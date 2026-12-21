import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import AgentEngineeringGuide from './agent-engineering-12-steps.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

it('opens the 12-step interpretation from the file library without restoring learning pages', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/library/content/agent-engineering/interpretation.md')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            '## 路线\n\n先运行 [开始之前](/learn/engineering/getting-started) 的无密钥实验。',
        }
      }
      return { ok: false, status: 404, text: async () => '' }
    }),
  )

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/posts/agent-engineering-12-steps', component: AgentEngineeringGuide },
      { path: '/works', component: stub },
      { path: '/learn/engineering/:chapter', component: stub },
    ],
  })
  await router.push('/posts/agent-engineering-12-steps')
  await router.isReady()
  wrapper = mount(AgentEngineeringGuide, {
    attachTo: document.body,
    global: { plugins: [router] },
  })
  await flushPromises()

  expect(fetch).toHaveBeenCalledWith(
    '/api/v1/library/content/agent-engineering/interpretation.md',
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
  expect(wrapper.get('h1').text()).toBe('读懂 Agent 工程师 12 步学习路线')
  expect(wrapper.text()).toContain('先运行')
  expect(wrapper.get('a[href="/learn/engineering/getting-started"]').text()).toBe('开始之前')
  expect(wrapper.find('a[href="/library"]').exists()).toBe(false)
  expect(wrapper.find('a[href="/learn"]').exists()).toBe(false)
  expect(wrapper.get('.toc-back').attributes('href')).toBe('/works')
})
