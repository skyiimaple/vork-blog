import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import Learn from './learn.vue'
import LearningPath from './learning-path.vue'
import { buildSearchEntries } from '../data/search'
import { learningChapters } from '../data/learning-path'

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

function libraryMarkdown(url: string) {
  const path = String(url)
  if (path.includes('/library/content/agent-route/overview.md')) {
    return '# 总体学习路线\n\n## 阶段\n\n五个阶段。\n\n## 先修\n\n基础。\n\n## 成果\n\n可检查。\n\n## 下一步\n\n继续。'
  }
  if (path.includes('/library/content/agent-route/foundations.md')) {
    return '# 第一阶段\n\n## 档案\n\n原理与实验。'
  }
  if (path.includes('/library/content/agent-route/projects.md')) {
    return '# 项目\n\n![共享平台参考架构](/learning/agent-route/diagrams/platform-architecture.svg)\n\n[打开交互架构图](/learning/agent-route/diagrams/platform-architecture.html)'
  }
  if (path.includes('/library/content/agent-route/interviews.md')) {
    return '# 面试\n\n### 001. 示例\n\n**遇到的问题** 背景\n\n**出现原因** 原因\n\n**解决方法** 方法\n\n**验证方法** 验证'
  }
  return undefined
}

async function open(path: string, component: typeof Learn | typeof LearningPath) {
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
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/learn', component: Learn },
      { path: '/learn/roadmap/:chapter', component: LearningPath },
      { path: '/learn/:slug', component: Learn },
      { path: '/', component: Learn },
      { path: '/archives', component: Learn },
      { path: '/library', component: Learn },
      { path: '/library/p/:pathMatch(.*)*', component: Learn },
    ],
  })
  await router.push(path)
  wrapper = mount(component, { attachTo: document.body, global: { plugins: [router] } })
  await flushPromises()
  await vi.waitFor(() => expect(wrapper!.find('h1').exists()).toBe(true))
  return router
}

it('exposes a whole-card learning route and all five resources in global search', async () => {
  await open('/learn', Learn)
  expect(wrapper!.get('a[href="/learn/agent-roadmap"]').text()).toContain('Agent 学习路线')
  const entries = buildSearchEntries([])
  for (const chapter of learningChapters) {
    expect(entries.some((entry) => entry.href === `/learn/roadmap/${chapter.slug}`)).toBe(true)
  }
})

it('reads library content, navigates chapters and handles unknown documents', async () => {
  const router = await open('/learn/roadmap/overview', LearningPath)
  expect(wrapper!.get('h1').text()).toContain('总体学习路线')
  expect(wrapper!.findAll('.prose h2').length).toBeGreaterThan(3)
  await wrapper!.get('a[href="/learn/roadmap/foundations"]').trigger('click')
  await flushPromises()
  await vi.waitFor(() => expect(wrapper!.get('h1').text()).toContain('第一阶段'))
  await router.push('/learn/roadmap/missing')
  await flushPromises()
  await vi.waitFor(() => expect(wrapper!.text()).toContain('这条小路，还没有记录'))
})

it('rewrites learning diagram links to the public library API', async () => {
  await open('/learn/roadmap/projects', LearningPath)
  const image = wrapper!.get('.prose img')
  expect(image.attributes('src')).toContain(
    '/api/v1/library/learning/agent-route/diagrams/platform-architecture.svg',
  )
  expect(
    wrapper!
      .get('a[href="/library/p/learning/agent-route/diagrams/platform-architecture.html"]')
      .attributes('href'),
  ).toBe('/library/p/learning/agent-route/diagrams/platform-architecture.html')
})

it('renders interview cases from library markdown', async () => {
  await open('/learn/roadmap/interviews', LearningPath)
  const questions = wrapper!.findAll('.prose h3').filter((h) => /^\d{3}\./.test(h.text()))
  expect(questions).toHaveLength(1)
  for (const label of ['遇到的问题', '出现原因', '解决方法', '验证方法']) {
    expect(wrapper!.findAll('.prose strong').filter((el) => el.text() === label)).toHaveLength(1)
  }
})

it('resolves a chapter hash after its library Markdown has rendered', async () => {
  const targets: string[] = []
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value(this: Element) {
      targets.push(this.id)
    },
  })
  try {
    await open('/learn/roadmap/overview#section-2', LearningPath)
    await vi.waitFor(() => expect(targets).toContain('section-2'))
  } finally {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  }
})
