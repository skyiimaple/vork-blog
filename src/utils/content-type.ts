import type { BlogContentType } from '@/api/blog-types'

export const CONTENT_TYPE_LABELS: Record<BlogContentType, string> = {
  DEEP_DIVE: '深度文章',
  AI_BRIEF: '深度文章',
  WEEKLY_DIGEST: '每周汇总',
}

export function contentTypeLabel(value: BlogContentType | string | undefined): string {
  if (value === 'WEEKLY_DIGEST') return CONTENT_TYPE_LABELS.WEEKLY_DIGEST
  return CONTENT_TYPE_LABELS.DEEP_DIVE
}
