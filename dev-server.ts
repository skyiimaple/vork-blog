import type { ServerOptions } from 'vite'

export function devServer(env: Record<string, string>): ServerOptions {
  return {
    port: 5174,
    proxy: {
      '/api': {
        target: env.BLOG_API_PROXY_TARGET || 'https://api.vorkweb.cn',
        changeOrigin: true,
      },
    },
  }
}
