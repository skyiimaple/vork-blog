import { requestBlog, toQuery } from './client'
import type { Page } from './response'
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

export const BOOKMARK_PAGE_SIZE = 12
export const BOOKMARK_CATEGORY_ORDER = ['github', 'huggingface', 'skill'] as const

const BOOKMARK_CATEGORY_LABELS: Record<string, string> = {
  github: 'GitHub',
  huggingface: 'Hugging Face',
  skill: 'Skill',
}

export interface BookmarkListQuery {
  pageIndex?: number
  pageSize?: number
  category?: string
  q?: string
}

export interface BookmarkPage extends Page<OpenSourceProject> {
  categories?: string[]
}

interface RemoteBookmarkPage {
  list: RemoteBookmarkItem[]
  pageIndex: number
  pageSize: number
  total: number
  categories?: unknown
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

export function orderBookmarkCategories(categories: string[]): string[] {
  const present = [...new Set(categories.map((item) => item.trim()).filter(Boolean))]
  const preferred = BOOKMARK_CATEGORY_ORDER.filter((item) => present.includes(item))
  const extras = present.filter(
    (item) => !BOOKMARK_CATEGORY_ORDER.includes(item as (typeof BOOKMARK_CATEGORY_ORDER)[number]),
  )
  return ['全部', ...preferred, ...extras]
}

export function normalizeBookmarkListQuery(
  query: BookmarkListQuery = {},
): Required<Pick<BookmarkListQuery, 'pageIndex' | 'pageSize'>> & BookmarkListQuery {
  const pageIndex = Math.max(1, Number(query.pageIndex) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || BOOKMARK_PAGE_SIZE))
  const category = query.category?.trim()
  const q = query.q?.trim()
  return {
    pageIndex,
    pageSize,
    ...(category && category !== '全部' ? { category } : {}),
    ...(q ? { q } : {}),
  }
}

export function bookmarkCategoryLabel(value: string): string {
  return BOOKMARK_CATEGORY_LABELS[value] ?? value
}

export function matchesBookmarkQuery(
  project: OpenSourceProject,
  query: BookmarkListQuery,
): boolean {
  if (query.category && query.category !== '全部' && project.category !== query.category) {
    return false
  }
  const needle = query.q?.trim().toLowerCase()
  if (!needle) return true
  return `${project.name} ${project.description} ${project.category} ${bookmarkCategoryLabel(project.category)} ${project.url}`
    .toLowerCase()
    .includes(needle)
}

export function paginateBookmarks(
  items: OpenSourceProject[],
  query: BookmarkListQuery = {},
): BookmarkPage {
  const normalized = normalizeBookmarkListQuery(query)
  const filtered = items.filter((item) => matchesBookmarkQuery(item, normalized))
  const start = (normalized.pageIndex - 1) * normalized.pageSize
  return {
    list: filtered.slice(start, start + normalized.pageSize),
    pageIndex: normalized.pageIndex,
    pageSize: normalized.pageSize,
    total: filtered.length,
    categories: [...new Set(items.map((item) => item.category).filter(Boolean))],
  }
}

function isRemoteBookmark(value: unknown): value is RemoteBookmarkItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<RemoteBookmarkItem>
  return typeof item.name === 'string' && typeof item.url === 'string'
}

function isRemoteBookmarkPage(value: unknown): value is RemoteBookmarkPage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const page = value as Partial<RemoteBookmarkPage>
  return Array.isArray(page.list) && Number(page.pageIndex) > 0 && Number(page.pageSize) > 0
}

function readCategories(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const categories = value.filter(
    (item): item is string => typeof item === 'string' && Boolean(item.trim()),
  )
  return categories.length ? categories : undefined
}

function mapBookmarkPage(page: RemoteBookmarkPage): BookmarkPage {
  return {
    list: page.list.filter(isRemoteBookmark).map(mapRemoteBookmark),
    pageIndex: Number(page.pageIndex) || 1,
    pageSize: Number(page.pageSize) || BOOKMARK_PAGE_SIZE,
    total: Number(page.total) || 0,
    categories: readCategories(page.categories),
  }
}

let unpagedBookmarkCache: OpenSourceProject[] | undefined
let unpagedBookmarkInflight: Promise<unknown> | undefined

export function clearBookmarkCatalogCache() {
  unpagedBookmarkCache = undefined
  unpagedBookmarkInflight = undefined
}

function cacheUnpagedBookmarks(payload: unknown[]): OpenSourceProject[] {
  unpagedBookmarkCache = payload.filter(isRemoteBookmark).map(mapRemoteBookmark)
  return unpagedBookmarkCache
}

async function requestBookmarkPayload(query?: BookmarkListQuery): Promise<unknown> {
  const path = query
    ? `/api/v1/blog/bookmarks${toQuery(normalizeBookmarkListQuery(query))}`
    : '/api/v1/blog/bookmarks'
  if (!query && unpagedBookmarkInflight) return unpagedBookmarkInflight
  const request = requestBlog<unknown>(path)
  if (!query) {
    unpagedBookmarkInflight = request.finally(() => {
      unpagedBookmarkInflight = undefined
    })
    return unpagedBookmarkInflight
  }
  return request
}

async function collectBookmarkPages(first: RemoteBookmarkPage): Promise<OpenSourceProject[]> {
  const items = first.list.filter(isRemoteBookmark).map(mapRemoteBookmark)
  const pageSize = Math.max(1, Number(first.pageSize) || items.length || BOOKMARK_PAGE_SIZE)
  const total = Number(first.total) || items.length
  let pageIndex = Math.max(1, Number(first.pageIndex) || 1)
  while (items.length < total) {
    pageIndex += 1
    const next = await requestBlog<unknown>(
      `/api/v1/blog/bookmarks${toQuery({ pageIndex, pageSize })}`,
    )
    if (!isRemoteBookmarkPage(next) || !next.list.length) break
    items.push(...next.list.filter(isRemoteBookmark).map(mapRemoteBookmark))
  }
  return items
}

export async function fetchBlogWorks(): Promise<EngineeringWork[]> {
  const list = await requestBlog<RemoteWorkItem[]>('/api/v1/blog/works')
  return Array.isArray(list) ? list.map(mapRemoteWork) : []
}

export async function fetchBlogBookmarks(): Promise<OpenSourceProject[]> {
  if (unpagedBookmarkCache) return unpagedBookmarkCache
  const payload = await requestBookmarkPayload()
  if (Array.isArray(payload)) return cacheUnpagedBookmarks(payload)
  if (isRemoteBookmarkPage(payload)) return collectBookmarkPages(payload)
  return []
}

export async function fetchBlogBookmarkPage(query: BookmarkListQuery = {}): Promise<BookmarkPage> {
  const normalized = normalizeBookmarkListQuery(query)
  if (unpagedBookmarkCache) return paginateBookmarks(unpagedBookmarkCache, normalized)
  const payload = await requestBookmarkPayload(normalized)
  if (isRemoteBookmarkPage(payload)) return mapBookmarkPage(payload)
  if (Array.isArray(payload)) {
    return paginateBookmarks(cacheUnpagedBookmarks(payload), normalized)
  }
  throw new Error('书签分页响应无效')
}

export async function fetchBlogProfile(): Promise<BlogProfile> {
  return requestBlog<BlogProfile>('/api/v1/blog/profile')
}

export async function fetchBlogConfig(): Promise<BlogSiteConfig> {
  return requestBlog<BlogSiteConfig>('/api/v1/blog/config')
}
