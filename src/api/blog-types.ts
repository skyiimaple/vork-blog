export type BlogPostStatus = 'DRAFT' | 'PUBLISHED'
export type BlogPostSource = 'MANUAL' | 'AI'
export type BlogContentType = 'DEEP_DIVE' | 'AI_BRIEF' | 'WEEKLY_DIGEST'

export interface AdjacentPostRef {
  slug: string
  title: string
  publishedAt: string | null
  category: string
}

export interface ApiPostSummary {
  id: number
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  status: BlogPostStatus
  publishedAt: string | null
  createdAt: string | null
  updatedAt: string | null
  authorName: string
  source: BlogPostSource
  sourceUrls: string[]
  contentType: BlogContentType
  featured: boolean
  viewCount?: number
  likeCount?: number
  commentCount?: number
  /** Present on older list payloads; ignored by list views. */
  bodyMarkdown?: string
}

export interface ApiPostDetail extends ApiPostSummary {
  bodyMarkdown: string
  liked?: boolean
  prev?: AdjacentPostRef | null
  next?: AdjacentPostRef | null
}

export interface ArchiveYear {
  year: number
  count: number
  draftCount?: number
  hidden?: boolean
}

export interface BlogCommentItem {
  id: number
  postId: number
  parentId: number | null
  replyTo?: string
  author: string
  role?: string
  content: string
  status: 'VISIBLE' | 'PENDING' | 'HIDDEN'
  likes: number
  liked: boolean
  createdAt: string
  replies?: BlogCommentItem[]
}

export interface BlogCategory {
  id: number
  name: string
  slug: string
  description: string | null
  sortOrder: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export interface PostListQuery {
  pageIndex?: number
  pageSize?: number
  category?: string
  tag?: string
  contentType?: BlogContentType
  featured?: boolean
  q?: string
  from?: string
  to?: string
  source?: BlogPostSource
}

export const CONTENT_TYPES: readonly BlogContentType[] = ['DEEP_DIVE', 'AI_BRIEF', 'WEEKLY_DIGEST']

export function isContentType(value: unknown): value is BlogContentType {
  return CONTENT_TYPES.includes(value as BlogContentType)
}

export function isPostSource(value: unknown): value is BlogPostSource {
  return value === 'MANUAL' || value === 'AI'
}
