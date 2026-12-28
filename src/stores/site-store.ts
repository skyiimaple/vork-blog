import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  fetchBlogBookmarks,
  fetchBlogConfig,
  fetchBlogProfile,
  fetchBlogWorks,
  type BlogHeaderLink,
  type BlogNavItem,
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

export const DEFAULT_BLOG_NAV_ITEMS: BlogNavItem[] = [
  { label: '首页', path: '/', external: false, visible: true },
  { label: '文章', path: '/posts', external: false, visible: true },
  { label: '作品', path: '/works', external: false, visible: true },
  { label: '关于', path: '/about', external: false, visible: true },
]

export const DEFAULT_BLOG_HEADER_LINKS: BlogHeaderLink[] = [
  {
    label: 'vork-ui 组件库',
    url: 'https://ui.vorkweb.cn/',
    iconType: 'motion',
    icon: 'brand-vork',
    visible: true,
    external: true,
  },
  {
    label: "Maple's 工具箱",
    url: 'https://tools.vorkweb.cn/',
    iconType: 'icon',
    icon: 'toolbox',
    visible: true,
    external: true,
  },
  {
    label: 'MotionSVG Studio',
    url: 'https://svg.vorkweb.cn/',
    iconType: 'icon',
    icon: 'sparkles',
    visible: true,
    external: true,
  },
  {
    label: 'Maple 的 GitHub',
    url: 'https://github.com/skyiimaple',
    iconType: 'icon',
    icon: 'github',
    visible: true,
    external: true,
  },
]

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
    navItems: DEFAULT_BLOG_NAV_ITEMS.map((item) => ({ ...item })),
    headerLinks: DEFAULT_BLOG_HEADER_LINKS.map((item) => ({ ...item })),
  })
  const blogConfigLoaded = ref(false)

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
    if (blogConfigLoaded.value && !force) return
    try {
      const remote = await fetchBlogConfig()
      if (remote) {
        blogConfig.value = {
          ...blogConfig.value,
          ...remote,
          navItems: Array.isArray(remote.navItems) ? remote.navItems : blogConfig.value.navItems,
          headerLinks: Array.isArray(remote.headerLinks)
            ? remote.headerLinks
            : blogConfig.value.headerLinks,
        }
      }
    } catch {
      // Keep defaults
    } finally {
      blogConfigLoaded.value = true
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
