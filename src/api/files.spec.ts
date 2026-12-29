import axios from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import {
  fetchLibraryText,
  FileNotFoundError,
  libraryUrl,
  resolveMediaUrl,
  sitePathToLibraryPath,
} from './files'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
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

it('uses VITE_ASSETS_BASE_URL when configured for libraryUrl', () => {
  vi.stubEnv('VITE_ASSETS_BASE_URL', 'https://image.vorkweb.cn/')
  expect(libraryUrl('images/jev/start.png')).toBe('https://image.vorkweb.cn/images/jev/start.png')
  expect(libraryUrl('images/演示 图.png')).toBe(
    'https://image.vorkweb.cn/images/%E6%BC%94%E7%A4%BA%20%E5%9B%BE.png',
  )
})

it('reads a public library file as text from the file API', async () => {
  const getMock = vi.spyOn(axios, 'get').mockResolvedValue({
    status: 200,
    data: '# 读懂 12 步',
  })

  await expect(fetchLibraryText('content/agent-engineering/interpretation.md')).resolves.toBe(
    '# 读懂 12 步',
  )
  expect(getMock).toHaveBeenCalledWith(
    '/api/v1/library/content/agent-engineering/interpretation.md',
    expect.objectContaining({ responseType: 'text', timeout: 15000 }),
  )
})

it('treats a missing library file as not found', async () => {
  vi.spyOn(axios, 'get').mockResolvedValue({
    status: 404,
    data: '',
  })

  await expect(fetchLibraryText('content/missing.md')).rejects.toBeInstanceOf(FileNotFoundError)
})

it('resolves safe media URLs and rejects unsafe schemes', () => {
  expect(resolveMediaUrl('')).toBe('')
  expect(resolveMediaUrl('https://cdn.vorkweb.cn/avatar.png')).toBe(
    'https://cdn.vorkweb.cn/avatar.png',
  )
  expect(resolveMediaUrl('/api/v1/files/12/content')).toBe('/api/v1/files/12/content')
  expect(resolveMediaUrl('/images/avatar.png')).toBe('/images/avatar.png')
  expect(resolveMediaUrl('//evil.example/a.png')).toBe('')
  expect(resolveMediaUrl('javascript:alert(1)')).toBe('')
})
