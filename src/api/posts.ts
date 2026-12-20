import { collectPages, unwrap, type Envelope, type Page } from './response'
import type { BlogPost } from '@/utils/posts'

export interface ApiPost {
  slug: string
  title: string
  summary: string
  bodyMarkdown: string
  category: string
  tags: string[]
  publishedAt: string | null
  createdAt: string
  authorName: string
}

export function formatShanghai(value: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export function mapPost(post: ApiPost): BlogPost {
  return {
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    body: post.bodyMarkdown,
    category: post.category,
    tags: post.tags,
    date: formatShanghai(post.publishedAt ?? post.createdAt),
    author: post.authorName,
  }
}

export async function fetchPublishedPosts(): Promise<BlogPost[]> {
  const base = (import.meta.env.VITE_BLOG_API_BASE ?? '').replace(/\/$/, '')
  const posts = await collectPages<ApiPost>(async (pageIndex, pageSize) => {
    const path = `/api/v1/posts?pageIndex=${pageIndex}&pageSize=${pageSize}`
    // The same-origin gateway serves the same API when the API subdomain is unreachable.
    const targets =
      base && base !== window.location.origin ? [`${base}${path}`, path] : [`${base}${path}`]
    let response: Response | undefined
    for (const [index, target] of targets.entries()) {
      try {
        response = await fetch(target, { signal: AbortSignal.timeout(8000) })
        break
      } catch (reason) {
        if (index < targets.length - 1) continue
        const name = reason && typeof reason === 'object' && 'name' in reason ? reason.name : ''
        if (name === 'TimeoutError') throw new Error('文章加载超时，请稍后重试。')
        if (name === 'AbortError') throw new Error('文章加载已取消，请重试。')
        throw new Error('暂时无法连接文章服务，请检查网络后重试。')
      }
    }
    if (!response) throw new Error('暂时无法连接文章服务，请稍后重试。')
    const result = (await response.json()) as Envelope<Page<ApiPost>>
    if (!response.ok) throw new Error(result.message || '文章暂时加载不到。博客接口返回了错误。')
    return unwrap(result)
  })
  return posts.map(mapPost)
}
