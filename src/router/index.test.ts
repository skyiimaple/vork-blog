import { expect, it } from 'vitest'
import { router } from './index'
import { buildSearchEntries } from '../data/search'

it('keeps the scroll position when only the listing query changes', () => {
  const behavior = router.options.scrollBehavior
  expect(behavior).toBeTypeOf('function')
  const to = router.resolve('/posts?category=开发记录') as Parameters<
    NonNullable<typeof behavior>
  >[0]
  const from = router.resolve('/posts') as Parameters<NonNullable<typeof behavior>>[1]
  expect(behavior!(to, from, null)).toBe(false)
})

it('resolves unknown paths to the not-found route', () => {
  const resolved = router.resolve('/this-route-does-not-exist')
  expect(resolved.matched.at(-1)?.meta.title).toBe('页面不存在')
  expect(resolved.matched.at(-1)?.meta.robots).toBe('noindex,follow')
})

it('does not publish the file library or the public learning section', () => {
  const removed = [
    '/library',
    '/library/p/learning/agent-route/overview.md',
    '/library/files/3',
    '/learning/agent-engineering/labs/step01.py',
    '/interview/ai-agent-application-guide.html',
    '/images/jev/start.png',
    '/assets/demo.zip',
    '/learn',
    '/learn/tools',
    '/learn/ai-agent-app-from-zero',
    '/learn/docs/ai-agent-guide',
    '/learn/roadmap/overview',
    '/learn/engineering/getting-started',
  ]
  for (const path of removed) {
    expect(router.resolve(path).matched.at(-1)?.meta.title).toBe('页面不存在')
  }
  expect(router.resolve('/collection').matched.at(-1)?.meta.title).toBe('开源书签')
  expect(router.resolve('/posts/agent-engineering-12-steps').matched.at(-1)?.path).toBe(
    '/posts/agent-engineering-12-steps',
  )
  const hrefs = buildSearchEntries([])
  expect(hrefs.some((entry) => entry.href.startsWith('/learn') || entry.href === '/library')).toBe(
    false,
  )
  expect(hrefs.some((entry) => entry.title === 'AI 编程工具观察' || entry.title === '资料库')).toBe(
    false,
  )
})
