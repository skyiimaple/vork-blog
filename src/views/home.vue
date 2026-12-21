<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VButton, VIcon } from 'vork-ui'
import ApiStatus from '@/components/api-status.vue'
import EngineerRail from '@/components/engineer-rail.vue'
import PostBadges from '@/components/post-badges.vue'
import { topics } from '@/data/topics'
import { works } from '@/data/works'
import { applyPageMeta } from '@/composables/use-page-meta'
import { siteConfig } from '@/config'
import { usePostStore } from '@/stores/post-store'

const postStore = usePostStore()
const selectedCategory = ref('全部')

const categories = computed(() => ['全部', ...postStore.categoryNames])

const featuredGuides = topics

async function reload() {
  await Promise.all([postStore.loadCategories(), postStore.loadHome(selectedCategory.value)])
}

onMounted(() => {
  applyPageMeta({
    title: '首页',
    description: siteConfig.description,
    path: '/',
  })
  void reload()
})

watch(selectedCategory, () => {
  void postStore.loadHome(selectedCategory.value)
})
</script>

<template>
  <div class="desk-shell">
    <div class="main-stream">
      <api-status :loading="postStore.homeLoading" :error="postStore.homeError" @retry="reload" />

      <section v-if="postStore.featuredPosts.length">
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>精选文章</h2>
            <span class="stream-count">{{ postStore.featuredPosts.length }} 篇</span>
          </div>
          <router-link class="stream-link" to="/posts?featured=true">全部精选 →</router-link>
        </div>
        <div class="article-surface">
          <router-link
            v-for="post in postStore.featuredPosts"
            :key="post.slug"
            class="stream-row is-featured"
            :to="`/posts/${post.slug}`"
          >
            <div class="stream-row-top">
              <div class="stream-row-meta">
                <post-badges
                  :category="post.category"
                  :content-type="post.contentType"
                  :featured="post.featured"
                  :source="post.source"
                />
                <time>{{ post.date.slice(0, 10) }}</time>
              </div>
              <span class="stream-row-cta">阅读 →</span>
            </div>
            <h3>{{ post.title }}</h3>
            <p>{{ post.summary }}</p>
          </router-link>
        </div>
      </section>

      <!-- Live Articles Stream -->
      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>近期深度文章</h2>
            <span v-if="postStore.homeReady" class="stream-count"
              >{{ postStore.deepDives.length }} 篇</span
            >
          </div>
          <router-link class="stream-link" to="/posts?contentType=DEEP_DIVE"
            >全部深度文章 →</router-link
          >
        </div>

        <div
          v-if="categories.length > 1"
          class="filter-tabs home-filter-tabs"
          aria-label="首页文章分类"
        >
          <v-button
            v-for="item in categories"
            :key="item"
            variant="ghost"
            size="sm"
            :class="{ active: selectedCategory === item }"
            @click="selectedCategory = item"
          >
            {{ item }}
          </v-button>
        </div>

        <div class="article-surface">
          <template v-if="postStore.deepDives.length">
            <router-link
              v-for="post in postStore.deepDives"
              :key="post.slug"
              class="stream-row"
              :class="{ 'is-featured': post.featured }"
              :to="`/posts/${post.slug}`"
            >
              <div class="stream-row-top">
                <div class="stream-row-meta">
                  <post-badges
                    :category="post.category"
                    :content-type="post.contentType"
                    :featured="post.featured"
                    :source="post.source"
                  />
                  <time>{{ post.date.slice(0, 10) }}</time>
                </div>
                <span class="stream-row-cta">阅读 →</span>
              </div>
              <h3>{{ post.title }}</h3>
              <p>{{ post.summary }}</p>
              <div v-if="post.tags.length" class="tag-row">
                <span v-for="tag in post.tags.slice(0, 4)" :key="tag" class="tech-tag">{{
                  tag
                }}</span>
              </div>
            </router-link>
          </template>
          <div v-else-if="postStore.homeReady" class="empty-stream">
            <v-icon name="pen-line" :size="20" />
            <p>发布后的深度文章会显示在这里。</p>
          </div>
        </div>
      </section>

      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>AI 速递</h2>
            <span v-if="postStore.homeReady" class="stream-count"
              >{{ postStore.briefs.length }} 篇</span
            >
          </div>
          <router-link class="stream-link" to="/posts?contentType=AI_BRIEF">每日速递 →</router-link>
        </div>
        <div class="article-surface brief-surface">
          <template v-if="postStore.briefs.length">
            <router-link
              v-for="post in postStore.briefs"
              :key="post.slug"
              class="stream-row is-brief"
              :to="`/posts/${post.slug}`"
            >
              <div class="stream-row-top">
                <div class="stream-row-meta">
                  <post-badges
                    :category="post.category"
                    :content-type="post.contentType"
                    :featured="post.featured"
                    :source="post.source"
                  />
                  <time>{{ post.date.slice(0, 10) }}</time>
                </div>
                <span class="stream-row-cta">阅读 →</span>
              </div>
              <h3>{{ post.title }}</h3>
              <p>{{ post.summary }}</p>
            </router-link>
          </template>
          <div v-else-if="postStore.homeReady" class="empty-stream">
            <p>每日 AI 速递会显示在这里，不会淹没深度文章。</p>
          </div>
        </div>
      </section>

      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>每周汇总</h2>
            <span v-if="postStore.homeReady" class="stream-count"
              >{{ postStore.digests.length }} 篇</span
            >
          </div>
          <router-link class="stream-link" to="/posts?contentType=WEEKLY_DIGEST"
            >全部周报 →</router-link
          >
        </div>
        <div class="article-surface">
          <template v-if="postStore.digests.length">
            <router-link
              v-for="post in postStore.digests"
              :key="post.slug"
              class="stream-row is-digest"
              :to="`/posts/${post.slug}`"
            >
              <div class="stream-row-top">
                <div class="stream-row-meta">
                  <post-badges
                    :category="post.category"
                    :content-type="post.contentType"
                    :featured="post.featured"
                    :source="post.source"
                  />
                  <time>{{ post.date.slice(0, 10) }}</time>
                </div>
                <span class="stream-row-cta">阅读 →</span>
              </div>
              <h3>{{ post.title }}</h3>
              <p>{{ post.summary }}</p>
            </router-link>
          </template>
          <div v-else-if="postStore.homeReady" class="empty-stream">
            <p>每周汇总发布后会显示在这里。</p>
          </div>
        </div>
      </section>

      <!-- Selected Engineering Works -->
      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>代表工程作品</h2>
            <span class="stream-count">0{{ works.length }}</span>
          </div>
          <router-link class="stream-link" to="/works">完整工程档案 →</router-link>
        </div>

        <div class="case-stack">
          <article v-for="work in works" :key="work.id" class="case-card">
            <div>
              <div class="case-head">
                <span class="case-badge">{{ work.category }}</span>
                <h3>{{ work.title }}</h3>
              </div>
              <p>{{ work.summary }}</p>
              <div class="tag-row">
                <span v-for="tech in work.stack.slice(0, 4)" :key="tech" class="tech-tag">{{
                  tech
                }}</span>
              </div>
            </div>
            <div class="case-actions">
              <router-link class="case-link" to="/works">查看拆解 →</router-link>
            </div>
          </article>
        </div>
      </section>

      <!-- System Learning Guides & Bookmarks -->
      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>系统专题</h2>
            <span class="stream-count">0{{ featuredGuides.length }}</span>
          </div>
          <router-link class="stream-link" to="/learn">全部专题 →</router-link>
        </div>

        <div class="guides-grid">
          <router-link
            v-for="topic in featuredGuides"
            :key="topic.slug"
            class="guide-card"
            :to="`/learn/${topic.slug}`"
          >
            <div>
              <span class="guide-tag">{{ topic.category }}</span>
              <h3>{{ topic.title }}</h3>
              <p>{{ topic.description }}</p>
            </div>
            <span class="guide-foot">
              进入专题<template v-if="topic.resources.length">
                ({{ topic.resources.length }})</template
              >
              →
            </span>
          </router-link>
        </div>

        <div class="bookmark-bar">
          <span>平时收集的优秀仓库与时间线归档：</span>
          <div class="bookmark-bar-links">
            <router-link to="/collection">开源书签（原「开源发现」）→</router-link>
            <router-link to="/archives">年份归档 →</router-link>
          </div>
        </div>
      </section>
    </div>

    <engineer-rail />
  </div>
</template>
