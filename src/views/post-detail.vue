<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  VArticleNav,
  VCollapsible,
  VCommentSection,
  VLikeButton,
  useToast,
  type CommentSort,
  type VArticleNavItem,
  type VCommentItem,
  type VCommentSubmitPayload,
} from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import BlogProse from '../components/blog-prose.vue'
import PostBadges from '@/components/post-badges.vue'
import ReadingShell from '../components/reading-shell.vue'
import {
  fetchPostComments,
  recordPostView,
  submitPostComment,
  toggleCommentLike,
  togglePostLike,
} from '@/api/posts'
import { guestLabel, readVisitorId } from '@/analytics'
import type { BlogCommentItem } from '@/api/blog-types'
import { siteConfig } from '../config'
import { applyPageMeta } from '@/composables/use-page-meta'
import { formatPostDateTime, renderPost } from '../utils/posts'
import { scrollToId } from '../utils/scroll-pane'
import { usePostStore } from '@/stores/post-store'
import { useSiteStore } from '@/stores/site-store'
import NotFound from './not-found.vue'

const AUTHOR_KEY = 'vork-blog:comment-author'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const postStore = usePostStore()
const siteStore = useSiteStore()

const tocOpen = ref(false)
const avatarFailed = ref(false)
const post = computed(() => postStore.currentPost)
const authorAvatarSrc = computed(() =>
  avatarFailed.value ? siteConfig.mark : siteStore.authorAvatarUrl,
)
const rendered = computed(() => (post.value?.body ? renderPost(post.value.body) : null))

watch(
  () => siteStore.profile.avatarUrl,
  () => {
    avatarFailed.value = false
  },
)

const viewCount = ref(0)
const likeCount = ref(0)
const liked = ref(false)
const likeLoading = ref(false)
const commentCount = ref(0)
const comments = ref<BlogCommentItem[]>([])
const commentsLoading = ref(false)
const commentSubmitting = ref(false)
const commentSort = ref<CommentSort>('latest')
const authorName = ref('')
const defaultGuestName = ref('')

const prevNav = computed<VArticleNavItem | null>(() => {
  const prev = post.value?.prev
  if (!prev) return null
  return {
    title: prev.title,
    href: `/posts/${prev.slug}`,
    label: '上一篇',
    meta: prev.category,
  }
})

const nextNav = computed<VArticleNavItem | null>(() => {
  const next = post.value?.next
  if (!next) return null
  return {
    title: next.title,
    href: `/posts/${next.slug}`,
    label: '下一篇',
    meta: next.category,
  }
})

function mapComment(item: BlogCommentItem): VCommentItem {
  return {
    id: item.id,
    author: item.author,
    role: item.role,
    content: item.content,
    createdAt: item.createdAt,
    likes: item.likes,
    liked: item.liked,
    replyTo: item.replyTo,
    replies: item.replies?.map(mapComment) ?? [],
  }
}

const mappedComments = computed<VCommentItem[]>(() => comments.value.map(mapComment))

onMounted(() => {
  void siteStore.loadProfile()
  const fallbackName = guestLabel(readVisitorId())
  defaultGuestName.value = fallbackName
  try {
    const saved = localStorage.getItem(AUTHOR_KEY)?.trim()
    authorName.value = saved || fallbackName
  } catch {
    authorName.value = fallbackName
  }
})

watch(authorName, (val) => {
  const trimmed = val.trim()
  try {
    if (!trimmed || trimmed === defaultGuestName.value) {
      localStorage.removeItem(AUTHOR_KEY)
    } else {
      localStorage.setItem(AUTHOR_KEY, trimmed)
    }
  } catch {
    // Ignore storage errors
  }
})

async function loadComments(slug: string, sort: CommentSort = commentSort.value) {
  commentsLoading.value = true
  try {
    const res = await fetchPostComments(slug, sort)
    comments.value = Array.isArray(res?.list) ? res.list : []
    commentCount.value = Number(res?.total) || 0
  } catch {
    // Keep existing list on silent failure
  } finally {
    commentsLoading.value = false
  }
}

async function trackView(slug: string) {
  try {
    const res = await recordPostView(slug)
    if (res && typeof res.viewCount === 'number') {
      viewCount.value = res.viewCount
    }
  } catch {
    // View tracking must never disrupt reading
  }
}

