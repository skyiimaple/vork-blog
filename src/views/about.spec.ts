import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it } from 'vitest'
import About from './about.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
})

it('keeps a compact about rail with GitHub and toolbox icons', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/about', component: About },
      { path: '/works', component: stub },
    ],
  })
  await router.push('/about')
  await router.isReady()
  wrapper = mount(About, { global: { plugins: [router] } })
  await flushPromises()

  const rail = wrapper.get('.dossier-rail')
  expect(rail.get('.dossier-name').text()).toBe('Maple')
  expect(rail.text()).toContain('全栈工程师 · AI Agent')
  expect(rail.text()).toContain('可沟通全栈工程师 / AI 应用岗位')
  expect(rail.text()).not.toContain('可沟通全栈前端 / AI 应用岗位')
  expect(rail.text()).toContain(
    '希望通过博客里的真实代码、架构复盘与线上可体验产品，替代空洞的自我介绍。',
  )
  expect(rail.text()).not.toContain('打印 / 导出简历 PDF')
  expect(rail.text()).not.toContain('一键复制邮箱')
  expect(rail.text()).not.toContain('在线 SVG')
  expect(rail.find('a[href="https://svg.vorkweb.cn/"]').exists()).toBe(false)
  expect(rail.find('a[href^="mailto:"]').exists()).toBe(false)
  expect(rail.get('a[href="https://github.com/skyiimaple"]').attributes('title')).toBe('GitHub')
  expect(rail.get('a[href="https://tools.vorkweb.cn/"]').attributes('title')).toBe('工具箱')
  expect(rail.find('.dossier-card-hit').exists()).toBe(false)
  expect(rail.find('.dossier-card-linked').exists()).toBe(false)
})
