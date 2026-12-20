import { createVorkClient } from '@telosia/vork-sdk'

const svgCache = new Map<string, string>()

function getClient() {
  const configured = (import.meta.env.VITE_BLOG_API_BASE ?? '').replace(/\/$/, '')
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000'
  return createVorkClient({
    baseUrl: `${configured || origin}/api/v1`,
  })
}

export async function getBlogSvgMarkup(code: string): Promise<string> {
  const key = code.trim()
  const cached = svgCache.get(key)
  if (cached) return cached
  const detail = await getClient().media.getSvg(key)
  svgCache.set(key, detail.sanitizedSvg)
  return detail.sanitizedSvg
}
