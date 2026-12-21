<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { watchDebounced } from '@vueuse/core'
import { VButton, VIcon, VInput, VPagination } from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import PostBadges from '@/components/post-badges.vue'
import { isContentType, type BlogContentType } from '@/api/blog-types'
import { topics } from '../data/topics'
import { applyPageMeta } from '@/composables/use-page-meta'
import { CONTENT_TYPE_LABELS } from '@/utils/content-type'
import { usePostStore } from '@/stores/post-store'

const PAGE_SIZE = 12
const route = useRoute()
const router = useRouter()
const postStore = usePostStore()

const search = ref('')
const category = ref('全部')
const selectedTag = ref('')
const contentType = ref<'' | BlogContentType>('')
const featuredOnly = ref(false)
const pageIndex = ref(1)

const categories = computed(() => ['全部', ...postStore.categoryNames])
const pageTags = computed(() => {
  const tags = new Set(postStore.listing.items.flatMap((post) => post.tags))
  if (selectedTag.value) tags.add(selectedTag.value)
  return [...tags]
})

const contentTypeOptions: { value: '' | BlogContentType; label: string }[] = [
  { value: '', label: '全部类型' },
  { value: 'DEEP_DIVE', label: CONTENT_TYPE_LABELS.DEEP_DIVE },
  { value: 'AI_BRIEF', label: CONTENT_TYPE_LABELS.AI_BRIEF },
  { value: 'WEEKLY_DIGEST', label: CONTENT_TYPE_LABELS.WEEKLY_DIGEST },
]

const showEditorial = computed(
  () =>
    category.value === '全部' &&
    !selectedTag.value &&
    !contentType.value &&
    !featuredOnly.value &&
    pageIndex.value === 1 &&
    '读懂 Agent 工程师 12 步学习路线 状态机 MCP 浏览器 记忆 沙箱 审批 安全 轨迹评测 实战'
      .toLocaleLowerCase()
      .includes(search.value.trim().toLocaleLowerCase()),
)

function queryString(value: unknown): string {
  return typeof value === 'string' ? value : Array.isArray(value) ? String(value[0] ?? '') : ''
}

function readRoute() {
  search.value = queryString(route.query.q)
  category.value = queryString(route.query.category) || '全部'
  selectedTag.value = queryString(route.query.tag)
  const type = queryString(route.query.contentType)
  contentType.value = isContentType(type) ? type : ''
  featuredOnly.value = queryString(route.query.featured) === 'true'
  pageIndex.value = Math.max(1, Number(queryString(route.query.page)) || 1)
}

function listingQuery() {
  return {
    pageIndex: pageIndex.value,
    pageSize: PAGE_SIZE,
    category: category.value === '全部' ? undefined : category.value,
    tag: selectedTag.value || undefined,
    contentType: contentType.value || undefined,
    featured: featuredOnly.value ? true : undefined,
    q: search.value.trim() || undefined,
  }
}

function syncRoute(replace = true) {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.q = search.value.trim()
  if (category.value !== '全部') query.category = category.value
  if (selectedTag.value) query.tag = selectedTag.value
  if (contentType.value) query.contentType = contentType.value
  if (featuredOnly.value) query.featured = 'true'
  if (pageIndex.value > 1) query.page = String(pageIndex.value)
  const navigate = replace ? router.replace : router.push
  void navigate({ path: '/posts', query })
}

async function load() {
  applyPageMeta({
    title: '文章',
    description: '按分类、内容类型与关键词浏览深度文章、AI 速递和每周汇总。',
    path: route.fullPath,
  })
  await postStore.loadListing(listingQuery())
}

function resetFilters() {
  search.value = ''
  category.value = '全部'
  selectedTag.value = ''
  contentType.value = ''
  featuredOnly.value = false
  pageIndex.value = 1
  syncRoute()
}

function setCategory(item: string) {
  category.value = item
  pageIndex.value = 1
  syncRoute()
}

function setContentType(item: '' | BlogContentType) {
  contentType.value = item
  pageIndex.value = 1
  syncRoute()
}

function toggleTag(tag: string) {
  selectedTag.value = selectedTag.value === tag ? '' : tag
  pageIndex.value = 1
  syncRoute()
}

function onPageChange(payload: { pageIndex: number }) {
  pageIndex.value = payload.pageIndex
  syncRoute()
}

function toggleFeatured() {
  featuredOnly.value = !featuredOnly.value
  pageIndex.value = 1
  syncRoute()
}

onMounted(() => {
  void postStore.loadCategories()
})

watch(
  () => route.query,
  () => {
    readRoute()
    void load()
  },
  { immediate: true },
)

