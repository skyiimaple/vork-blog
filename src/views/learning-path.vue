<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { VCollapsible } from 'vork-ui'
import BlogProse from '../components/blog-prose.vue'
import ReadingShell from '../components/reading-shell.vue'
import { siteConfig } from '../config'
import { getLearningChapter, learningChapters } from '../data/learning-path'
import { renderPost } from '../utils/posts'
import { scrollToId } from '../utils/scroll-pane'
import NotFound from './not-found.vue'

const route = useRoute()
const chapter = shallowRef<Awaited<ReturnType<typeof getLearningChapter>>>()
const loading = ref(true)
const failed = ref(false)
const tocOpen = ref(false)

watch(
  () => route.params.chapter,
  async (slug, _previous, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    loading.value = true
    failed.value = false
    tocOpen.value = false
    try {
      const result = await getLearningChapter(String(slug))
      if (active) chapter.value = result
    } catch {
      if (active) {
        failed.value = true
        chapter.value = undefined
      }
    } finally {
      if (active) loading.value = false
    }
  },
  { immediate: true },
)

const rendered = computed(() => {
  if (!chapter.value) return undefined
  const result = renderPost(chapter.value.body)
  const segments = result.segments.map((seg) => {
    if (seg.kind !== 'html') return seg
    const doc = new DOMParser().parseFromString(seg.html, 'text/html')
    for (const image of doc.querySelectorAll('img')) {
      image.setAttribute('loading', 'lazy')
      image.setAttribute('decoding', 'async')
    }
    return { kind: 'html' as const, html: doc.body.innerHTML }
  })
  return { ...result, segments }
})

const headings = computed(() => rendered.value?.headings.filter((h) => h.level === 2) ?? [])

watchEffect(() => {
  document.title = `${failed.value ? '学习资料载入失败' : (chapter.value?.title ?? '资料不存在')} · ${siteConfig.title}`
})

watch(
  [loading, () => route.hash],
  async ([isLoading, hash]) => {
    if (isLoading || !hash || !chapter.value) return
    await nextTick()
    // Only generated heading IDs are accepted; never use the hash as a CSS selector.
    const id = hash.slice(1)
    if (/^section-\d+$/.test(id)) scrollToId(id, 'auto')
  },
  { flush: 'post' },
)

function scrollToHeading(id: string) {
  scrollToId(id, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')
  tocOpen.value = false
}
</script>

<template>
  <p v-if="loading" class="empty-state" role="status">正在载入学习资料…</p>
  <p v-else-if="failed" class="empty-state" role="alert">学习资料载入失败，请刷新后重试。</p>
  <template v-else-if="chapter && rendered">
    <div class="breadcrumb">
      <router-link to="/learn">学习与实践</router-link><span>/</span>
      <router-link to="/learn/agent-roadmap">Agent 学习路线</router-link>
    </div>
    <reading-shell :title="chapter.title" storage-key="vork-blog:roadmap-toc">
      <template #toc>
        <nav class="article-toc" aria-label="本篇目录">
          <router-link class="toc-back" to="/learn/agent-roadmap">← 返回学习路线</router-link>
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
          <span class="eyebrow">学习路线 · 2026.10.18 整理</span>
          <h1>{{ chapter.title }}</h1>
          <p class="article-deck">{{ chapter.description }}</p>
        </header>
        <nav class="chapter-nav" aria-label="学习路线章节">
          <router-link
            v-for="item in learningChapters"
            :key="item.slug"
            :to="`/learn/roadmap/${item.slug}`"
            :aria-current="item.slug === chapter.slug ? 'page' : undefined"
          >
            {{ item.title }}
          </router-link>
        </nav>
        <v-collapsible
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
        <blog-prose :segments="rendered.segments" prose-class="roadmap-prose" />
      </article>
    </reading-shell>
  </template>
  <not-found v-else />
</template>

<style scoped>
.chapter-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 32px;
}
.chapter-nav a {
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--muted);
  font-size: 12px;
}
.chapter-nav a[aria-current='page'] {
  background: var(--soft);
  color: var(--blue);
  border-color: var(--blue);
}
.chapter-nav a:focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 3px;
}
.roadmap-prose :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 10px;
  margin: 22px 0;
}
.roadmap-prose :deep(h2),
.roadmap-prose :deep(h3) {
  scroll-margin-top: 100px;
}
.roadmap-prose :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
}
.roadmap-prose :deep(a) {
  overflow-wrap: anywhere;
}
.roadmap-prose :deep(h3) {
  margin-top: 36px;
}
@media (prefers-reduced-motion: reduce) {
  :deep(*) {
    scroll-behavior: auto;
  }
}
</style>
