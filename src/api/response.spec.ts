import { expect, it } from 'vitest'
import type { Envelope } from './response'
import { collectPages, unwrap } from './response'

it('collects more than one page without losing articles', async () => {
  const list = await collectPages(async (pageIndex) => ({
    list: [pageIndex],
    pageIndex,
    pageSize: 1,
    total: 3,
  }))
  expect(list).toEqual([1, 2, 3])
})
it('rejects incomplete pagination instead of silently truncating', async () => {
  await expect(
    collectPages(async (pageIndex) => ({ list: [], pageIndex, pageSize: 100, total: 1 })),
  ).rejects.toThrow('不完整')
})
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
