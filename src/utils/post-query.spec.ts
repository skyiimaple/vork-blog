import { expect, it } from 'vitest'
import { matchesPostQuery } from './post-query'
import type { BlogPost } from './posts'

const post: BlogPost = {
  id: 1,
  slug: 'jev-test',
  title: 'Jev 介绍与使用',
  date: '2026-10-08 00:00:00',
  category: '开发记录',
  tags: ['Jev'],
  summary: '调用与结构化结果',
  body: '',
  author: 'Maple',
  status: 'PUBLISHED',
  source: 'MANUAL',
  sourceUrls: [],
  contentType: 'DEEP_DIVE',
  featured: false,
}

it('matches keyword, category, tag and content type', () => {
  expect(matchesPostQuery(post, { q: 'jev' })).toBe(true)
  expect(matchesPostQuery(post, { q: '找不到' })).toBe(false)
  expect(matchesPostQuery(post, { category: '开发记录', tag: 'Jev' })).toBe(true)
  expect(matchesPostQuery(post, { contentType: 'AI_BRIEF' })).toBe(false)
})
