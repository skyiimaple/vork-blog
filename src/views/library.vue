<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VButton, VInput, VPagination } from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import {
  fetchFileGroups,
  fetchFiles,
  fileViewPath,
  type FileGroup,
  type PublicFile,
} from '@/api/files'
import { applyPageMeta } from '@/composables/use-page-meta'

const PAGE_SIZE = 20
const route = useRoute()
const router = useRouter()
const groups = ref<FileGroup[]>([])
const files = ref<PublicFile[]>([])
const total = ref(0)
const loading = ref(true)
const error = ref('')
const folder = ref('')
const search = ref('')
const pageIndex = ref(1)

const grouped = computed(() => {
  const buckets = new Map<string, PublicFile[]>()
  for (const file of files.value) {
    const key = file.folder || '未分组'
    const list = buckets.get(key) ?? []
    list.push(file)
    buckets.set(key, list)
  }
  return [...buckets.entries()]
})

function queryString(value: unknown): string {
  return typeof value === 'string' ? value : Array.isArray(value) ? String(value[0] ?? '') : ''
}

function readRoute() {
  folder.value = queryString(route.query.folder)
  search.value = queryString(route.query.q)
  pageIndex.value = Math.max(1, Number(queryString(route.query.page)) || 1)
}

function syncRoute() {
  const query: Record<string, string> = {}
  if (folder.value) query.folder = folder.value
  if (search.value.trim()) query.q = search.value.trim()
  if (pageIndex.value > 1) query.page = String(pageIndex.value)
  void router.replace({ path: '/library', query })
}

async function load() {
  loading.value = true
  error.value = ''
  applyPageMeta({
    title: '资料库',
    description: '浏览已公开的学习资料、面试手册、图示与附件。',
    path: route.fullPath,
  })
  try {
    const [groupList, page] = await Promise.all([
      fetchFileGroups(),
      fetchFiles({
        pageIndex: pageIndex.value,
        pageSize: PAGE_SIZE,
        folder: folder.value || undefined,
        q: search.value.trim() || undefined,
      }),
    ])
    groups.value = groupList
    files.value = page.list
    total.value = page.total
  } catch (reason) {
    files.value = []
    total.value = 0
    error.value = reason instanceof Error ? reason.message : '资料库暂时加载不到。'
  } finally {
    loading.value = false
  }
}

function setFolder(next: string) {
  folder.value = next
  pageIndex.value = 1
  syncRoute()
}

function onSearch() {
  pageIndex.value = 1
  syncRoute()
}

function onPageChange(payload: { pageIndex: number }) {
  pageIndex.value = payload.pageIndex
  syncRoute()
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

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
        <span class="page-eyebrow">PUBLIC FILE LIBRARY</span>
        <h1>资料库</h1>
        <p>这里只展示管理员设为公开的文件。教程、面试手册、图示和练习附件都通过接口读取。</p>
      </div>
      <router-link class="stream-link" to="/learn">返回学习专题 →</router-link>
    </header>

    <api-status :loading="loading" :error="error" loading-text="正在加载资料库…" @retry="load" />

    <div class="filter-bar">
      <div class="filter-tabs" aria-label="资料分组">
        <v-button variant="ghost" :class="{ active: !folder }" @click="setFolder('')"
          >全部</v-button
        >
        <v-button
          v-for="item in groups"
          :key="item.folder"
          variant="ghost"
          :class="{ active: folder === item.folder }"
          @click="setFolder(item.folder)"
        >
          {{ item.folder }} · {{ item.count }}
        </v-button>
      </div>
      <label class="search-field">
        <v-input
          id="library-search"
          v-model="search"
          size="sm"
          prefix-icon="search"
          aria-label="搜索公开文件"
          placeholder="按文件名或路径搜索"
          clearable
          @keyup.enter="onSearch"
        />
      </label>
    </div>

    <p v-if="!loading && !error && !files.length" class="empty-state" role="status">
      当前没有可公开阅读的文件。若刚完成发布，请确认服务端已导入并公开这些资料。
    </p>

    <section
      v-for="[group, items] in grouped"
      v-else-if="files.length"
      :key="group"
      class="library-group"
    >
      <h2>{{ group }}</h2>
      <ul class="library-list">
        <li v-for="file in items" :key="file.id">
          <router-link :to="fileViewPath(file)">
            <strong>{{ file.name }}</strong>
            <span
              >{{ file.relativePath || '未设置路径' }} · {{ file.extension || '文件' }} ·
              {{ formatSize(file.sizeBytes) }}</span
            >
          </router-link>
        </li>
      </ul>
    </section>

    <v-pagination
      v-if="total > PAGE_SIZE"
      :page-index="pageIndex"
      :page-size="PAGE_SIZE"
      :total="total"
      @change="onPageChange"
    />
  </div>
</template>

<style scoped>
.library-group {
  margin: 28px 0;
}
.library-group h2 {
  margin: 0 0 12px;
  font-size: 16px;
}
.library-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.library-list a {
  display: grid;
  gap: 4px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  color: inherit;
}
.library-list span {
  color: var(--muted);
  font-size: 12px;
}
</style>
