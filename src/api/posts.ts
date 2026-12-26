import { requestBlog, requestBlogWrite, toQuery, visitorHeaders } from './client'
import type { Page } from './response'
import {
  isContentType,
  isPostSource,
  type ApiPostDetail,
  type ApiPostSummary,
  type ArchiveYear,
  type BlogCategory,
  type BlogCommentItem,
  type PostListQuery,
} from './blog-types'
import type { BlogPost } from '@/utils/posts'

export type {
  ArchiveYear,
  BlogCategory,
  BlogCommentItem,
  BlogContentType,
  BlogPostSource,
  PostListQuery,
} from './blog-types'
export { PostNotFoundError } from './client'

export function formatShanghai(value: string): string {
  const normalized = value.includes('T') ? value : value.replace(' ', 'T').replace(/\+00$/, 'Z')
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(normalized))
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []
}

export function mapPost(
  post: Partial<ApiPostDetail> & Pick<ApiPostSummary, 'slug' | 'title' | 'summary' | 'category'>,
): BlogPost {
  const published = post.publishedAt ?? post.createdAt ?? ''
  return {
    id: Number(post.id) || 0,
    slug: post.slug,
    title: post.title,
    summary: post.summary,
    body: 'bodyMarkdown' in post && typeof post.bodyMarkdown === 'string' ? post.bodyMarkdown : '',
    category: post.category,
    tags: asStringArray(post.tags),
    date: published ? formatShanghai(published) : '',
    author: post.authorName ?? '',
    status: post.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
    source: isPostSource(post.source) ? post.source : 'MANUAL',
    sourceUrls: asStringArray(post.sourceUrls),
    contentType: isContentType(post.contentType) ? post.contentType : 'DEEP_DIVE',
    featured: Boolean(post.featured),
    viewCount: Number(post.viewCount) || 0,
    likeCount: Number(post.likeCount) || 0,
    commentCount: Number(post.commentCount) || 0,
    liked: Boolean(post.liked),
    prev: post.prev ?? null,
    next: post.next ?? null,
  }
}

export function normalizeListQuery(
  query: PostListQuery = {},
): Required<Pick<PostListQuery, 'pageIndex' | 'pageSize'>> & PostListQuery {
  const pageIndex = Math.max(1, Number(query.pageIndex) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 12))
  return { ...query, pageIndex, pageSize }
}

export async function fetchPosts(query: PostListQuery = {}): Promise<Page<BlogPost>> {
  const normalized = normalizeListQuery(query)
  const page = await requestBlog<Page<ApiPostSummary>>(`/api/v1/posts${toQuery(normalized)}`)
  if (!Array.isArray(page.list) || page.pageIndex !== normalized.pageIndex || page.pageSize <= 0) {
    throw new Error('列表分页响应无效')
  }
  return {
    list: page.list.map(mapPost),
    pageIndex: page.pageIndex,
    pageSize: page.pageSize,
    total: Number(page.total) || 0,
  }
}

export async function fetchPost(slug: string): Promise<BlogPost> {
  const detail = await requestBlog<ApiPostDetail>(
    `/api/v1/posts/${encodeURIComponent(slug)}`,
    '文章不存在',
    visitorHeaders(),
  )
  return mapPost(detail)
}

export async function fetchCategories(): Promise<BlogCategory[]> {
  const categories = await requestBlog<BlogCategory[]>('/api/v1/categories')
  return Array.isArray(categories) ? categories.filter((item) => item.enabled !== false) : []
}

export async function fetchArchiveYears(): Promise<ArchiveYear[]> {
  const years = await requestBlog<ArchiveYear[]>('/api/v1/posts/archive-years')
  return Array.isArray(years) ? years : []
}

export async function recordPostView(
  slug: string,
): Promise<{ viewCount: number; counted: boolean }> {
  return requestBlogWrite<{ viewCount: number; counted: boolean }>(
    'POST',
    `/api/v1/posts/${encodeURIComponent(slug)}/view`,
    undefined,
    visitorHeaders(),
  )
}

export async function togglePostLike(slug: string): Promise<{ liked: boolean; likeCount: number }> {
  return requestBlogWrite<{ liked: boolean; likeCount: number }>(
    'POST',
    `/api/v1/posts/${encodeURIComponent(slug)}/like`,
    undefined,
    visitorHeaders(),
  )
}

export async function fetchPostComments(
  slug: string,
  sort: 'latest' | 'hot' = 'latest',
): Promise<{ list: BlogCommentItem[]; total: number }> {
  return requestBlog<{ list: BlogCommentItem[]; total: number }>(
    `/api/v1/posts/${encodeURIComponent(slug)}/comments${toQuery({ sort })}`,
    undefined,
    visitorHeaders(),
  )
}

export async function submitPostComment(
  slug: string,
  payload: { author: string; content: string; parentId?: number; replyTo?: string },
): Promise<{ comment: BlogCommentItem; pending: boolean; commentCount: number }> {
  return requestBlogWrite<{ comment: BlogCommentItem; pending: boolean; commentCount: number }>(
    'POST',
    `/api/v1/posts/${encodeURIComponent(slug)}/comments`,
    payload,
    visitorHeaders(),
  )
}

export async function toggleCommentLike(
  slug: string,
  commentId: number,
): Promise<{ liked: boolean; likes: number }> {
  return requestBlogWrite<{ liked: boolean; likes: number }>(
    'POST',
    `/api/v1/posts/${encodeURIComponent(slug)}/comments/${commentId}/like`,
    undefined,
    visitorHeaders(),
  )
}
