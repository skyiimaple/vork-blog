import { requestBlog } from './client'
import type { EngineeringWork } from '@/data/works'
import type { OpenSourceProject } from '@/data/projects'

export interface RemoteWorkItem {
  id: number
  code: string
  category: string
  badge: string
  title: string
  summary: string
  metrics: string[]
  bullets: string[]
  proof: string
  stack: string[]
  linkUrl: string
  linkType: 'external' | 'internal'
  sortOrder: number
  visible: boolean
}

export interface RemoteBookmarkItem {
  id: number
  name: string
  description: string
  url: string
  category: string
  added: string
  sortOrder: number
  visible: boolean
}

export interface BlogPrincipleItem {
  title: string
  description: string
}

export interface BlogEcosystemItem {
  name: string
  tag: string
  description: string
  url: string
}

export interface BlogProfile {
  author: string
  role: string
  email: string
  bio: string
  aboutIntro: string
  aboutStatus: string
  aboutTagline: string
  nowUpdatedAt: string
  nowItems: string[]
  principles: BlogPrincipleItem[]
  ecosystemItems: BlogEcosystemItem[]
  offlineTags: string[]
  offlineNote: string
  avatarUrl: string
  miniappQrUrl: string
  miniappQrLabel: string
  wechatQrUrl: string
  wechatQrLabel: string
  metrics: Array<{ value: string; label: string }>
  techStackGroups: Array<{ label: string; items: string[] }>
  capabilityMatrix: Array<{ title: string; items: string[] }>
  engineeringTimeline: Array<{ period: string; title: string; description: string }>
  githubUrl: string
  toolboxUrl: string
  svgUrl: string
  uiUrl: string
}

export interface BlogNavItem {
  label: string
  path: string
  external: boolean
  visible: boolean
}

export interface BlogHeaderLink {
  label: string
  url: string
  iconType: 'icon' | 'motion'
  icon: string
  visible: boolean
  external: boolean
}

export interface BlogSiteConfig {
  commentRequireReview: boolean
  archiveSubtitle: string
  archiveHiddenYears: number[]
  navItems: BlogNavItem[]
  headerLinks: BlogHeaderLink[]
}

export function mapRemoteWork(item: RemoteWorkItem): EngineeringWork {
  return {
    id: item.code || String(item.id),
    category: item.category,
    badge: item.badge,
    title: item.title,
    summary: item.summary,
    metrics: item.metrics,
    bullets: item.bullets,
    proof: item.proof,
    stack: item.stack,
    links: item.linkUrl
      ? [item.linkType === 'internal' ? { to: item.linkUrl } : { href: item.linkUrl }]
      : [],
  }
}

export function mapRemoteBookmark(item: RemoteBookmarkItem): OpenSourceProject {
  return {
    name: item.name,
    description: item.description,
    url: item.url,
    category: item.category,
    added: item.added,
    initial: item.name.trim().slice(0, 1).toUpperCase() || '?',
  }
}

export async function fetchBlogWorks(): Promise<EngineeringWork[]> {
  const list = await requestBlog<RemoteWorkItem[]>('/api/v1/blog/works')
  return Array.isArray(list) ? list.map(mapRemoteWork) : []
}

export async function fetchBlogBookmarks(): Promise<OpenSourceProject[]> {
  const list = await requestBlog<RemoteBookmarkItem[]>('/api/v1/blog/bookmarks')
  return Array.isArray(list) ? list.map(mapRemoteBookmark) : []
}

export async function fetchBlogProfile(): Promise<BlogProfile> {
  return requestBlog<BlogProfile>('/api/v1/blog/profile')
}

export async function fetchBlogConfig(): Promise<BlogSiteConfig> {
  return requestBlog<BlogSiteConfig>('/api/v1/blog/config')
}
