<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { watchDebounced } from '@vueuse/core'
import { VButton, VIcon, VInput, VPagination } from 'vork-ui'
import { BOOKMARK_PAGE_SIZE, bookmarkCategoryLabel } from '@/api/blog-cms'
import { applyPageMeta } from '@/composables/use-page-meta'
import { useSiteStore } from '@/stores/site-store'

const PAGE_SIZE = BOOKMARK_PAGE_SIZE
const route = useRoute()
const router = useRouter()
const siteStore = useSiteStore()

const search = ref('')
const collectionCategory = ref('全部')
const pageIndex = ref(1)

const CATEGORY_META: Record<string, { label: string; icon: string }> = {
  github: { label: 'GitHub', icon: 'github' },
  huggingface: { label: 'Hugging Face', icon: 'brain-circuit' },
  skill: { label: 'Skill', icon: 'wand-sparkles' },
}

const listing = computed(() => siteStore.bookmarkListing)
const projects = computed(() => listing.value.list)
const gridKey = computed(
  () => `${listing.value.pageIndex}:${collectionCategory.value}:${search.value.trim()}`,
)

function categoryLabel(value: string) {
  if (value === '全部') return value
  return CATEGORY_META[value]?.label ?? bookmarkCategoryLabel(value)
}

function categoryIcon(value: string) {
  return CATEGORY_META[value]?.icon ?? 'github'
}

function queryString(value: unknown): string {
  return typeof value === 'string' ? value : Array.isArray(value) ? String(value[0] ?? '') : ''
}

function readRoute() {
  search.value = queryString(route.query.q)
  collectionCategory.value = queryString(route.query.category) || '全部'
  pageIndex.value = Math.max(1, Number(queryString(route.query.page)) || 1)
}

function listingQuery() {
  return {
    pageIndex: pageIndex.value,
    pageSize: PAGE_SIZE,
    category: collectionCategory.value === '全部' ? undefined : collectionCategory.value,
    q: search.value.trim() || undefined,
  }
}

function syncRoute(replace = true) {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.q = search.value.trim()
  if (collectionCategory.value !== '全部') query.category = collectionCategory.value
  if (pageIndex.value > 1) query.page = String(pageIndex.value)
  const navigate = replace ? router.replace : router.push
  void navigate({ path: '/collection', query })
}

async function load() {
  applyPageMeta({
    title: '开源书签',
    description: '平时收集的优秀仓库与实践项目。',
    path: route.fullPath,
  })
  await siteStore.loadBookmarkListing(listingQuery())
}

function resetFilters() {
  search.value = ''
  collectionCategory.value = '全部'
  pageIndex.value = 1
  syncRoute()
}

function setCategory(item: string) {
  collectionCategory.value = item
  pageIndex.value = 1
  syncRoute()
}

function onPageChange(payload: { pageIndex: number }) {
  pageIndex.value = payload.pageIndex
  syncRoute()
}

function formatAdded(date: string) {
  return date.replace(/-/g, '.').slice(0, 10)
}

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
        <span class="page-eyebrow">OPEN SOURCE BOOKMARKS</span>
        <h1>开源书签</h1>
        <p>
          日常研究与周报沉淀的 GitHub、Hugging Face 与 Agent Skill
          开源书签；我自己的工程代表作请查看
          <router-link to="/works" class="inline-accent-link">作品页面 →</router-link>
        </p>
      </div>
      <router-link to="/works" class="stream-link">查看我的代表作品 →</router-link>
    </header>

    <div class="collection-toolbar">
      <div class="filter-tabs" aria-label="项目分类">
        <v-button
          v-for="item in siteStore.bookmarkCategories"
          :key="item"
          variant="ghost"
          :class="{ active: collectionCategory === item }"
          @click="setCategory(item)"
        >
          {{ categoryLabel(item) }}
        </v-button>
      </div>
      <label class="search-field">
        <v-input
          v-model="search"
          size="sm"
          prefix-icon="search"
          aria-label="搜索开源项目"
          placeholder="搜索项目或方向"
          clearable
        />
      </label>
    </div>

    <div
      class="collection-results"
      :class="{
        'is-refreshing': siteStore.bookmarkListingLoading && siteStore.bookmarkListingReady,
      }"
      :aria-busy="siteStore.bookmarkListingLoading"
    >
      <transition name="collection-page" mode="out-in">
        <div v-if="projects.length" :key="gridKey" class="project-grid">
          <a
            v-for="project in projects"
            :key="project.url"
            class="project-card"
            :href="project.url"
            target="_blank"
            rel="noreferrer"
          >
            <div class="project-top">
              <span class="project-avatar">{{ project.initial }}</span>
              <v-icon :name="categoryIcon(project.category)" :size="17" />
            </div>
            <h2>{{ project.name }}</h2>
            <p>{{ project.description }}</p>
            <div class="project-bottom">
              <span class="case-badge">{{ categoryLabel(project.category) }}</span>
              <span>{{ formatAdded(project.added) }} 收录</span>
            </div>
          </a>
        </div>

        <div
          v-else-if="siteStore.bookmarkListingReady"
          :key="`empty-${gridKey}`"
          class="empty-state"
        >
          <v-icon name="sliders-horizontal" :size="25" />
          <h2>这个方向还没有匹配的项目</h2>
          <p>试试其他关键词或分类。</p>
          <v-button variant="outline" @click="resetFilters">查看全部</v-button>
        </div>
      </transition>
    </div>

    <div v-if="listing.total > PAGE_SIZE" class="pagination-bar">
      <v-pagination
        :page-index="listing.pageIndex"
        :page-size="listing.pageSize"
        :total="listing.total"
        @change="onPageChange"
      />
    </div>

    <p class="collection-footnote">项目卡片会在新窗口打开原仓库。</p>
  </div>
</template>
