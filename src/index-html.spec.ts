import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const indexHtml = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), '../index.html'),
  'utf8',
)

it('uses the maple mark as the tab icon', () => {
  expect(indexHtml).toContain(
    '<link rel="icon" type="image/svg+xml" href="%BASE_URL%maple-mark.svg" />',
  )
})

it('exposes RSS discovery and default Open Graph tags', () => {
  expect(indexHtml).toContain(
    '<link rel="alternate" type="application/rss+xml" title="Maple\'s Blog RSS" href="/rss.xml" />',
  )
  expect(indexHtml).toContain('<meta property="og:title" content="Maple\'s Blog" />')
  expect(indexHtml).toContain(
    '<meta name="description" content="Maple\'s Blog — 全栈工程师与 AI Agent 工程记录与代表作品。" />',
  )
  expect(indexHtml).toContain("Maple's Blog — 全栈工程师与 AI Agent 工程记录与代表作品。")
  expect(indexHtml).toContain('<link rel="canonical" href="https://vorkweb.cn/" />')
})
