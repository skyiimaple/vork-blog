import type { ServerOptions } from 'vite'

export function devServer(env: Record<string, string>): ServerOptions {
  const target = env.BLOG_API_PROXY_TARGET || 'https://api.vorkweb.cn'
  const proxy = { target, changeOrigin: true }
  return {
    port: 5174,
    proxy: {
      '/api': proxy,
      '/sitemap.xml': proxy,
      '/rss.xml': proxy,
      '/robots.txt': proxy,
    },
  }
}
