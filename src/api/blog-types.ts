export type BlogPostStatus = 'DRAFT' | 'PUBLISHED'
export type BlogPostSource = 'MANUAL' | 'AI'
export type BlogContentType = 'DEEP_DIVE' | 'AI_BRIEF' | 'WEEKLY_DIGEST'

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
  /** Present on older list payloads; ignored by list views. */
  bodyMarkdown?: string
}

export interface ApiPostDetail extends ApiPostSummary {
  bodyMarkdown: string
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
