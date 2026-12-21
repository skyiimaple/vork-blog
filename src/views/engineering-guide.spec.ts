import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { RouterView } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { router } from '../router'
import { buildSearchEntries } from '../data/search'

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

function libraryMarkdown(url: string) {
  const path = String(url)
  if (path.includes('/library/content/agent-engineering/getting-started.md')) {
    return '# 开始之前\n\n## 环境\n\n[下载完整练习工程 ZIP](/learning/agent-engineering/agent-engineering-labs.zip)\n\n## 约定\n\n本地实验。'
  }
  if (path.includes('/library/content/agent-engineering/01-state-machine.md')) {
    return '# 01 · 架构和状态机\n\n## 状态\n\n把任务拆成状态。'
  }
  if (path.includes('/library/content/agent-engineering/interpretation.md')) {
    return '# 读懂 Agent 工程师 12 步学习路线\n\n## 路线\n\n[开始练习](/learn/engineering/getting-started)'
  }
  return undefined
}

async function open(path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (url: string) => {
      const body = libraryMarkdown(String(url))
      if (!body)
        return {
          ok: false,
          status: 404,
          clone() {
            return this
          },
          json: async () => ({ message: '文件不存在' }),
          text: async () => '',
        }
      return { ok: true, status: 200, text: async () => body }
    }),
  )
  await router.push(path)
  wrapper = mount(RouterView, { attachTo: document.body, global: { plugins: [pinia, router] } })
  await flushPromises()
  return wrapper
}

it('offers the engineering course as a whole-card link and indexes its individual lessons', async () => {
  const page = await open('/learn')
  expect(page.find('a[href="/learn/agent-engineering"]').exists()).toBe(true)
  const roadmapIcon = page.get('a[href="/learn/agent-roadmap"]').find('svg')
  const engineeringIcon = page.get('a[href="/learn/agent-engineering"]').find('svg')
  expect(roadmapIcon.exists() && engineeringIcon.exists()).toBe(true)
  expect(roadmapIcon.html()).not.toBe(engineeringIcon.html())
  const entries = buildSearchEntries([])
  expect(entries.some((entry) => entry.href === '/learn/engineering/10-evaluation')).toBe(true)
  expect(entries.some((entry) => entry.href === '/posts/agent-engineering-12-steps')).toBe(true)
  expect(entries.some((entry) => entry.href === '/library')).toBe(true)
})

it('gives each engineering resource a distinct decorative icon without changing its destination', async () => {
  const page = await open('/learn/agent-engineering')
  const icons = page.findAll('.resource-icon svg')
  expect(icons).toHaveLength(16)
  expect(new Set(icons.map((icon) => icon.html())).size).toBe(16)
  expect(page.get('a[href="/learn/engineering/08-approval"]').text()).toContain('人工审批')
  expect(icons.every((icon) => icon.attributes('aria-hidden') === 'true')).toBe(true)
})

it('reads the course from the file library API, navigates lessons and shows unknown-document feedback', async () => {
  const page = await open('/learn/engineering/getting-started')
  await vi.waitFor(() => expect(page.find('h1').text()).toContain('开始之前'))
  expect(fetch).toHaveBeenCalled()
  expect(
    page
      .find('a[href="/library/p/learning/agent-engineering/agent-engineering-labs.zip"]')
      .exists(),
  ).toBe(true)
  const trigger = page.get('[role="combobox"][aria-label="选择学习章节"]')
  expect(trigger.element.tagName).toBe('BUTTON')
  await trigger.trigger('keydown', { key: 'ArrowDown', code: 'ArrowDown' })
  await flushPromises()
  await vi.waitFor(() => expect(document.querySelector('[role="option"]')).not.toBeNull())
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((item) =>
    item.textContent?.includes('01 · 架构和状态机'),
  )
  expect(option).toBeDefined()
  option!.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }),
  )
  await flushPromises()
  await vi.waitFor(() => expect(page.find('h1').text()).toContain('架构和状态机'))
  expect(page.findAll('h1')).toHaveLength(1)
  await router.push('/learn/engineering/missing')
  await flushPromises()
  await vi.waitFor(() => expect(page.text()).toContain('这条小路，还没有记录'))
})

it('expands and collapses the mobile outline using the shared component', async () => {
  const page = await open('/learn/engineering/getting-started')
  await vi.waitFor(() => expect(page.find('h1').text()).toContain('开始之前'))
  expect(page.find('details').exists()).toBe(false)
  const toggle = page.get('button[aria-label="展开本篇目录"]')
  expect(toggle.attributes('aria-expanded')).toBe('false')
  await toggle.trigger('click')
  expect(page.get('button[aria-label="收起本篇目录"]').attributes('aria-expanded')).toBe('true')
  expect(page.findAll('.mobile-toc a').length).toBeGreaterThan(0)
  await page.get('button[aria-label="收起本篇目录"]').trigger('click')
  expect(page.get('button[aria-label="展开本篇目录"]').attributes('aria-expanded')).toBe('false')
})

it('opens the interpretation at an article URL from the file library', async () => {
  const page = await open('/posts/agent-engineering-12-steps')
  await vi.waitFor(() => expect(page.find('h1').text()).toContain('12 步'))
  expect(page.find('a[href="/learn/engineering/getting-started"]').exists()).toBe(true)
  expect(fetch).toHaveBeenCalled()
})
