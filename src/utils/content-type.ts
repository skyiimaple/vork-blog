import type { BlogContentType } from '@/api/blog-types'

export const CONTENT_TYPE_LABELS: Record<BlogContentType, string> = {
  DEEP_DIVE: '深度文章',
  AI_BRIEF: 'AI 速递',
  WEEKLY_DIGEST: '每周汇总',
}

export function contentTypeLabel(value: BlogContentType | string | undefined): string {
  if (value === 'AI_BRIEF' || value === 'WEEKLY_DIGEST' || value === 'DEEP_DIVE') {
    return CONTENT_TYPE_LABELS[value]
  }
  return CONTENT_TYPE_LABELS.DEEP_DIVE
}
