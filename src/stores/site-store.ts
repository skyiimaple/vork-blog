import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  fetchBlogBookmarks,
  fetchBlogConfig,
  fetchBlogProfile,
  fetchBlogWorks,
  type BlogProfile,
  type BlogSiteConfig,
} from '@/api/blog-cms'
import { resolveMediaUrl } from '@/api/files'
import { siteConfig } from '@/config'
import { projects as fallbackProjects, type OpenSourceProject } from '@/data/projects'
import {
  capabilityMatrix as fallbackCapabilityMatrix,
  engineerMetrics as fallbackMetrics,
  engineeringTimeline as fallbackTimeline,
  techStackGroups as fallbackStackGroups,
  works as fallbackWorks,
  type EngineeringWork,
} from '@/data/works'

function defaultProfile(): BlogProfile {
  return {
    author: siteConfig.author,
    role: siteConfig.role,
    email: siteConfig.email,
    bio: siteConfig.bio,
    aboutIntro: '擅长用系统化工程方法构建组件库与可评测的 AI Agent 应用。',
    avatarUrl: '',
    miniappQrUrl: '',
    miniappQrLabel: '小程序',
    wechatQrUrl: '',
    wechatQrLabel: '微信公众号',
    metrics: fallbackMetrics.map((m) => ({ ...m })),
    techStackGroups: fallbackStackGroups.map((g) => ({ label: g.label, items: [...g.items] })),
    capabilityMatrix: fallbackCapabilityMatrix.map((c) => ({
      title: c.title,
      items: [...c.items],
    })),
    engineeringTimeline: fallbackTimeline.map((t) => ({ ...t })),
    githubUrl: siteConfig.githubUrl,
    toolboxUrl: siteConfig.toolboxUrl,
    svgUrl: siteConfig.svgUrl,
    uiUrl: siteConfig.uiUrl,
  }
}

export const useSiteStore = defineStore('site', () => {
  const profile = ref<BlogProfile>(defaultProfile())
  const profileLoaded = ref(false)

  const works = ref<EngineeringWork[]>(fallbackWorks)
  const worksLoaded = ref(false)

  const bookmarks = ref<OpenSourceProject[]>(fallbackProjects)
  const bookmarksLoaded = ref(false)

  const blogConfig = ref<BlogSiteConfig>({
    commentRequireReview: false,
    archiveSubtitle: '按年份分页翻阅写作与技术复盘，目录由服务端分页返回。',
    archiveHiddenYears: [],
  })

  const authorAvatarUrl = computed(
    () => resolveMediaUrl(profile.value.avatarUrl) || siteConfig.mark,
  )
  const workCategories = computed(() => ['全部', ...new Set(works.value.map((w) => w.category))])
  const bookmarkCategories = computed(() => [
    '全部',
    ...new Set(bookmarks.value.map((p) => p.category)),
  ])

  async function loadProfile(force = false) {
    if (profileLoaded.value && !force) return
    try {
      const remote = await fetchBlogProfile()
      if (remote && remote.author) {
        profile.value = { ...defaultProfile(), ...remote }
      }
    } catch {
      // Keep static fallback profile when API is unavailable.
    } finally {
      profileLoaded.value = true
    }
  }

  async function loadWorks(force = false) {
    if (worksLoaded.value && !force) return
    try {
      const remote = await fetchBlogWorks()
      if (Array.isArray(remote)) works.value = remote
    } catch {
      // Keep static fallback works when API is unavailable.
    } finally {
      worksLoaded.value = true
    }
  }

  async function loadBookmarks(force = false) {
    if (bookmarksLoaded.value && !force) return
    try {
      const remote = await fetchBlogBookmarks()
      if (Array.isArray(remote)) bookmarks.value = remote
    } catch {
      // Keep static fallback bookmarks when API is unavailable.
    } finally {
      bookmarksLoaded.value = true
    }
  }

  async function loadBlogConfig(force = false) {
    if (force) {
      // Always allow refetch
    }
    try {
      const remote = await fetchBlogConfig()
      if (remote) blogConfig.value = { ...blogConfig.value, ...remote }
    } catch {
      // Keep defaults
    }
  }

  return {
    profile,
    authorAvatarUrl,
    works,
    bookmarks,
    blogConfig,
    workCategories,
    bookmarkCategories,
    loadProfile,
    loadWorks,
    loadBookmarks,
    loadBlogConfig,
  }
})
