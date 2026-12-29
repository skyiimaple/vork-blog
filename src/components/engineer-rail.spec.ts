import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import * as blogCmsApi from '@/api/blog-cms'
import { siteConfig } from '@/config'
import EngineerRail from './engineer-rail.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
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
  expect(rail.find('.dossier-connect-trigger').exists()).toBe(false)
  expect(rail.find('.dossier-card-face--back').exists()).toBe(false)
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

it('renders custom avatar, QR codes, preview modal, and falls back on avatar error', async () => {
  vi.spyOn(blogCmsApi, 'fetchBlogProfile').mockResolvedValue({
    author: 'Maple',
    role: '全栈工程师 · AI Agent',
    email: 'skyiimaple@gmail.com',
    bio: '专注 TypeScript 工程架构。',
    aboutIntro: '工程介绍',
    aboutStatus: '正在打磨 vork 生态',
    aboutTagline: '喜欢把复杂工程做成顺手、克制的工具。',
    nowUpdatedAt: '2026-12',
    nowItems: [],
    principles: [],
    ecosystemItems: [],
    offlineTags: [],
    offlineNote: '',
    avatarUrl: '/api/v1/files/10/content',
    miniappQrUrl: '/api/v1/files/11/content',
    miniappQrLabel: 'PickOne 小程序',
    wechatQrUrl: 'https://cdn.vorkweb.cn/wechat-qr.png',
    wechatQrLabel: 'Maple 公众号',
    metrics: [{ value: '139+', label: 'vork-ui SVG' }],
    techStackGroups: [],
    capabilityMatrix: [],
    engineeringTimeline: [],
    githubUrl: 'https://github.com/skyiimaple',
    toolboxUrl: 'https://tools.vorkweb.cn/',
    svgUrl: 'https://svg.vorkweb.cn/',
    uiUrl: 'https://ui.vorkweb.cn/',
  })

  const { rail, router } = await mountRail()

  const avatar = rail.get('.dossier-avatar')
  expect(avatar.attributes('src')).toBe('/api/v1/files/10/content')

  const flipper = rail.get('.dossier-card-flipper')
  expect(flipper.classes()).not.toContain('is-flipped')

  const trigger = rail.get('.dossier-connect-trigger')
  expect(trigger.text()).toContain('认识一下 · 关注博主')
  expect(trigger.text()).toContain('PickOne 小程序 · Maple 公众号')
  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(rail.get('.dossier-card-face--back').attributes('aria-hidden')).toBe('true')

  await trigger.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/')
  expect(flipper.classes()).toContain('is-flipped')
  expect(trigger.attributes('aria-expanded')).toBe('true')
  expect(rail.get('.dossier-card-face--back').attributes('aria-hidden')).toBeUndefined()

  const qrButtons = rail.findAll('.dossier-qr-item')
  expect(qrButtons).toHaveLength(2)
  expect(qrButtons[0]!.text()).toContain('PickOne 小程序')
  expect(qrButtons[0]!.get('img').attributes('src')).toBe('/api/v1/files/11/content')
  expect(qrButtons[1]!.text()).toContain('Maple 公众号')
  expect(qrButtons[1]!.get('img').attributes('src')).toBe('https://cdn.vorkweb.cn/wechat-qr.png')

  await qrButtons[0]!.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/')
  const dialog = document.body.querySelector('[role="dialog"]')
  expect(dialog).not.toBeNull()
  expect(dialog?.textContent).toContain('PickOne 小程序')
  expect(dialog?.querySelector('img')?.getAttribute('src')).toBe('/api/v1/files/11/content')

  const closeBtn = dialog?.querySelector('.dossier-qr-close') as HTMLButtonElement | null
  expect(closeBtn).not.toBeNull()
  closeBtn?.click()
  await flushPromises()
  expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  expect(flipper.classes()).toContain('is-flipped')

  await qrButtons[1]!.trigger('click')
  await flushPromises()
  expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await flushPromises()
  expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  expect(flipper.classes()).toContain('is-flipped')

  await rail.get('.dossier-flip-back').trigger('click')
  await flushPromises()
  expect(flipper.classes()).not.toContain('is-flipped')
  expect(router.currentRoute.value.path).toBe('/')

  await trigger.trigger('click')
  await flushPromises()
  expect(flipper.classes()).toContain('is-flipped')
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await flushPromises()
  expect(flipper.classes()).not.toContain('is-flipped')

  await avatar.trigger('error')
  await flushPromises()
  expect(rail.get('.dossier-avatar').attributes('src')).toBe(siteConfig.mark)
})
