import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/common'
import { Marked } from 'marked'
import { parse } from 'yaml'
import type {
  AdjacentPostRef,
  BlogContentType,
  BlogPostSource,
  BlogPostStatus,
} from '@/api/blog-types'
import { rewriteLibraryHtml } from '@/utils/library-links'

export interface BlogPost {
  id: number
  slug: string
  title: string
  date: string
  category: string
  tags: string[]
  summary: string
  body: string
  author: string
  status: BlogPostStatus
  source: BlogPostSource
  sourceUrls: string[]
  contentType: BlogContentType
  featured: boolean
  viewCount?: number
  likeCount?: number
  commentCount?: number
  liked?: boolean
  prev?: AdjacentPostRef | null
  next?: AdjacentPostRef | null
}

export function formatPostDateTime(value: string): string {
  if (!value) return ''
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value)
  if (match) return `${match[1]} ${match[2]}`
  return value.slice(0, 16)
}

export function formatArchiveDateTime(value: string): string {
  if (!value) return ''
  const match = /^\d{4}-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(value)
  if (match) return `${match[1]}.${match[2]} ${match[3]}`
  return value.slice(5, 10).replace('-', '.')
}

export type RenderedSegment = { kind: 'html'; html: string } | { kind: 'svg'; code: string }

export interface RenderedPost {
  headings: { id: string; text: string; level: number }[]
  html: string
  segments: RenderedSegment[]
}

export function parsePost(slug: string, source: string): BlogPost {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source)
  if (!match) throw new Error(`文章 ${slug} 缺少元数据`)
  const data = parse(match[1]) as Record<string, unknown>
  for (const field of ['title', 'date', 'category', 'summary']) {
    if (typeof data?.[field] !== 'string' || !(data[field] as string).trim())
      throw new Error(`文章 ${slug} 的 ${field} 无效`)
  }
  const date = data.date as string
  const normalized = date.length === 10 ? `${date} 00:00:00` : date
  const instant = Date.parse(`${normalized.replace(' ', 'T')}Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/.test(date) ||
    !Number.isFinite(instant) ||
    new Date(instant).toISOString().slice(0, 19).replace('T', ' ') !== normalized
  )
    throw new Error(`文章 ${slug} 的日期无效`)
  if (!Array.isArray(data.tags) || !data.tags.every((tag) => typeof tag === 'string'))
    throw new Error(`文章 ${slug} 的标签无效`)
  return {
    slug,
    title: data.title as string,
    date: normalized,
    category: data.category as string,
    summary: data.summary as string,
    tags: data.tags as string[],
    body: match[2],
    author: 'Maple',
    id: 0,
    status: 'PUBLISHED',
    source: 'MANUAL',
    sourceUrls: [],
    contentType: 'DEEP_DIVE',
    featured: false,
  }
}

export function filterPosts(posts: BlogPost[], query: string, category: string, tag: string) {
  const needle = query.trim().toLocaleLowerCase()
  return posts.filter(
    (post) =>
      (category === '全部' || post.category === category) &&
      (tag === '全部' || post.tags.includes(tag)) &&
      [post.title, post.summary, post.body, ...post.tags]
        .join(' ')
        .toLocaleLowerCase()
        .includes(needle),
  )
}

const SVG_DIRECTIVE_RE = /^\s*::motion-svg\[([a-z0-9][a-z0-9_-]{1,63})\]\s*$/
const FENCE_RE = /^\s*(```|~~~)/

function splitSvgDirectives(
  body: string,
): ({ kind: 'md'; md: string } | { kind: 'svg'; code: string })[] {
  const lines = body.split(/\r?\n/)
  const rawChunks: ({ kind: 'md'; md: string } | { kind: 'svg'; code: string })[] = []
  let buffer: string[] = []
  let inFence = false

  function flush() {
    const md = buffer.join('\n').trim()
    buffer = []
    if (md) rawChunks.push({ kind: 'md', md })
  }

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence
      buffer.push(line)
      continue
    }
    if (!inFence) {
      const m = SVG_DIRECTIVE_RE.exec(line)
      if (m?.[1]) {
        flush()
        rawChunks.push({ kind: 'svg', code: m[1] })
        continue
      }
    }
    buffer.push(line)
  }
  flush()
  return rawChunks
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function renderPost(body: string): RenderedPost {
  const headings: { id: string; text: string; level: number }[] = []
  const markdown = new Marked()
  markdown.use({
    renderer: {
      heading({ tokens, depth }) {
        const id = `section-${headings.length + 1}`
        const text = this.parser.parseInline(tokens)
        headings.push({ id, text: DOMPurify.sanitize(text, { ALLOWED_TAGS: [] }), level: depth })
        return `<h${depth} id="${id}">${text}</h${depth}>`
      },
      code({ text, lang }) {
        const language = lang?.split(/\s/)[0] || 'text'
        const highlighted =
          language && hljs.getLanguage(language)
            ? hljs.highlight(text, { language }).value
            : text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        const encoded = encodeURIComponent(text)
        return `<div class="code-block-wrap"><div class="code-block-head"><span class="code-block-lang">${escapeAttr(language)}</span><span class="code-block-copy" role="button" tabindex="0" data-copy-code="${encoded}">复制</span></div><pre><code class="hljs">${highlighted}</code></pre></div>`
      },
    },
  })

  function renderMdChunk(chunk: string): string {
    const sanitized = DOMPurify.sanitize(markdown.parse(chunk, { async: false }), {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['data-copy-code', 'tabindex'],
    })
    const doc = new DOMParser().parseFromString(sanitized, 'text/html')
    for (const image of doc.querySelectorAll('img[src]')) {
      const source = image.getAttribute('src')!
      if (source.startsWith('/') && !source.startsWith('//') && !source.startsWith('/api/')) {
        image.setAttribute('src', `${import.meta.env.BASE_URL}${source.slice(1)}`)
      }
    }
    return rewriteLibraryHtml(doc.body.innerHTML)
  }

  const rawChunks = splitSvgDirectives(body)
  const segments: RenderedSegment[] = []
  const htmlParts: string[] = []

  for (const chunk of rawChunks) {
    if (chunk.kind === 'svg') {
      segments.push(chunk)
    } else {
      const html = renderMdChunk(chunk.md)
      segments.push({ kind: 'html', html })
      htmlParts.push(html)
    }
  }

  return {
    headings,
    html: htmlParts.join('\n'),
    segments,
  }
}
