import type { PostListQuery } from '@/api/posts'
import type { BlogPost } from '@/utils/posts'

export function matchesPostQuery(post: BlogPost, query: PostListQuery): boolean {
  if (query.category && post.category !== query.category) return false
  if (query.tag && !post.tags.includes(query.tag)) return false
  if (query.contentType && post.contentType !== query.contentType) return false
  if (query.featured === true && !post.featured) return false
  if (query.source && post.source !== query.source) return false
  if (query.q?.trim()) {
    const needle = query.q.trim().toLocaleLowerCase()
    const haystack = [post.title, post.summary, post.slug].join(' ').toLocaleLowerCase()
    if (!haystack.includes(needle)) return false
  }
  return true
}
