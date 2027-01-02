import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  BOOKMARK_PAGE_SIZE,
  fetchBlogBookmarkPage,
  fetchBlogBookmarks,
  fetchBlogConfig,
  fetchBlogProfile,
  fetchBlogWorks,
  orderBookmarkCategories,
  paginateBookmarks,
  type BlogHeaderLink,
  type BlogNavItem,
  type BlogProfile,
  type BlogSiteConfig,
  type BookmarkListQuery,
  type BookmarkPage,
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

const DEFAULT_NOW_ITEMS = [
  '持续迭代 vork-ui 零依赖组件与动效图标规范',
  '打磨博客、后台与 AI Agent 执行轨迹评测流水线',
  '把常用想法沉淀成小工具与可复用的工程模板',
]

const DEFAULT_PRINCIPLES = [
  {
    title: '零依赖优先',
    description: '能自己掌控的底层绝不堆黑盒，边界清晰比堆功能更长寿。',
  },
  {
    title: '先做给自己用的',
    description: '只有自己每天都在用，才能第一时间感受到别扭和多余。',
  },
  {
    title: '工程可评测，界面要克制',
    description: '不炫技、少噪音，每个交互和 AI 链路都经得起回归验证。',
  },
]

const DEFAULT_ECOSYSTEM_ITEMS = [
  {
    name: 'vork-ui',
    tag: '30+ 组件',
    description: '零第三方 UI 依赖组件与 139+ SVG 图标库，双主题 Token 体系。',
    url: 'https://ui.vorkweb.cn/',
  },
  {
    name: 'Vork Toolbox',
    tag: '92 工具',
    description: '本地优先的开发者工具箱，集成 Jev 在线调试与 AI 入口。',
    url: 'https://tools.vorkweb.cn/',
  },
  {
    name: 'MotionSVG Studio',
    tag: '动效工坊',
    description: '专注架构解说与分幕动态 SVG 创作，沉淀可复用动效资产。',
    url: 'https://svg.vorkweb.cn/',
  },
  {
    name: 'PickOne 小程序',
    tag: 'Taro 跨端',
    description: '轻量决策小程序，与 Web 共享同一套推荐与算法核心。',
    url: '/works',
  },
]

const DEFAULT_OFFLINE_TAGS = ['手冲咖啡', '扫街摄影', '效率工具', '独立游戏']

function defaultProfile(): BlogProfile {
  return {
    author: siteConfig.author,
    role: siteConfig.role,
    email: siteConfig.email,
    bio: siteConfig.bio,
    aboutIntro: '擅长用系统化工程方法构建组件库与可评测的 AI Agent 应用。',
    aboutStatus: '正在打磨 vork 生态',
    aboutTagline: '喜欢把复杂工程做成顺手、克制、自己每天都想打开的工具。',
    nowUpdatedAt: '2026-12',
    nowItems: [...DEFAULT_NOW_ITEMS],
    principles: DEFAULT_PRINCIPLES.map((item) => ({ ...item })),
    ecosystemItems: DEFAULT_ECOSYSTEM_ITEMS.map((item) => ({ ...item })),
    offlineTags: [...DEFAULT_OFFLINE_TAGS],
    offlineNote: '写代码之外，也喜欢折腾效率工具、看看设计细节，随时欢迎来聊技术或产品想法。',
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
  const bookmarkCategorySource = ref<string[]>(['github', 'huggingface', 'skill'])
  const bookmarkListing = ref<BookmarkPage>(
    paginateBookmarks(fallbackProjects, { pageIndex: 1, pageSize: BOOKMARK_PAGE_SIZE }),
  )
  const bookmarkListingLoading = ref(false)
  const bookmarkListingError = ref('')
  const bookmarkListingReady = ref(true)
  let bookmarkListingSeq = 0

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
  const bookmarkCategories = computed(() => {
    const source = bookmarkCategorySource.value.length
      ? bookmarkCategorySource.value
      : bookmarks.value.map((item) => item.category)
    return orderBookmarkCategories(source)
  })

  function rememberBookmarkCategories(categories?: string[]) {
    if (!categories?.length) return
    bookmarkCategorySource.value = [...new Set([...bookmarkCategorySource.value, ...categories])]
  }

  async function loadProfile(force = false) {
    if (profileLoaded.value && !force) return
    try {
      const remote = await fetchBlogProfile()
      if (remote && remote.author) {
        const base = defaultProfile()
        profile.value = {
          ...base,
          ...remote,
          nowItems: Array.isArray(remote.nowItems) ? remote.nowItems : base.nowItems,
          principles: Array.isArray(remote.principles) ? remote.principles : base.principles,
          ecosystemItems: Array.isArray(remote.ecosystemItems)
            ? remote.ecosystemItems
            : base.ecosystemItems,
          offlineTags: Array.isArray(remote.offlineTags) ? remote.offlineTags : base.offlineTags,
        }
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
      if (Array.isArray(remote)) {
        bookmarks.value = remote
        rememberBookmarkCategories([...new Set(remote.map((item) => item.category))])
      }
    } catch {
      // Keep static fallback bookmarks when API is unavailable.
    } finally {
      bookmarksLoaded.value = true
    }
  }

  async function loadBookmarkListing(query: BookmarkListQuery = {}) {
    const seq = ++bookmarkListingSeq
    bookmarkListingLoading.value = true
    bookmarkListingError.value = ''
    const pageIndex = query.pageIndex ?? 1
    const pageSize = query.pageSize ?? BOOKMARK_PAGE_SIZE
    try {
      const page = await fetchBlogBookmarkPage({ ...query, pageIndex, pageSize })
      if (seq !== bookmarkListingSeq) return
      rememberBookmarkCategories(page.categories)
      bookmarkListing.value = page
      bookmarkListingReady.value = true
    } catch {
      if (seq !== bookmarkListingSeq) return
      const fallback = paginateBookmarks(fallbackProjects, { ...query, pageIndex, pageSize })
      rememberBookmarkCategories(fallback.categories)
      bookmarkListing.value = fallback
      bookmarkListingReady.value = true
    } finally {
      if (seq === bookmarkListingSeq) bookmarkListingLoading.value = false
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
    bookmarkListing,
    bookmarkListingLoading,
    bookmarkListingError,
    bookmarkListingReady,
    blogConfig,
    workCategories,
    bookmarkCategories,
    loadProfile,
    loadWorks,
    loadBookmarks,
    loadBookmarkListing,
    loadBlogConfig,
  }
})
