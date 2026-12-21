import { expect, it } from 'vitest'
import { router } from './index'
import { buildSearchEntries } from '../data/search'

it('resolves the Agent application guide to its dedicated Vue route', () => {
  const resolved = router.resolve('/learn/ai-agent-app-from-zero')

  expect(resolved.matched.at(-1)?.meta.title).toBe('AI Agent 应用开发')
})

it('resolves unknown paths to the not-found route', () => {
  const resolved = router.resolve('/this-route-does-not-exist')
  expect(resolved.matched.at(-1)?.meta.title).toBe('页面不存在')
  expect(resolved.matched.at(-1)?.meta.robots).toBe('noindex,follow')
})

it('does not publish the file library or the pages that only read stored files', () => {
  const removed = [
    '/library',
    '/library/p/learning/agent-route/overview.md',
    '/library/files/3',
    '/learning/agent-engineering/labs/step01.py',
    '/interview/ai-agent-application-guide.html',
    '/images/jev/start.png',
    '/assets/demo.zip',
    '/learn/docs/ai-agent-guide',
    '/learn/roadmap/overview',
    '/learn/engineering/getting-started',
  ]
  for (const path of removed) {
    expect(router.resolve(path).matched.at(-1)?.meta.title).toBe('页面不存在')
  }
  expect(router.resolve('/posts/agent-engineering-12-steps').matched.at(-1)?.path).toBe(
    '/posts/:slug',
  )
  const hrefs = buildSearchEntries([]).map((entry) => entry.href)
  expect(hrefs).not.toContain('/library')
  expect(
    hrefs.some(
      (href) =>
        href.startsWith('/learn/docs/') ||
        href.startsWith('/learn/roadmap/') ||
        href.startsWith('/learn/engineering/') ||
        href === '/posts/agent-engineering-12-steps',
    ),
  ).toBe(false)
})
