import { requestBlog } from './client'

const svgCache = new Map<string, string>()

export async function getBlogSvgMarkup(code: string): Promise<string> {
  const key = code.trim()
  const cached = svgCache.get(key)
  if (cached) return cached
  const detail = await requestBlog<{ sanitizedSvg: string }>(
    `/api/v1/media/svgs/${encodeURIComponent(key)}`,
    'SVG 动图不存在',
  )
  svgCache.set(key, detail.sanitizedSvg)
  return detail.sanitizedSvg
}
