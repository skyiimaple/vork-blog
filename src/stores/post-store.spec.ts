import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
const fetchPosts = vi.hoisted(() => vi.fn())
vi.mock('@/api/posts', () => ({ fetchPublishedPosts: fetchPosts }))
import { usePostStore } from './post-store'
beforeEach(() => {
  setActivePinia(createPinia())
  fetchPosts.mockReset()
})
it('clears the error during retry, deduplicates loading, and recovers after success', async () => {
  fetchPosts.mockRejectedValueOnce(new Error('文章加载超时，请稍后重试。'))
  const store = usePostStore()
  await store.ensureLoaded()
  expect(store.error).toContain('超时')
  let resolve: (value: []) => void = () => {}
  fetchPosts.mockImplementationOnce(
    () =>
      new Promise<[]>((done) => {
        resolve = done
      }),
  )
  const retry = store.ensureLoaded()
  expect(store.error).toBe('')
  expect(store.loading).toBe(true)
  const duplicate = store.ensureLoaded()
  expect(fetchPosts).toHaveBeenCalledTimes(2)
  resolve([])
  await Promise.all([retry, duplicate])
  expect(store.ready).toBe(true)
  expect(store.loading).toBe(false)
  expect(store.error).toBe('')
})
