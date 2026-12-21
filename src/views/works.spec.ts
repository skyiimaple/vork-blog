import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it } from 'vitest'
import Works from './works.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
})

async function mountWorks() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/works', component: Works },
      { path: '/about', component: stub },
      { path: '/posts/agent-engineering-12-steps', component: stub },
    ],
  })
  await router.push('/works')
  await router.isReady()
  wrapper = mount(Works, {
    attachTo: document.body,
    global: { plugins: [router] },
  })
  await flushPromises()
  return { page: wrapper, router }
}

it('opens each work card from the whole card and keeps nested controls independent', async () => {
  const { page, router } = await mountWorks()

  const cards = page.findAll('.work-deep-card')
  expect(cards).toHaveLength(3)
  expect(page.text()).not.toContain('去看看')
  expect(page.find('.work-links-row').exists()).toBe(false)
  expect(page.find('.work-link-arrow').exists()).toBe(false)
  expect(page.findAll('.work-card-foot .tag-row')).toHaveLength(3)

  const vorkHit = page.get('a.work-card-hit[href="https://github.com/skyiimaple/vork-ui"]')
  expect(vorkHit.attributes('target')).toBe('_blank')
  expect(vorkHit.attributes('rel')).toBe('noreferrer')
  expect(vorkHit.attributes('aria-label')).toBe('打开 vork-ui 零依赖组件与动效图标库')

  const toolboxHit = page.get('a.work-card-hit[href="https://tools.vorkweb.cn/"]')
  expect(toolboxHit.attributes('target')).toBe('_blank')
  expect(toolboxHit.attributes('aria-label')).toBe('打开 Vork Toolbox & PickOne 跨端应用')

  const agentHit = page.get('a.work-card-hit[href="/posts/agent-engineering-12-steps"]')
  expect(agentHit.attributes('aria-label')).toBe('查看 Agent 工程师 · 12 步实战体系')

  const nested = document.createElement('button')
  nested.type = 'button'
  nested.className = 'work-nested-action'
  nested.textContent = '卡内操作'
  let nestedClicks = 0
  nested.addEventListener('click', (event) => {
    event.stopPropagation()
    nestedClicks += 1
  })
  cards[1]!.element.append(nested)
  nested.click()
  expect(nestedClicks).toBe(1)
  expect(router.currentRoute.value.path).toBe('/works')

  await agentHit.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/posts/agent-engineering-12-steps')
})

it('keeps work card links in the keyboard tab order', async () => {
  const { page } = await mountWorks()
  const hits = page.findAll('a.work-card-hit')
  expect(hits).toHaveLength(3)
  for (const hit of hits) {
    expect(hit.element.tagName).toBe('A')
    expect(hit.attributes('aria-label')).toBeTruthy()
    ;(hit.element as HTMLAnchorElement).focus()
    expect(document.activeElement).toBe(hit.element)
  }
})
