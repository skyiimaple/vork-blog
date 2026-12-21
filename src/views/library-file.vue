<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BlogProse from '@/components/blog-prose.vue'
import HtmlFrame from '@/components/html-frame.vue'
import {
  extensionOf,
  fetchFile,
  fetchFileText,
  fetchLibraryText,
  probeLibraryPath,
  fileContentUrl,
  fileKind,
  FileNotFoundError,
  libraryUrl,
  type PublicFile,
} from '@/api/files'
import { applyPageMeta } from '@/composables/use-page-meta'
import { renderPost } from '@/utils/posts'
import NotFound from './not-found.vue'

const route = useRoute()
const loading = ref(true)
const missing = ref(false)
const error = ref('')
const file = ref<PublicFile>()
const text = ref('')
const relativePath = computed(() => {
  const raw = route.params.pathMatch
  if (Array.isArray(raw)) return raw.join('/')
  return typeof raw === 'string' ? raw : ''
})
const fileId = computed(() => Number(route.params.id) || 0)
const kind = computed(() =>
  file.value
    ? fileKind(file.value.extension, file.value.mimeType)
    : fileKind(extensionOf(relativePath.value)),
)
const title = computed(() => file.value?.name || relativePath.value.split('/').pop() || '资料')
const frameSrc = computed(() => {
  if (file.value?.libraryPath) return libraryUrl(file.value.relativePath || '')
  if (relativePath.value) return libraryUrl(relativePath.value)
  if (file.value) return fileContentUrl(file.value.id)
  return ''
})
const mediaSrc = computed(() => {
  if (file.value?.relativePath) return libraryUrl(file.value.relativePath)
  if (relativePath.value) return libraryUrl(relativePath.value)
  if (file.value) return fileContentUrl(file.value.id)
  return ''
})
const downloadHref = computed(() => {
  if (file.value) return fileContentUrl(file.value.id, true)
  if (relativePath.value) return libraryUrl(relativePath.value, true)
  return ''
})
const rendered = computed(() => {
  if (!text.value) return undefined
  if (kind.value === 'text') {
    const escaped = text.value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    return renderPost(`\`\`\`\n${escaped}\n\`\`\``)
  }
  return renderPost(text.value)
})

watch(
  () => [fileId.value, relativePath.value] as const,
  async (_value, _previous, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    loading.value = true
    missing.value = false
    error.value = ''
    file.value = undefined
    text.value = ''
    try {
      if (fileId.value) {
        const detail = await fetchFile(fileId.value)
        if (!active) return
        file.value = detail
        const nextKind = fileKind(detail.extension, detail.mimeType)
        if (nextKind === 'markdown' || nextKind === 'text')
          text.value = await fetchFileText(detail.id)
      } else if (relativePath.value) {
        const nextKind = fileKind(extensionOf(relativePath.value))
        if (nextKind === 'markdown' || nextKind === 'text') {
          text.value = await fetchLibraryText(relativePath.value)
        } else {
          await probeLibraryPath(relativePath.value)
        }
        if (!active) return
        file.value = {
          id: 0,
          name: relativePath.value.split('/').pop() || relativePath.value,
          relativePath: relativePath.value,
          mimeType: '',
          extension: extensionOf(relativePath.value),
          sizeBytes: 0,
          visibility: 'PUBLIC',
          folder: relativePath.value.split('/')[0] || null,
          createdAt: null,
          updatedAt: null,
          contentPath: '',
          libraryPath: `/api/v1/library/${relativePath.value}`,
        }
      } else {
        missing.value = true
      }
    } catch (reason) {
      if (!active) return
      if (reason instanceof FileNotFoundError) missing.value = true
      else error.value = reason instanceof Error ? reason.message : '资料暂时加载不到。'
    } finally {
      if (active) {
        loading.value = false
        applyPageMeta({
          title: error.value ? '资料暂时加载不到' : missing.value ? '资料不存在' : title.value,
          description: missing.value ? '没有找到这份公开资料。' : `阅读公开资料 ${title.value}`,
          path: route.fullPath,
          robots: missing.value ? 'noindex,follow' : 'index,follow',
        })
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <p v-if="loading" class="empty-state" role="status">正在载入资料…</p>
  <p v-else-if="error" class="empty-state" role="alert">{{ error }}</p>
  <not-found v-else-if="missing" />
  <article v-else class="library-file">
    <div class="breadcrumb">
      <router-link to="/library">资料库</router-link>
      <span>/</span>
      <span>{{ title }}</span>
    </div>
    <header class="article-header">
      <span class="eyebrow">公开资料</span>
      <h1>{{ title }}</h1>
      <p v-if="file?.relativePath" class="article-deck">{{ file.relativePath }}</p>
    </header>
    <p v-if="downloadHref" class="library-download">
      <a :href="downloadHref" rel="noreferrer">下载文件</a>
    </p>
    <blog-prose
      v-if="(kind === 'markdown' || kind === 'text') && rendered"
      :segments="rendered.segments"
    />
    <html-frame
      v-else-if="kind === 'html'"
      :src="frameSrc"
      :title="title"
      sandbox="allow-scripts allow-downloads allow-same-origin"
    />
    <iframe v-else-if="kind === 'pdf'" class="library-pdf" :src="mediaSrc" :title="title" />
    <img
      v-else-if="kind === 'svg' || kind === 'image'"
      class="library-image"
      :src="mediaSrc"
      :alt="title"
    />
    <p v-else class="empty-state">这份资料请下载后查看。</p>
  </article>
</template>

<style scoped>
.library-download {
  margin: 0 0 20px;
}
.library-pdf {
  width: 100%;
  min-height: 80vh;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
}
.library-image {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 10px;
}
</style>
