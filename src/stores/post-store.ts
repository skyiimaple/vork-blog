import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { PostNotFoundError } from '@/api/client'
import { fetchCategories, fetchPost, fetchPosts } from '@/api/posts'
import type { BlogCategory, PostListQuery } from '@/api/posts'
import type { BlogPost } from '@/utils/posts'
import { matchesPostQuery } from '@/utils/post-query'

export interface ListingState {
  items: BlogPost[]
  pageIndex: number
  pageSize: number
  total: number
  query: PostListQuery
}

function emptyListing(pageSize: number): ListingState {
  return { items: [], pageIndex: 1, pageSize, total: 0, query: { pageIndex: 1, pageSize } }
}

function errorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback
}

export const usePostStore = defineStore('posts', () => {
  const categories = ref<BlogCategory[]>([])
  const categoriesReady = ref(false)
  const seenCategories = ref<string[]>([])

  const listing = ref<ListingState>(emptyListing(12))
  const listingLoading = ref(false)
  const listingError = ref('')

  const featuredPosts = ref<BlogPost[]>([])
  const deepDives = ref<BlogPost[]>([])
  const briefs = ref<BlogPost[]>([])
  const digests = ref<BlogPost[]>([])
  const homeLoading = ref(false)
  const homeError = ref('')
  const homeReady = ref(false)

  const archive = ref<ListingState>(emptyListing(20))
  const archiveLoading = ref(false)
  const archiveError = ref('')
  const archiveReady = ref(false)

  const currentPost = ref<BlogPost | null>(null)
  const detailLoading = ref(false)
  const detailError = ref('')
  const detailMissing = ref(false)

  const searchHits = ref<BlogPost[]>([])
  const topicPosts = ref<BlogPost[]>([])
  const topicPage = ref({ pageIndex: 1, pageSize: 20, total: 0 })
  const topicLoading = ref(false)

  const categoryNames = computed(() =>
    categories.value.length ? categories.value.map((item) => item.name) : seenCategories.value,
  )

  function rememberCategories(posts: BlogPost[]) {
    const next = new Set(seenCategories.value)
    for (const post of posts) {
      if (post.category) next.add(post.category)
    }
    seenCategories.value = [...next]
  }

  let listingSeq = 0
  let archiveSeq = 0
  let homeSeq = 0
  let detailSeq = 0
  let searchSeq = 0
  let topicSeq = 0

  async function loadCategories() {
    try {
      categories.value = await fetchCategories()
    } catch {
      categories.value = []
    } finally {
      categoriesReady.value = true
    }
  }

  async function loadListing(query: PostListQuery = {}) {
    const seq = ++listingSeq
    listingLoading.value = true
    listingError.value = ''
    const pageSize = query.pageSize ?? listing.value.pageSize ?? 12
    const pageIndex = query.pageIndex ?? 1
    try {
      const page = await fetchPosts({ ...query, pageIndex, pageSize })
      if (seq !== listingSeq) return
      rememberCategories(page.list)
      listing.value = {
        items: page.list.filter((post) => matchesPostQuery(post, query)),
        pageIndex: page.pageIndex,
        pageSize: page.pageSize,
        total: page.total,
        query: { ...query, pageIndex: page.pageIndex, pageSize: page.pageSize },
      }
    } catch (reason) {
      if (seq !== listingSeq) return
      listing.value = {
        ...emptyListing(pageSize),
        pageIndex,
        query: { ...query, pageIndex, pageSize },
      }
      listingError.value = errorMessage(reason, '文章加载失败')
    } finally {
      if (seq === listingSeq) listingLoading.value = false
    }
  }

  async function loadHome(category?: string) {
    const seq = ++homeSeq
    homeLoading.value = true
    homeError.value = ''
    const categoryFilter = category && category !== '全部' ? category : undefined
    try {
      const [featured, deep, brief, digest] = await Promise.all([
        fetchPosts({ featured: true, pageIndex: 1, pageSize: 4, category: categoryFilter }),
        fetchPosts({
          contentType: 'DEEP_DIVE',
          pageIndex: 1,
          pageSize: 6,
          category: categoryFilter,
        }),
        fetchPosts({
          contentType: 'AI_BRIEF',
          pageIndex: 1,
          pageSize: 5,
          category: categoryFilter,
        }),
        fetchPosts({
          contentType: 'WEEKLY_DIGEST',
          pageIndex: 1,
          pageSize: 3,
          category: categoryFilter,
        }),
      ])
      if (seq !== homeSeq) return
      rememberCategories([...featured.list, ...deep.list, ...brief.list, ...digest.list])
      const categoryQuery = categoryFilter ? { category: categoryFilter } : {}
      featuredPosts.value = featured.list.filter(
        (post) => post.featured && matchesPostQuery(post, categoryQuery),
      )
      deepDives.value = deep.list.filter(
        (post) => post.contentType === 'DEEP_DIVE' && matchesPostQuery(post, categoryQuery),
      )
      briefs.value = brief.list.filter(
        (post) => post.contentType === 'AI_BRIEF' && matchesPostQuery(post, categoryQuery),
      )
      digests.value = digest.list.filter(
        (post) => post.contentType === 'WEEKLY_DIGEST' && matchesPostQuery(post, categoryQuery),
      )
      homeReady.value = true
    } catch (reason) {
      if (seq !== homeSeq) return
      homeError.value = errorMessage(reason, '文章加载失败')
      homeReady.value = false
    } finally {
      if (seq === homeSeq) homeLoading.value = false
    }
  }

  async function loadArchives(query: PostListQuery = {}) {
    const seq = ++archiveSeq
    archiveLoading.value = true
    archiveError.value = ''
    const pageSize = query.pageSize ?? 20
    const pageIndex = query.pageIndex ?? 1
    try {
      const page = await fetchPosts({ ...query, pageIndex, pageSize })
      if (seq !== archiveSeq) return
      rememberCategories(page.list)
      const year = query.from?.slice(0, 4)
      archive.value = {
        items: year ? page.list.filter((post) => post.date.startsWith(year)) : page.list,
        pageIndex: page.pageIndex,
        pageSize: page.pageSize,
        total: page.total,
        query: { ...query, pageIndex: page.pageIndex, pageSize: page.pageSize },
      }
      archiveReady.value = true
    } catch (reason) {
      if (seq !== archiveSeq) return
      archive.value = {
        ...emptyListing(pageSize),
        pageIndex,
        query: { ...query, pageIndex, pageSize },
      }
      archiveError.value = errorMessage(reason, '归档加载失败')
      archiveReady.value = false
    } finally {
      if (seq === archiveSeq) archiveLoading.value = false
    }
  }

  async function loadPost(slug: string) {
    const seq = ++detailSeq
    detailLoading.value = true
    detailError.value = ''
    detailMissing.value = false
    currentPost.value = null
    try {
      const post = await fetchPost(slug)
      if (seq !== detailSeq) return
      currentPost.value = post
    } catch (reason) {
      if (seq !== detailSeq) return
      if (reason instanceof PostNotFoundError) {
        detailMissing.value = true
        currentPost.value = null
      } else {
        detailError.value = errorMessage(reason, '文章加载失败')
      }
    } finally {
      if (seq === detailSeq) detailLoading.value = false
    }
  }

  async function searchPublished(q: string, pageSize = 8) {
    const seq = ++searchSeq
    try {
      const page = await fetchPosts({
        q: q.trim() || undefined,
        pageIndex: 1,
        pageSize,
      })
      if (seq !== searchSeq) return
      searchHits.value = page.list.filter((post) =>
        matchesPostQuery(post, { q: q.trim() || undefined }),
      )
    } catch {
      if (seq !== searchSeq) return
      searchHits.value = []
    }
  }

  async function loadTopicPosts(pageIndex = 1) {
    const seq = ++topicSeq
    topicLoading.value = true
    try {
      const page = await fetchPosts({ pageIndex, pageSize: 20 })
      if (seq !== topicSeq) return
      topicPosts.value = page.list
      topicPage.value = {
        pageIndex: page.pageIndex,
        pageSize: page.pageSize,
        total: page.total,
      }
    } catch {
      if (seq !== topicSeq) return
      topicPosts.value = []
      topicPage.value = { pageIndex, pageSize: 20, total: 0 }
    } finally {
      if (seq === topicSeq) topicLoading.value = false
    }
  }

  return {
    categories,
    categoriesReady,
    categoryNames,
    seenCategories,
    listing,
    listingLoading,
    listingError,
    featuredPosts,
    deepDives,
    briefs,
    digests,
    homeLoading,
    homeError,
    homeReady,
    archive,
    archiveLoading,
    archiveError,
    archiveReady,
    currentPost,
    detailLoading,
    detailError,
    detailMissing,
    searchHits,
    topicPosts,
    topicPage,
    topicLoading,
    loadCategories,
    loadListing,
    loadHome,
    loadArchives,
    loadPost,
    searchPublished,
    loadTopicPosts,
  }
})
