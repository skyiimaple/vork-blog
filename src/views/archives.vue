<script setup lang="ts">
import { computed } from 'vue'
import { usePostStore } from '@/stores/post-store'

const postStore = usePostStore()
const posts = computed(() => postStore.posts)
const years = computed(() => [...new Set(posts.value.map((p) => p.date.slice(0, 4)))])

const categoryCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const post of posts.value) {
    counts.set(post.category, (counts.get(post.category) ?? 0) + 1)
  }
  return [...counts.entries()]
})
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">TIME ARCHIVES</span>
        <h1>文章时间归档</h1>
        <p>按年份记录每一篇写作与技术复盘的脉络。</p>
      </div>
      <router-link class="stream-link" to="/posts">按分类浏览 →</router-link>
    </header>

    <div class="posts-layout">
      <div class="archive-years-stack">
        <section v-for="year in years" :key="year" class="archive-year">
          <h2>
            {{ year }} 年
            <span>({{ posts.filter((p) => p.date.startsWith(year)).length }} 篇)</span>
          </h2>
          <div class="article-surface">
            <router-link
              v-for="post in posts.filter((p) => p.date.startsWith(year))"
              :key="post.slug"
              class="archive-row"
              :to="`/posts/${post.slug}`"
            >
              <time>{{ post.date.slice(5, 10).replace('-', '.') }}</time>
              <span class="archive-title">{{ post.title }}</span>
              <span class="cat-pill is-neutral">{{ post.category }}</span>
            </router-link>
          </div>
        </section>
      </div>

      <aside class="posts-sidebar">
        <div class="side-box">
          <h3>写作分布</h3>
          <div class="side-links">
            <div v-for="[cat, count] in categoryCounts" :key="cat" class="side-link-item">
              <span>{{ cat }}</span>
              <strong class="archive-stat-num">{{ count }} 篇</strong>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
