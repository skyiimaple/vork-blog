import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import Library from './library.vue'
import LibraryFile from './library-file.vue'

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({
      success: status < 400,
      message: status === 404 ? '文件不存在' : '资料库暂时不可用',
      data,
    }),
  }
}

async function open(path: string, component: typeof Library | typeof LibraryFile) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/library', component: Library },
      { path: '/library/files/:id', component: LibraryFile },
      { path: '/library/p/:pathMatch(.*)*', component: LibraryFile },
      { path: '/learn', component: Library },
    ],
  })
  await router.push(path)
  wrapper = mount(component, { attachTo: document.body, global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

it('lists public files grouped by folder', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/files/groups'))
        return jsonResponse([{ folder: 'learning', count: 1 }])
      return jsonResponse({
        list: [
          {
            id: 1,
            name: 'roadmap.svg',
            relativePath: 'learning/agent-route/diagrams/roadmap.svg',
            mimeType: 'image/svg+xml',
            extension: 'svg',
            sizeBytes: 2048,
            visibility: 'PUBLIC',
            folder: 'learning',
            createdAt: '',
            updatedAt: '',
            contentPath: '/api/v1/files/1/content',
            libraryPath: '/api/v1/library/learning/agent-route/diagrams/roadmap.svg',
          },
        ],
        pageIndex: 1,
        pageSize: 20,
        total: 1,
      })
    }),
  )
  const page = await open('/library', Library)
  await vi.waitFor(() => expect(page.text()).toContain('roadmap.svg'))
  expect(page.text()).toContain('learning')
  expect(
    page.get('a[href="/library/p/learning/agent-route/diagrams/roadmap.svg"]').attributes('href'),
  ).toBe('/library/p/learning/agent-route/diagrams/roadmap.svg')
})

it('shows an empty state when the library has no public files', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/files/groups')) return jsonResponse([])
      return jsonResponse({ list: [], pageIndex: 1, pageSize: 20, total: 0 })
    }),
  )
  const page = await open('/library', Library)
  await vi.waitFor(() => expect(page.text()).toContain('当前没有可公开阅读的文件'))
})

it('shows a not-found state for hidden or missing files', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      clone() {
        return this
      },
      json: async () => ({ message: '文件不存在' }),
      text: async () => '',
    }),
  )
  const page = await open('/library/p/learning/missing.md', LibraryFile)
  await vi.waitFor(() => expect(page.text()).toContain('这条小路，还没有记录'))
})
