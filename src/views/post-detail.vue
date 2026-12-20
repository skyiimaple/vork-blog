<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { VCollapsible } from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import BlogProse from '../components/blog-prose.vue'
import PostBadges from '@/components/post-badges.vue'
import ReadingShell from '../components/reading-shell.vue'
import { siteConfig } from '../config'
import { applyPageMeta } from '@/composables/use-page-meta'
import { renderPost } from '../utils/posts'
import { scrollToId } from '../utils/scroll-pane'
import { usePostStore } from '@/stores/post-store'
import NotFound from './not-found.vue'

const route = useRoute()
const postStore = usePostStore()
const tocOpen = ref(false)
const post = computed(() => postStore.currentPost)
const rendered = computed(() => (post.value?.body ? renderPost(post.value.body) : null))

watch(
  () => String(route.params.slug ?? ''),
  (slug) => {
    if (!slug) return
    void postStore.loadPost(slug)
  },
  { immediate: true },
)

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
            <img :src="siteConfig.mark" alt="" />
            <span>{{ post.author || siteConfig.author }}</span>
            <span>·</span>
            <time>{{ post.date }}</time>
            <span>·</span>
            <span>{{ Math.max(1, Math.ceil(post.body.length / 400)) }} 分钟阅读</span>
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
            <router-link to="/posts">返回文章列表</router-link>
          </div>
        </div>
      </article>
    </reading-shell>
  </template>
  <p v-else-if="postStore.detailLoading" class="empty-state">文章还没载入。</p>
  <not-found v-else-if="postStore.detailMissing" />
</template>
