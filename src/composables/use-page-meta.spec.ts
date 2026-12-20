import { expect, it } from 'vitest'
import { applyPageMeta } from './use-page-meta'

it('updates title, description, Open Graph tags and canonical link', () => {
  applyPageMeta({
    title: '一篇文章',
    description: '摘要文字',
    type: 'article',
    path: '/posts/hello',
  })
  expect(document.title).toBe("一篇文章 · Maple's Blog")
  expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
    '摘要文字',
  )
  expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
    "一篇文章 · Maple's Blog",
  )
  expect(document.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
    'article',
  )
  expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
    'https://vorkweb.cn/posts/hello',
  )
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
    'https://vorkweb.cn/posts/hello',
  )
})
