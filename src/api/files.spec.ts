import { afterEach, expect, it, vi } from 'vitest'
import { fetchLibraryText, FileNotFoundError, libraryUrl, sitePathToLibraryPath } from './files'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('maps former static image paths onto the file API', () => {
  expect(sitePathToLibraryPath('/images/jev/start.png')).toBe('images/jev/start.png')
  expect(sitePathToLibraryPath('/learning/agent-route/diagrams/roadmap.svg')).toBe(
    'learning/agent-route/diagrams/roadmap.svg',
  )
  expect(sitePathToLibraryPath('/posts/hello')).toBeUndefined()
  expect(sitePathToLibraryPath('https://example.com/images/a.png')).toBeUndefined()
  expect(libraryUrl('images/jev/start.png')).toContain('/api/v1/library/images/jev/start.png')
  expect(libraryUrl('interview/guide.html')).toContain('/api/v1/library/interview/guide.html')
})

it('reads a public library file as text from the file API', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => '# 读懂 12 步',
  })
  vi.stubGlobal('fetch', fetchMock)

  await expect(fetchLibraryText('content/agent-engineering/interpretation.md')).resolves.toBe(
    '# 读懂 12 步',
  )
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/v1/library/content/agent-engineering/interpretation.md',
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
})

it('treats a missing library file as not found', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => '',
    }),
  )

  await expect(fetchLibraryText('content/missing.md')).rejects.toBeInstanceOf(FileNotFoundError)
})