watchDebounced(
  search,
  (value) => {
    if (value.trim() === queryString(route.query.q)) return
    pageIndex.value = 1
    syncRoute()
  },
  { debounce: 300 },
)
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">ARTICLES &amp; NOTES</span>
        <h1>文章与随记</h1>
        <p>深度文章、每日 AI 速递与每周汇总分层展示，避免高频短讯淹没长文。</p>
      </div>
      <router-link class="stream-link" to="/archives">按时间翻阅 →</router-link>
    </header>

    <api-status :loading="postStore.listingLoading" :error="postStore.listingError" @retry="load" />

    <div class="posts-layout">
      <div>
        <div class="filter-bar">
          <div class="filter-tabs" aria-label="文章分类">
            <v-button
              v-for="item in categories"
              :key="item"
              variant="ghost"
              :class="{ active: category === item }"
              @click="setCategory(item)"
            >
              {{ item }}
            </v-button>
          </div>
          <label class="search-field">
            <v-input
              id="article-search"
              v-model="search"
              size="sm"
              prefix-icon="search"
              aria-label="搜索文章内容"
              placeholder="找一篇文章"
              clearable
            />
          </label>
        </div>

        <div class="filter-tabs content-type-tabs" aria-label="内容类型">
          <v-button
            v-for="item in contentTypeOptions"
            :key="item.label"
            variant="ghost"
            size="sm"
            :class="{ active: contentType === item.value }"
            @click="setContentType(item.value)"
          >
            {{ item.label }}
          </v-button>
          <v-button
            variant="ghost"
            size="sm"
            :class="{ active: featuredOnly }"
            @click="toggleFeatured"
          >
            仅看精选
          </v-button>
        </div>

        <div v-if="selectedTag" class="active-tag-bar">
          <span>
            已按标签筛选：<strong>{{ selectedTag }}</strong>
          </span>
          <v-button variant="ghost" size="sm" @click="toggleTag(selectedTag)">清除标签</v-button>
        </div>

        <div v-if="showEditorial || postStore.listing.items.length" class="article-surface">
          <router-link
            v-if="showEditorial"
            class="article-row editorial-article"
            to="/posts/agent-engineering-12-steps"
          >
            <div class="post-meta">
              <span class="cat-pill">工程实践 · 专题解读</span>
              <time>2026-10-20</time>
            </div>
            <h2>读懂 Agent 工程师 12 步学习路线</h2>
            <p>为什么状态、权限和执行轨迹，比再写一个聊天机器人更值得练习？附完整跟做教程。</p>
          </router-link>

          <router-link
            v-for="post in postStore.listing.items"
            :key="post.slug"
            class="article-row"
            :class="{
              'is-featured': post.featured,
              'is-brief': post.contentType === 'AI_BRIEF',
              'is-digest': post.contentType === 'WEEKLY_DIGEST',
            }"
            :to="`/posts/${post.slug}`"
          >
            <div class="post-meta">
              <post-badges
                :category="post.category"
                :content-type="post.contentType"
                :featured="post.featured"
                :source="post.source"
              />
              <time>{{ post.date.slice(0, 10) }}</time>
            </div>
            <h2>{{ post.title }}</h2>
            <p>{{ post.summary }}</p>
            <div v-if="post.tags.length" class="tag-row">
              <button
                v-for="tag in post.tags"
                :key="tag"
                type="button"
                class="tech-tag tag-link"
                @click.prevent="toggleTag(tag)"
              >
                {{ tag }}
              </button>
            </div>
          </router-link>
        </div>

        <div
          v-else-if="!postStore.listingLoading && !postStore.listingError && !showEditorial"
          class="empty-state"
        >
          <v-icon name="search" :size="25" />
          <h2>没有找到这篇记录</h2>
          <p>换个关键词，或者查看全部文章。</p>
          <v-button variant="outline" @click="resetFilters">清除筛选</v-button>
        </div>

        <div v-if="postStore.listing.total > PAGE_SIZE" class="pagination-bar">
          <v-pagination
            :page-index="postStore.listing.pageIndex"
            :page-size="postStore.listing.pageSize"
            :total="postStore.listing.total"
            @change="onPageChange"
          />
        </div>
      </div>

      <aside class="posts-sidebar">
        <div v-if="pageTags.length" class="side-box">
          <h3>本页标签</h3>
          <div class="tag-row">
            <v-button
              v-for="tag in pageTags"
              :key="tag"
              variant="ghost"
              size="sm"
              class="tag-filter-btn"
              :class="{ 'is-active': selectedTag === tag }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </v-button>
          </div>
        </div>

        <div class="side-box">
          <h3>系统学习专题</h3>
          <div class="side-links">
            <router-link
              v-for="topic in topics"
              :key="topic.slug"
              class="side-link-item"
              :to="`/learn/${topic.slug}`"
            >
              <span>{{ topic.title }}</span>
              <span class="side-link-cat">{{ topic.category }}</span>
            </router-link>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
