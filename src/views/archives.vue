<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VButton, VPagination } from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import PostBadges from '@/components/post-badges.vue'
import { applyPageMeta } from '@/composables/use-page-meta'
import { usePostStore } from '@/stores/post-store'
import { useSiteStore } from '@/stores/site-store'
import { formatArchiveDateTime } from '@/utils/posts'

const PAGE_SIZE = 20
const route = useRoute()
const router = useRouter()
const postStore = usePostStore()
const siteStore = useSiteStore()
const pageIndex = ref(1)
const year = ref('')

const years = computed(() => {
  if (postStore.archiveYears.length) {
    return postStore.archiveYears.map((item) => String(item.year))
  }
  const current = new Date().getFullYear()
  return [current, current - 1, current - 2, current - 3].map(String)
})

const grouped = computed(() => {
  const groups = new Map<string, typeof postStore.archive.items>()
  for (const post of postStore.archive.items) {
    const key = post.date.slice(0, 4) || '未知'
    const list = groups.get(key) ?? []
    list.push(post)
    groups.set(key, list)
  }
  return [...groups.entries()]
})

function queryString(value: unknown): string {
  return typeof value === 'string' ? value : Array.isArray(value) ? String(value[0] ?? '') : ''
}

function yearRange(value: string) {
  if (!value) return {}
  return {
    from: `${value}-01-01T00:00:00+08:00`,
    to: `${value}-12-31T23:59:59+08:00`,
  }
}

function readRoute() {
  pageIndex.value = Math.max(1, Number(queryString(route.query.page)) || 1)
  year.value = queryString(route.query.year)
}

function syncRoute() {
  const query: Record<string, string> = {}
  if (year.value) query.year = year.value
  if (pageIndex.value > 1) query.page = String(pageIndex.value)
  void router.replace({ path: '/archives', query })
}

async function load() {
  applyPageMeta({
    title: '归档',
    description: '按时间分页浏览已发布文章，无需一次加载全部目录。',
    path: route.fullPath,
  })
  await postStore.loadArchives({
    pageIndex: pageIndex.value,
    pageSize: PAGE_SIZE,
    ...yearRange(year.value),
  })
}

function setYear(value: string) {
  year.value = year.value === value ? '' : value
  pageIndex.value = 1
  syncRoute()
}

function onPageChange(payload: { pageIndex: number }) {
  pageIndex.value = payload.pageIndex
  syncRoute()
}

onMounted(() => {
  void postStore.loadCategories()
  void postStore.loadArchiveYears()
  void siteStore.loadBlogConfig()
})

watch(
  () => route.query,
  () => {
    readRoute()
    void load()
  },
  { immediate: true },
)
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">TIME ARCHIVES</span>
        <h1>文章时间归档</h1>
        <p>{{ siteStore.blogConfig.archiveSubtitle }}</p>
      </div>
      <router-link class="stream-link" to="/posts">按分类浏览 →</router-link>
    </header>

    <api-status
      :loading="postStore.archiveLoading && !postStore.archiveReady"
      :error="postStore.archiveError"
      loading-text="正在加载归档…"
      @retry="load"
    />

    <div class="filter-tabs archive-year-tabs" aria-label="按年份筛选">
      <v-button variant="ghost" size="sm" :class="{ active: !year }" @click="setYear('')">
        全部年份
      </v-button>
      <v-button
        v-for="item in years"
        :key="item"
        variant="ghost"
        size="sm"
        :class="{ active: year === item }"
        @click="setYear(item)"
      >
        {{ item }}
      </v-button>
    </div>

    <div class="posts-layout">
      <div class="archive-years-stack">
        <section v-for="[groupYear, posts] in grouped" :key="groupYear" class="archive-year">
          <h2>
            {{ groupYear }} 年
            <span>(本页 {{ posts.length }} 篇)</span>
          </h2>
          <div class="article-surface">
            <router-link
              v-for="post in posts"
              :key="post.slug"
              class="archive-row"
              :to="`/posts/${post.slug}`"
            >
              <time>{{ formatArchiveDateTime(post.date) }}</time>
              <span class="archive-title">{{ post.title }}</span>
              <post-badges :category="post.category" :content-type="post.contentType" />
            </router-link>
          </div>
        </section>
        <div v-if="postStore.archiveReady && !postStore.archive.items.length" class="empty-state">
          <h2>这一年还没有公开文章</h2>
          <p>换个年份，或回到全部归档。</p>
        </div>
        <div v-if="postStore.archive.total > PAGE_SIZE" class="pagination-bar">
          <v-pagination
            :page-index="postStore.archive.pageIndex"
            :page-size="postStore.archive.pageSize"
            :total="postStore.archive.total"
            @change="onPageChange"
          />
        </div>
      </div>

      <aside class="posts-sidebar">
        <div class="side-box">
          <h3>分类入口</h3>
          <div class="side-links">
            <router-link
              v-for="name in postStore.categoryNames"
              :key="name"
              class="side-link-item"
              :to="{ path: '/posts', query: { category: name } }"
            >
              <span>{{ name }}</span>
              <span class="side-link-cat">浏览</span>
            </router-link>
            <p
              v-if="postStore.categoriesReady && !postStore.categoryNames.length"
              class="muted-note"
            >
              分类字典加载后会显示在这里。
            </p>
          </div>
        </div>
        <div class="side-box">
          <h3>归档统计</h3>
          <p class="muted-note">当前筛选共 {{ postStore.archive.total }} 篇已发布文章。</p>
        </div>
      </aside>
    </div>
  </div>
</template>
