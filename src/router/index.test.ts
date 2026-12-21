import { expect, it } from 'vitest'
import { router } from './index'

it('resolves the Agent application guide to its dedicated Vue route', () => {
  const resolved = router.resolve('/learn/ai-agent-app-from-zero')

  expect(resolved.matched.at(-1)?.meta.title).toBe('AI Agent 应用开发')
})

it('resolves unknown paths to the not-found route', () => {
  const resolved = router.resolve('/this-route-does-not-exist')
  expect(resolved.matched.at(-1)?.meta.title).toBe('页面不存在')
  expect(resolved.matched.at(-1)?.meta.robots).toBe('noindex,follow')
})

it('exposes the public library and keeps legacy learning file URLs', () => {
  expect(router.resolve('/library').matched.at(-1)?.meta.title).toBe('资料库')
  expect(
    router.resolve('/learning/agent-engineering/labs/step01.py').redirectedFrom,
  ).toBeUndefined()
  const redirected = router.resolve('/learning/agent-engineering/labs/step01.py')
  expect(redirected.matched.some((record) => record.redirect)).toBe(true)
})
