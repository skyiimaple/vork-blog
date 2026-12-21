import { describe, expect, it } from 'vitest'
import { parsePost, filterPosts, renderPost } from './posts'

const source =
  '---\ntitle: 第一篇\ndate: 2026-10-08\ncategory: 开发\ntags: [Vue]\nsummary: 欢迎\n---\n## 开始\n正文\n## 开始\n<script>alert(1)</script>'

describe('articles', () => {
  it('parses metadata and filters content, category and tags', () => {
    const post = parsePost('hello', source)
    expect(post.title).toBe('第一篇')
    expect(filterPosts([post], 'vue', '开发', 'Vue')).toEqual([post])
    expect(filterPosts([post], '正文', '全部', '全部')).toEqual([post])
    expect(filterPosts([post], '', '其他', '全部')).toEqual([])
  })

  it('removes executable HTML and makes repeated heading anchors unique', () => {
    const result = renderPost(parsePost('hello', source).body)
    expect(result.headings.map((h) => h.id)).toEqual(['section-1', 'section-2'])
    expect(result.html).not.toContain('<script')
    expect(renderPost('[bad](javascript:alert(1))').html).not.toContain('href="javascript:')
  })

  it('splits ::motion-svg[code] segments, keeps continuous heading IDs, and adds code copy metadata', () => {
    const md = [
      '## 第一节',
      '',
      '::motion-svg[arch-flow]',
      '',
      '## 第二节',
      '',
      '```ts',
      'const x = 1',
      '::motion-svg[inside-code]',
      '```',
    ].join('\n')
    const rendered = renderPost(md)
    expect(rendered.headings.map((h) => h.id)).toEqual(['section-1', 'section-2'])
    expect(rendered.segments.map((s) => s.kind)).toEqual(['html', 'svg', 'html'])
    expect(rendered.segments[1]).toEqual({ kind: 'svg', code: 'arch-flow' })
    expect(rendered.html).toContain('code-block-lang')
    expect(rendered.html).toContain('data-copy-code=')
  })

  it('rewrites inline images to the file API and leaves document links on the site', () => {
    const rendered = renderPost(
      '![路线](/learning/agent-route/diagrams/roadmap.svg)\n\n[打开](/learning/agent-route/diagrams/roadmap.html)\n\n![配图](/images/jev/start.png)',
    )
    expect(rendered.html).toContain('/api/v1/library/learning/agent-route/diagrams/roadmap.svg')
    expect(rendered.html).toContain('href="/learning/agent-route/diagrams/roadmap.html"')
    expect(rendered.html).toContain('/api/v1/library/images/jev/start.png')
    expect(rendered.html).not.toContain('/library/p/')
    expect(rendered.html).not.toContain('href="/library')
    expect(rendered.html).not.toContain('src="/learning/')
  })

  it('rejects missing metadata and impossible dates', () => {
    expect(() => parsePost('bad', 'text')).toThrow()
    expect(() => parsePost('bad', source.replace('2026-10-08', '2026-02-30'))).toThrow()
  })
})

it('accepts publication time to seconds and rejects invalid times', () => {
  const dated = source.replace('2026-10-08', '2026-10-08 17:09:27')
  expect(parsePost('timed', dated).date).toBe('2026-10-08 17:09:27')
  expect(() => parsePost('bad', source.replace('2026-10-08', '2026-10-08 25:09:27'))).toThrow()
})
