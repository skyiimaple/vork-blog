import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { existsSync } from 'node:fs'
import { fileURLToPath, URL as NodeURL } from 'node:url'
import Learn from './learn.vue'
import LearningPath from './learning-path.vue'
import { buildSearchEntries } from '../data/search'
import { learningChapters } from '../data/learning-path'

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => wrapper?.unmount())

async function open(path: string, component: typeof Learn | typeof LearningPath) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/learn', component: Learn },
      { path: '/learn/roadmap/:chapter', component: LearningPath },
      { path: '/learn/:slug', component: Learn },
      { path: '/', component: Learn },
      { path: '/archives', component: Learn },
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

it('reads local content, navigates chapters and handles unknown documents', async () => {
  const router = await open('/learn/roadmap/overview', LearningPath)
  expect(wrapper!.get('h1').text()).toContain('总体学习路线')
  expect(wrapper!.findAll('.prose h2').length).toBeGreaterThan(3)
  await wrapper!.get('a[href="/learn/roadmap/foundations"]').trigger('click')
  await flushPromises()
  await vi.waitFor(() => expect(wrapper!.get('h1').text()).toContain('基础与知识原理'))
  await router.push('/learn/roadmap/missing')
  await flushPromises()
  await vi.waitFor(() => expect(wrapper!.text()).toContain('这条小路，还没有记录'))
})

it('provides both diagrams for all nine projects and the two shared diagrams', async () => {
  await open('/learn/roadmap/projects', LearningPath)
  const images = wrapper!.findAll('.prose img')
  expect(images).toHaveLength(20)
  for (const image of images) {
    const source = image.attributes('src') ?? ''
    expect(source).toMatch(/^\/learning\/agent-route\/diagrams\/.+\.svg$/)
    expect(
      existsSync(fileURLToPath(new NodeURL(`../../public${source}`, import.meta.url))),
      source,
    ).toBe(true)
    expect(
      existsSync(
        fileURLToPath(
          new NodeURL(`../../public${source.replace(/\.svg$/, '.html')}`, import.meta.url),
        ),
      ),
    ).toBe(true)
  }
})

it('renders exactly 100 distinct problem-cause-solution interview cases', async () => {
  await open('/learn/roadmap/interviews', LearningPath)
  const questions = wrapper!.findAll('.prose h3').filter((h) => /^\d{3}\./.test(h.text()))
  expect(questions).toHaveLength(100)
  expect(new Set(questions.map((h) => h.text())).size).toBe(100)
  for (const label of ['遇到的问题', '出现原因', '解决方法', '验证方法']) {
    expect(wrapper!.findAll('.prose strong').filter((el) => el.text() === label)).toHaveLength(100)
  }
})

it('resolves a chapter hash after its lazy Markdown has rendered', async () => {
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