watch(
  () => String(route.params.slug ?? ''),
  (slug) => {
    if (!slug) return
    comments.value = []
    void postStore.loadPost(slug).then(() => {
      if (postStore.currentPost?.slug === slug) {
        viewCount.value = postStore.currentPost.viewCount ?? 0
        likeCount.value = postStore.currentPost.likeCount ?? 0
        liked.value = Boolean(postStore.currentPost.liked)
        commentCount.value = postStore.currentPost.commentCount ?? 0
        void trackView(slug)
        void loadComments(slug, commentSort.value)
      }
    })
  },
  { immediate: true },
)

watch(commentSort, (nextSort) => {
  const slug = post.value?.slug
  if (slug) void loadComments(slug, nextSort)
})

watch(
  [post, () => postStore.detailMissing, () => postStore.detailLoading],
  () => {
    if (postStore.detailLoading) return
    if (post.value) {
      applyPageMeta({
        title: post.value.title,
        description: post.value.summary,
        type: 'article',
        path: `/posts/${post.value.slug}`,
      })
      return
    }
    if (postStore.detailMissing) {
      applyPageMeta({
        title: '文章不存在',
        description: '没有找到这篇公开文章。',
        path: route.path,
        robots: 'noindex,follow',
      })
    }
  },
  { immediate: true },
)

async function handlePostLike() {
  const slug = post.value?.slug
  if (!slug || likeLoading.value) return
  likeLoading.value = true
  try {
    const res = await togglePostLike(slug)
    liked.value = Boolean(res.liked)
    likeCount.value = Number(res.likeCount) || 0
  } catch (reason) {
    toast.error(reason instanceof Error ? reason.message : '点赞失败，请稍后重试')
  } finally {
    likeLoading.value = false
  }
}

async function handleCommentSubmit(payload: VCommentSubmitPayload) {
  const slug = post.value?.slug
  if (!slug || commentSubmitting.value) return
  commentSubmitting.value = true
  try {
    const resolvedAuthor =
      payload.author.trim() || defaultGuestName.value || guestLabel(readVisitorId())
    const res = await submitPostComment(slug, {
      author: resolvedAuthor,
      content: payload.content,
      parentId: payload.parentId != null ? Number(payload.parentId) : undefined,
      replyTo: payload.replyTo,
    })
    if (res.pending) {
      toast.info('评论已提交，审核通过后展示')
    } else {
      toast.success('评论已发布')
      await loadComments(slug, commentSort.value)
    }
  } catch (reason) {
    toast.error(reason instanceof Error ? reason.message : '评论提交失败，请稍后重试')
  } finally {
    commentSubmitting.value = false
  }
}

async function handleCommentLike(target: VCommentItem) {
  const slug = post.value?.slug
  if (!slug) return
  try {
    const res = await toggleCommentLike(slug, Number(target.id))
    const apply = (items: BlogCommentItem[]): boolean => {
      for (const item of items) {
        if (item.id === Number(target.id)) {
          item.liked = Boolean(res.liked)
          item.likes = Number(res.likes) || 0
          return true
        }
        if (item.replies?.length && apply(item.replies)) return true
      }
      return false
    }
    apply(comments.value)
  } catch (reason) {
    toast.error(reason instanceof Error ? reason.message : '操作失败，请稍后重试')
  }
}

function handleArticleNav(payload: {
  direction: 'prev' | 'next'
  item: VArticleNavItem
  event: MouseEvent
}) {
  if (!payload.item.href) return
  payload.event.preventDefault()
  void router.push(payload.item.href)
}

function scrollToHeading(id: string) {
  scrollToId(id, 'smooth')
  tocOpen.value = false
}

function sourceHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
</script>

