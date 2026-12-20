import { expect, it } from 'vitest'
import { router } from './index'

it('resolves the Agent application guide to its dedicated Vue route', () => {
  const resolved = router.resolve('/learn/ai-agent-app-from-zero')

  expect(resolved.matched.at(-1)?.meta.title).toBe('AI Agent 应用开发')
})
