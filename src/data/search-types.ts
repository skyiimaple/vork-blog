export interface SearchEntry {
  id: string
  title: string
  description: string
  group: '文章' | '作品' | '学习' | '开源'
  href: string
  content: string
}