<template>
  <api-status
    :loading="postStore.detailLoading"
    :error="postStore.detailError"
    @retry="postStore.loadPost(String(route.params.slug ?? ''))"
  />
  <template v-if="post && rendered">
    <div class="breadcrumb">
      <router-link to="/posts">文章</router-link>
      <span>/</span>
      <span>{{ post.category }}</span>
    </div>

    <reading-shell :title="post.title">
      <template #toc>
        <nav v-if="rendered.headings.length" class="article-toc" aria-label="本篇目录">
          <router-link class="toc-back" to="/posts">← 全部文章</router-link>
          <span class="small-label">本篇目录</span>
          <a
            v-for="heading in rendered.headings"
            :key="heading.id"
            :class="{ nested: heading.level > 2 }"
            :href="`#${heading.id}`"
            @click.prevent="scrollToHeading(heading.id)"
          >
            {{ heading.text }}
          </a>
        </nav>
        <div v-else class="article-toc">
          <router-link class="toc-back" to="/posts">← 全部文章</router-link>
          <span class="small-label">本篇导航</span>
        </div>
      </template>

      <article>
        <header class="article-header">
          <div class="article-badges">
            <post-badges
              :category="post.category"
              :content-type="post.contentType"
              :featured="post.featured"
              :source="post.source"
            />
          </div>
          <h1>{{ post.title }}</h1>
          <p class="article-deck">{{ post.summary }}</p>
          <div class="article-byline">
            <img :src="authorAvatarSrc" alt="" @error="avatarFailed = true" />
            <span>{{ post.author || siteStore.profile.author }}</span>
            <span>·</span>
            <time>{{ formatPostDateTime(post.date) }}</time>
            <span>·</span>
            <span>{{ Math.max(1, Math.ceil(post.body.length / 400)) }} 分钟阅读</span>
            <span>·</span>
            <span>阅读 {{ viewCount }}</span>
            <span>·</span>
            <span>点赞 {{ likeCount }}</span>
            <span>·</span>
            <span>评论 {{ commentCount }}</span>
          </div>
          <div v-if="post.tags.length" class="tag-row article-header-tags">
            <router-link
              v-for="tag in post.tags"
              :key="tag"
              class="tech-tag"
              :to="{ path: '/posts', query: { tag } }"
            >
              {{ tag }}
            </router-link>
          </div>
        </header>

        <v-collapsible
          v-if="rendered.headings.length"
          v-model:open="tocOpen"
          class="mobile-toc"
          title="本篇目录"
          :trigger-aria-label="tocOpen ? '收起本篇目录' : '展开本篇目录'"
        >
          <a
            v-for="heading in rendered.headings"
            :key="heading.id"
            :href="`#${heading.id}`"
            @click.prevent="scrollToHeading(heading.id)"
          >
            {{ heading.text }}
          </a>
        </v-collapsible>

        <blog-prose :segments="rendered.segments" />

        <section v-if="post.sourceUrls.length" class="source-refs" aria-label="参考来源">
          <h2>参考来源</h2>
          <ul>
            <li v-for="url in post.sourceUrls" :key="url">
              <a :href="url" target="_blank" rel="noreferrer">{{ sourceHost(url) }}</a>
              <span>{{ url }}</span>
            </li>
          </ul>
        </section>

        <div class="article-engagement-bar">
          <v-like-button
            :liked="liked"
            :count="likeCount"
            :loading="likeLoading"
            label="点赞"
            @toggle="handlePostLike"
          />
          <span class="article-engagement-stat">阅读 {{ viewCount }}</span>
          <span class="article-engagement-stat">评论 {{ commentCount }}</span>
        </div>

        <v-article-nav
          class="article-nav-wrap"
          :prev="prevNav"
          :next="nextNav"
          @select="handleArticleNav"
        />

        <div class="author-bridge">
          <div class="author-bridge-info">
            <img
              :src="authorAvatarSrc"
              alt=""
              width="40"
              height="40"
              @error="avatarFailed = true"
            />
            <div>
              <strong>关于作者 {{ siteStore.profile.author }}</strong>
              <p>{{ siteStore.profile.role }} · 维护 vork-ui</p>
            </div>
          </div>
          <div class="author-bridge-actions">
            <router-link to="/works" class="utility-btn">代表作品</router-link>
            <router-link to="/about" class="dossier-primary-cta author-bridge-cta">
              查看履历 →
            </router-link>
          </div>
        </div>

        <section class="article-comments-wrap">
          <v-comment-section
            v-model:author-name="authorName"
            v-model:sort="commentSort"
            :author-placeholder="defaultGuestName || '你的昵称'"
            :comments="mappedComments"
            :total="commentCount"
            :loading="commentsLoading"
            :submitting="commentSubmitting"
            show-sort
            @submit="handleCommentSubmit"
            @like="handleCommentLike"
          />
        </section>

        <div class="article-ending">
          <p>写下来，是为了下一次更从容。</p>
          <div class="article-ending-links">
            <router-link to="/posts">返回文章列表</router-link>
          </div>
        </div>
      </article>
    </reading-shell>
  </template>
  <p v-else-if="postStore.detailLoading" class="empty-state">文章还没载入。</p>
  <not-found v-else-if="postStore.detailMissing" />
</template>
