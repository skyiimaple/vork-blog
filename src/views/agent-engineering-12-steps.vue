<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VCollapsible } from 'vork-ui'
import { fetchLibraryText, FileNotFoundError } from '@/api/files'
import ApiStatus from '@/components/api-status.vue'
import BlogProse from '@/components/blog-prose.vue'
import ReadingShell from '@/components/reading-shell.vue'
import { applyPageMeta } from '@/composables/use-page-meta'
import { renderPost } from '@/utils/posts'
import { scrollToId } from '@/utils/scroll-pane'
import NotFound from './not-found.vue'

const TITLE = '读懂 Agent 工程师 12 步学习路线'
const DESCRIPTION = '从会调用模型，到能恢复、能约束、能评测的系统。'
const LIBRARY_PATH = 'content/agent-engineering/interpretation.md'
const PAGE_PATH = '/posts/agent-engineering-12-steps'

const loading = ref(true)
const error = ref('')
const missing = ref(false)
const body = ref('')
const tocOpen = ref(false)

const rendered = computed(() =>
  body.value ? renderPost(body.value.replace(/^# [^\n]+\r?\n+/, '')) : null,
)
const headings = computed(
  () => rendered.value?.headings.filter((heading) => heading.level === 2) ?? [],
)

async function load() {
  loading.value = true
  error.value = ''
  missing.value = false
  try {
    body.value = await fetchLibraryText(LIBRARY_PATH)
  } catch (reason) {
    body.value = ''
    if (reason instanceof FileNotFoundError) missing.value = true
    else error.value = reason instanceof Error ? reason.message : '正文暂时加载不到。'
  } finally {
    loading.value = false
  }
}

function scrollToHeading(id: string) {
  scrollToId(id, 'smooth')
  tocOpen.value = false
}

onMounted(() => {
  applyPageMeta({
    title: TITLE,
    description: DESCRIPTION,
    type: 'article',
    path: PAGE_PATH,
  })
  void load()
})
</script>

<template>
  <api-status :loading="loading" :error="error" loading-text="正在载入 12 步正文…" @retry="load" />
  <template v-if="rendered">
    <div class="breadcrumb">
      <router-link to="/works">作品</router-link>
      <span>/</span>
      <span>12 步实战体系</span>
    </div>
    <reading-shell :title="TITLE" storage-key="vork-blog:engineering-toc">
      <template #toc>
        <nav class="article-toc" aria-label="本篇目录">
          <router-link class="toc-back" to="/works">← 返回作品</router-link>
          <span class="small-label">本篇目录</span>
          <a
            v-for="heading in headings"
            :key="heading.id"
            :href="`#${heading.id}`"
            @click.prevent="scrollToHeading(heading.id)"
          >
            {{ heading.text }}
          </a>
        </nav>
      </template>

      <article>
        <header class="article-header">
          <span class="page-eyebrow">文章 · 2026.10.20</span>
          <h1>{{ TITLE }}</h1>
          <p class="article-deck">{{ DESCRIPTION }}</p>
        </header>
        <v-collapsible
          v-if="headings.length"
          v-model:open="tocOpen"
          class="mobile-toc"
          title="本篇目录"
          :trigger-aria-label="tocOpen ? '收起本篇目录' : '展开本篇目录'"
        >
          <a
            v-for="heading in headings"
            :key="heading.id"
            :href="`#${heading.id}`"
            @click.prevent="scrollToHeading(heading.id)"
          >
            {{ heading.text }}
          </a>
        </v-collapsible>
        <blog-prose :segments="rendered.segments" prose-class="engineering-prose" />
      </article>
    </reading-shell>
  </template>
  <not-found v-else-if="missing" />
</template>

<style scoped>
.engineering-prose :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  margin: 24px 0;
  border-radius: 10px;
}
.engineering-prose :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
}
.engineering-prose :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
}
.engineering-prose :deep(a) {
  overflow-wrap: anywhere;
}
.engineering-prose :deep(h2),
.engineering-prose :deep(h3) {
  scroll-margin-top: 110px;
}
</style>
