import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it } from 'vitest'
import Guide from './ai-agent-application-guide.vue'

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => wrapper?.unmount())

it('teaches the full Agent application lifecycle with a grounded example and reliability checks', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Guide },
      { path: '/learn', component: Guide },
      { path: '/learn/ai-agent-app-from-zero', component: Guide },
    ],
  })
  await router.push('/learn/ai-agent-app-from-zero')
  wrapper = mount(Guide, { global: { plugins: [router] } })
  await flushPromises()

  const article = wrapper.get('.agent-guide__prose')
  for (const heading of [
    '先判断是否需要 Agent',
    '知识库资料如何进入模型',
    '跟着一条周报任务走一遍',
    '工具协议与执行循环',
    '用具体任务验收，而不是只看回答像不像',
  ]) {
    expect(article.text()).toContain(heading)
  }
  expect(article.text()).toContain('错误也要有稳定代码')
  expect(article.text()).toContain('只有业务工具返回可核实的成功回执')
  expect(wrapper.findAll('.agent-guide__code')).toHaveLength(2)
  expect(wrapper.get('.agent-guide__code').text()).toContain('"tool": "search_notes"')
  expect(wrapper.findAll('.agent-guide__code')[1].text()).toContain('"retryable": false')
  expect(wrapper.findAll('.agent-guide__table').length).toBeGreaterThanOrEqual(3)
  for (const link of wrapper.findAll('.agent-guide__mobile-toc a')) {
    const href = link.attributes('href')
    expect(href).toBeDefined()
    if (href) expect(wrapper.find(href).exists()).toBe(true)
  }
})
