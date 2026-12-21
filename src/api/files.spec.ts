import { expect, it } from 'vitest'
import { libraryUrl, sitePathToLibraryPath } from './files'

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
