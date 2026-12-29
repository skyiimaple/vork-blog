import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import * as blogCmsApi from '@/api/blog-cms'
import About from './about.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function mountAbout() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/about', component: About },
      { path: '/works', component: stub },
    ],
  })
  await router.push('/about')
  await router.isReady()
  wrapper = mount(About, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return wrapper
}

it('renders the Bento maker layout without the right-side dossier rail', async () => {
  const page = await mountAbout()

  expect(page.find('.page-shell').exists()).toBe(true)
  expect(page.find('.about-bento-grid').exists()).toBe(true)
  expect(page.find('.dossier-rail').exists()).toBe(false)
  expect(page.text()).toContain('NOW · 最近在折腾')
  expect(page.text()).toContain('我的工程观')
  expect(page.text()).toContain('正在维护的角落')
  expect(page.text()).toContain('走过的节点')
  expect(page.text()).toContain('代码之外')
  expect(page.text()).not.toContain('12 步实战体系')
  expect(page.find('.dossier-connect-trigger').exists()).toBe(false)
})

it('copies email and flips the offline card to show QR codes and modal', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  vi.spyOn(blogCmsApi, 'fetchBlogProfile').mockResolvedValue({
    author: 'Maple',
    role: '全栈工程师 · AI Agent',
    email: 'skyiimaple@gmail.com',
    bio: '专注 TypeScript 工程架构。',
    aboutIntro: '打造顺手且克制的工具生态。',
    aboutStatus: '正在打磨 vork 生态',
    aboutTagline: '喜欢把复杂工程做成顺手、克制的工具。',
    nowUpdatedAt: '2026-12',
    nowItems: ['迭代 vork-ui'],
    principles: [{ title: '零依赖优先', description: '保持清晰边界。' }],
    ecosystemItems: [
      {
        name: 'vork-ui',
        tag: '30+ 组件',
        description: '零依赖组件库',
        url: 'https://ui.vorkweb.cn/',
      },
    ],
    offlineTags: ['手冲咖啡'],
    offlineNote: '欢迎随时来聊。',
    avatarUrl: '/api/v1/files/10/content',
    miniappQrUrl: '/api/v1/files/11/content',
    miniappQrLabel: 'PickOne 小程序',
    wechatQrUrl: 'https://cdn.vorkweb.cn/wechat-qr.png',
    wechatQrLabel: 'Maple 公众号',
    metrics: [],
    techStackGroups: [],
    capabilityMatrix: [],
    engineeringTimeline: [{ period: '2026', title: 'vork-ui', description: '公开发布' }],
    githubUrl: 'https://github.com/skyiimaple',
    toolboxUrl: 'https://tools.vorkweb.cn/',
    svgUrl: 'https://svg.vorkweb.cn/',
    uiUrl: 'https://ui.vorkweb.cn/',
  })

  const page = await mountAbout()

  await page.get('.about-primary-btn').trigger('click')
  await flushPromises()
  expect(writeText).toHaveBeenCalledWith('skyiimaple@gmail.com')

  const flipper = page.get('.about-flip-inner')
  expect(flipper.classes()).not.toContain('is-flipped')

  await page.get('.dossier-connect-trigger').trigger('click')
  await flushPromises()
  expect(flipper.classes()).toContain('is-flipped')

  const qrButtons = page.findAll('.dossier-qr-item')
  expect(qrButtons).toHaveLength(2)
  await qrButtons[0]!.trigger('click')
  await flushPromises()
  expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await flushPromises()
  expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  expect(flipper.classes()).toContain('is-flipped')

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await flushPromises()
  expect(flipper.classes()).not.toContain('is-flipped')
})
