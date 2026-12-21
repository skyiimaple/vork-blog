import { afterEach, expect, it, vi } from 'vitest'
import {
  fetchFile,
  fetchFileGroups,
  fetchFiles,
  fetchLibraryText,
  fileKind,
  libraryUrl,
  sitePathToLibraryPath,
} from './files'
import { FileNotFoundError } from './client'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const publicFile = {
  id: 3,
  name: 'overview.md',
  relativePath: 'content/agent-route/overview.md',
  mimeType: 'text/markdown',
  extension: 'md',
  sizeBytes: 12,
  visibility: 'PUBLIC' as const,
  folder: 'content',
  createdAt: '2026-10-08T00:00:00.000Z',
  updatedAt: '2026-10-08T00:00:00.000Z',
  contentPath: '/api/v1/files/3/content',
  libraryPath: '/api/v1/library/content/agent-route/overview.md',
}

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({
      success: status < 400,
      message: status === 404 ? '文件不存在' : '',
      data,
    }),
  }
}

it('lists only public files from the paged library API', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  const fetch = vi.fn().mockResolvedValue(
    jsonResponse({
      list: [publicFile, { ...publicFile, id: 9, visibility: 'HIDDEN' }],
      pageIndex: 1,
      pageSize: 20,
      total: 1,
    }),
  )
  vi.stubGlobal('fetch', fetch)
  const page = await fetchFiles({ folder: 'content', q: 'overview' })
  expect(page.list).toHaveLength(1)
  expect(String(fetch.mock.calls[0]?.[0])).toContain('/api/v1/files?')
  expect(String(fetch.mock.calls[0]?.[0])).toContain('folder=content')
})

it('treats a missing library list endpoint as an API failure', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(null, 404)))
  await expect(fetchFiles()).rejects.toThrow('资料库暂时加载不到')
})

it('reads groups and treats hidden files as missing', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([{ folder: 'learning', count: 4 }]))
      .mockResolvedValueOnce(jsonResponse(null, 404)),
  )
  await expect(fetchFileGroups()).resolves.toEqual([{ folder: 'learning', count: 4 }])
  await expect(fetchFile(99)).rejects.toBeInstanceOf(FileNotFoundError)
})

it('treats an unpublished library route as an API failure rather than a missing file', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      clone() {
        return this
      },
      json: async () => ({ message: 'Cannot GET /api/v1/library/content/agent-route/overview.md' }),
      text: async () => '',
    }),
  )
  await expect(fetchLibraryText('content/agent-route/overview.md')).rejects.toThrow(
    '请确认文件库接口已发布',
  )
})

it('reads library markdown as raw text and maps site paths', async () => {
  vi.stubEnv('VITE_BLOG_API_BASE', '')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => '# 路线',
    }),
  )
  await expect(fetchLibraryText('content/agent-route/overview.md')).resolves.toBe('# 路线')
  expect(sitePathToLibraryPath('/learning/agent-route/diagrams/roadmap.svg')).toBe(
    'learning/agent-route/diagrams/roadmap.svg',
  )
  expect(libraryUrl('interview/ai-agent-application-guide.html')).toContain(
    '/api/v1/library/interview/ai-agent-application-guide.html',
  )
  expect(fileKind('pdf')).toBe('pdf')
  expect(fileKind('html')).toBe('html')
  expect(fileKind('md')).toBe('markdown')
})
