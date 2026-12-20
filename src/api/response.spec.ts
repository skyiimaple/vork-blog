import { expect, it } from 'vitest'
import type { Envelope } from './response'
import { unwrap } from './response'

it('unwraps success and preserves business failure message', () => {
  const result: Envelope<{ id: number }> = {
    success: true,
    message: '失败原因',
    code: 0,
    msgType: 'text',
    timestamp: '',
    data: { id: 1 },
  }
  expect(unwrap(result)).toEqual({ id: 1 })
  expect(() => unwrap({ ...result, success: false })).toThrow('失败原因')
})
