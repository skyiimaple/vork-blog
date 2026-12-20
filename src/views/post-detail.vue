<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { VCollapsible } from 'vork-ui'
import BlogProse from '../components/blog-prose.vue'
import ReadingShell from '../components/reading-shell.vue'
import { siteConfig } from '../config'
import { renderPost } from '../utils/posts'
import { scrollToId } from '../utils/scroll-pane'
import { usePostStore } from '@/stores/post-store'
import NotFound from './not-found.vue'

const route = useRoute()
const postStore = usePostStore()
const tocOpen = ref(false)
const post = computed(() => postStore.posts.find((p) => p.slug === route.params.slug))
const rendered = computed(() => (post.value ? renderPost(post.value.body) : null))

const currentIndex = computed(() => postStore.posts.findIndex((p) => p.slug === route.params.slug))
const previousPost = computed(() =>
  currentIndex.value > 0 ? postStore.posts[currentIndex.value - 1] : null,
)
const nextPost = computed(() =>
  currentIndex.value >= 0 && currentIndex.value < postStore.posts.length - 1
    ? postStore.posts[currentIndex.value + 1]
    : null,
)

watchEffect(() => {
  document.title = `${post.value?.title || '文章不存在'} · ${siteConfig.title}`
})

function scrollToHeading(id: string) {
  scrollToId(id, 'smooth')
  tocOpen.value = false
}
</script>

<template>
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
          <span class="cat-pill">{{ post.category }}</span>
          <h1>{{ post.title }}</h1>
          <p class="article-deck">{{ post.summary }}</p>
          <div class="article-byline">
            <img :src="siteConfig.mark" alt="" />
            <span>{{ post.author || siteConfig.author }}</span>
            <span>·</span>
            <time>{{ post.date }}</time>
            <span>·</span>
            <span>{{ Math.max(1, Math.ceil(post.body.length / 400)) }} 分钟阅读</span>
          </div>
          <div v-if="post.tags.length" class="tag-row article-header-tags">
            <span v-for="tag in post.tags" :key="tag" class="tech-tag">{{ tag }}</span>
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

        <div class="author-bridge">
          <div class="author-bridge-info">
            <img :src="siteConfig.mark" alt="" width="40" height="40" />
            <div>
              <strong>关于作者 {{ siteConfig.author }}</strong>
              <p>{{ siteConfig.role }} · 维护 Vork Monorepo 与 vork-ui</p>
            </div>
          </div>
          <div class="author-bridge-actions">
            <router-link to="/works" class="utility-btn">代表作品</router-link>
            <router-link to="/about" class="dossier-primary-cta author-bridge-cta">
              查看履历 →
            </router-link>
          </div>
        </div>

        <div class="article-ending">
          <p>写下来，是为了下一次更从容。</p>
          <div class="article-ending-links">
            <router-link v-if="previousPost" :to="`/posts/${previousPost.slug}`">
              ← 上一篇：{{ previousPost.title }}
            </router-link>
            <router-link to="/posts">返回文章列表</router-link>
            <router-link v-if="nextPost" :to="`/posts/${nextPost.slug}`">
              下一篇：{{ nextPost.title }} →
            </router-link>
          </div>
        </div>
      </article>
    </reading-shell>
  </template>
  <p v-else-if="!postStore.ready" class="empty-state">文章还没载入。</p>
  <not-found v-else />
</template>
