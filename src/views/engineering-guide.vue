<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VCollapsible, VSelect, type SelectValue } from 'vork-ui'
import BlogProse from '../components/blog-prose.vue'
import ReadingShell from '../components/reading-shell.vue'
import { siteConfig } from '../config'
import {
  engineeringChapters,
  engineeringHref,
  getEngineeringChapter,
} from '../data/agent-engineering'
import { renderPost } from '../utils/posts'
import { scrollToId } from '../utils/scroll-pane'
import NotFound from './not-found.vue'

const route = useRoute()
const router = useRouter()
const slug = computed(() => String(route.params.chapter || 'interpretation'))
const chapter = shallowRef<Awaited<ReturnType<typeof getEngineeringChapter>>>()
const loading = ref(true)
const failed = ref(false)
const tocOpen = ref(false)

const chapterOptions = engineeringChapters.map((item) => ({
  label: item.title,
  value: item.slug,
}))

const rendered = computed(() =>
  chapter.value ? renderPost(chapter.value.body.replace(/^# [^\n]+\r?\n+/, '')) : undefined,
)
const headings = computed(
  () => rendered.value?.headings.filter((heading) => heading.level === 2) ?? [],
)
const position = computed(() =>
  engineeringChapters.findIndex((item) => item.slug === chapter.value?.slug),
)
const previous = computed(() => engineeringChapters[position.value - 1])
const following = computed(() => engineeringChapters[position.value + 1])

watch(
  slug,
  async (value, _old, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    loading.value = true
    tocOpen.value = false
    failed.value = false
    try {
      const result = await getEngineeringChapter(value)
      if (active) chapter.value = result
    } catch {
      if (active) {
        failed.value = true
        chapter.value = undefined
      }
    } finally {
      if (active) {
        loading.value = false
        document.title = `${failed.value ? '教程载入失败' : chapter.value?.title || '资料不存在'} · ${siteConfig.title}`
      }
    }
  },
  { immediate: true },
)

watch(
  [loading, () => route.hash],
  async ([isLoading, hash]) => {
    if (isLoading || !chapter.value || !hash) return
    await nextTick()
    const id = hash.slice(1)
    if (/^section-\d+$/.test(id)) scrollToId(id, 'auto')
  },
  { flush: 'post' },
)

function selectChapter(value: SelectValue) {
  const nextSlug = String(value)
  if (engineeringChapters.some((item) => item.slug === nextSlug)) {
    void router.push(engineeringHref(nextSlug))
  }
}
</script>

<template>
  <p v-if="loading" class="empty-state" role="status">正在载入实战教程…</p>
  <p v-else-if="failed" class="empty-state" role="alert">教程载入失败，请刷新后重试。</p>
  <template v-else-if="chapter && rendered">
    <div class="breadcrumb">
      <router-link to="/learn">学习与实践</router-link><span>/</span>
      <router-link to="/learn/agent-engineering">Agent 工程师 · 12 步实战</router-link>
    </div>
    <reading-shell :title="chapter.title" storage-key="vork-blog:engineering-toc">
      <template #toc>
        <nav class="article-toc" aria-label="本篇目录">
          <router-link class="toc-back" to="/learn/agent-engineering">← 全部实战章节</router-link>
          <span class="small-label">本篇目录</span>
          <a v-for="heading in headings" :key="heading.id" :href="`#${heading.id}`">
            {{ heading.text }}
          </a>
        </nav>
      </template>

      <article>
        <header class="article-header">
          <span class="eyebrow">{{ chapter.kind }} · 2026.10.20</span>
          <h1>{{ chapter.title }}</h1>
          <p class="article-deck">{{ chapter.description }}</p>
        </header>
        <div class="lesson-select">
          <span>学习章节</span>
          <v-select
            :model-value="chapter.slug"
            :options="chapterOptions"
            aria-label="选择学习章节"
            @update:model-value="selectChapter"
          />
        </div>
        <v-collapsible
          v-if="headings.length"
          v-model:open="tocOpen"
          class="mobile-toc"
          title="本篇目录"
          :trigger-aria-label="tocOpen ? '收起本篇目录' : '展开本篇目录'"
        >
          <nav aria-label="本篇目录">
            <a
              v-for="heading in headings"
              :key="heading.id"
              :href="`#${heading.id}`"
              @click="tocOpen = false"
            >
              {{ heading.text }}
            </a>
          </nav>
        </v-collapsible>
        <blog-prose :segments="rendered.segments" prose-class="engineering-prose" />
        <nav class="lesson-pagination" aria-label="前后章节">
          <router-link v-if="previous" :to="engineeringHref(previous.slug)">
            ← {{ previous.title }}
          </router-link>
          <router-link v-if="following" :to="engineeringHref(following.slug)">
            {{ following.title }} →
          </router-link>
        </nav>
      </article>
    </reading-shell>
  </template>
  <not-found v-else />
</template>

<style scoped>
.lesson-select {
  display: grid;
  gap: 10px;
  margin-bottom: 28px;
  color: var(--muted);
  font-size: 13px;
}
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
.lesson-pagination {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 16px;
  border-top: 1px solid var(--line);
  margin-top: 40px;
  padding-top: 24px;
  color: var(--blue);
  font-size: 13px;
}
</style>
