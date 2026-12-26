import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import EngineerRail from './engineer-rail.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

async function mountRail() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/about', component: stub },
    ],
  })
  await router.push('/')
  await router.isReady()
  wrapper = mount(EngineerRail, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return { rail: wrapper, router }
}

it('shows a copyable email on the engineer rail without GitHub or toolbox icons', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })

  const { rail, router } = await mountRail()

  expect(rail.get('.dossier-name').text()).toBe('Maple')
  expect(rail.get('.dossier-email').text()).toBe('skyiimaple@gmail.com')
  expect(rail.get('.dossier-email').attributes('title')).toContain('复制邮箱')
  expect(rail.get('.dossier-email').attributes('data-tooltip')).toBe('复制邮箱')
  expect(rail.text()).not.toContain('@skyiimaple')
  expect(rail.text()).toContain('全栈工程师 · AI Agent')
  expect(rail.text()).toContain('139+')
  expect(rail.text()).not.toContain('12 步')
  expect(rail.text()).not.toContain('阅读完整履历与项目拆解')
  expect(rail.find('.dossier-primary-cta').exists()).toBe(false)
  expect(rail.get('.dossier-card-hit').attributes('href')).toBe('/about')
  expect(rail.get('.dossier-card-hit').attributes('aria-label')).toBe(
    '查看 Maple 的关于页与完整履历',
  )
  expect(rail.find('.metric-cell a').exists()).toBe(false)
  expect(rail.find('.stack-pill a').exists()).toBe(false)
  expect(rail.find('a[href="https://svg.vorkweb.cn/"]').exists()).toBe(false)
  expect(rail.text()).not.toContain('复制邮箱')
  expect(rail.text()).not.toContain('面试官快速入口')
  expect(rail.find('.dossier-icon-row').exists()).toBe(false)
  expect(rail.find('.dossier-icon-btn').exists()).toBe(false)
  expect(rail.find('a[href="https://github.com/skyiimaple"]').exists()).toBe(false)
  expect(rail.find('a[href="https://tools.vorkweb.cn/"]').exists()).toBe(false)

  await rail.get('.dossier-email').trigger('click')
  await flushPromises()
  expect(writeText).toHaveBeenCalledWith('skyiimaple@gmail.com')
  expect(router.currentRoute.value.path).toBe('/')

  await rail.get('.dossier-card-hit').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/about')
})
