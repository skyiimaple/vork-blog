<script setup lang="ts">
import { computed, ref } from 'vue'
import { VButton, VIcon, VInput } from 'vork-ui'
import { topics } from '../data/topics'
import { filterPosts } from '../utils/posts'
import { usePostStore } from '@/stores/post-store'

const postStore = usePostStore()
const search = ref('')
const category = ref('全部')
const selectedTag = ref('')

const categories = computed(() => ['全部', ...new Set(postStore.posts.map((p) => p.category))])
const allTags = computed(() => [...new Set(postStore.posts.flatMap((p) => p.tags))])

const showEditorial = computed(
  () =>
    category.value === '全部' &&
    !selectedTag.value &&
    '读懂 Agent 工程师 12 步学习路线 状态机 MCP 浏览器 记忆 沙箱 审批 安全 轨迹评测 实战'
      .toLocaleLowerCase()
      .includes(search.value.trim().toLocaleLowerCase()),
)

const filteredPosts = computed(() =>
  filterPosts(postStore.posts, search.value, category.value, '全部').filter(
    (p) => !selectedTag.value || p.tags.includes(selectedTag.value),
  ),
)

function resetFilters() {
  search.value = ''
  category.value = '全部'
  selectedTag.value = ''
}

function toggleTag(tag: string) {
  selectedTag.value = selectedTag.value === tag ? '' : tag
}
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">ARTICLES &amp; NOTES</span>
        <h1>文章与随记</h1>
        <p>围绕前端架构、Monorepo 工程化与 AI Agent 生产实践的系统记录。</p>
      </div>
      <router-link class="stream-link" to="/archives">按时间翻阅 →</router-link>
    </header>

    <div class="posts-layout">
      <div>
        <div class="filter-bar">
          <div class="filter-tabs" aria-label="文章分类">
            <v-button
              v-for="item in categories"
              :key="item"
              variant="ghost"
              :class="{ active: category === item }"
              @click="category = item"
            >
              {{ item }}
            </v-button>
          </div>
          <label class="search-field">
            <v-input
              id="article-search"
              v-model="search"
              size="sm"
              prefix-icon="search"
              aria-label="搜索文章内容"
              placeholder="找一篇文章"
              clearable
            />
          </label>
        </div>

        <div v-if="selectedTag" class="active-tag-bar">
          <span>
            已按标签筛选：<strong>{{ selectedTag }}</strong>
          </span>
          <v-button variant="ghost" size="sm" @click="selectedTag = ''">清除标签</v-button>
        </div>

        <div v-if="showEditorial || filteredPosts.length" class="article-surface">
          <router-link
            v-if="showEditorial"
            class="article-row editorial-article"
            to="/posts/agent-engineering-12-steps"
          >
            <div class="post-meta">
              <span class="cat-pill">工程实践 · 专题解读</span>
              <time>2026-10-20</time>
            </div>
            <h2>读懂 Agent 工程师 12 步学习路线</h2>
            <p>为什么状态、权限和执行轨迹，比再写一个聊天机器人更值得练习？附完整跟做教程。</p>
          </router-link>

          <router-link
            v-for="post in filteredPosts"
            :key="post.slug"
            class="article-row"
            :to="`/posts/${post.slug}`"
          >
            <div class="post-meta">
              <span class="cat-pill is-neutral">{{ post.category }}</span>
              <time>{{ post.date.slice(0, 10) }}</time>
              <span>· {{ Math.max(1, Math.ceil(post.body.length / 400)) }} 分钟</span>
            </div>
            <h2>{{ post.title }}</h2>
            <p>{{ post.summary }}</p>
            <div v-if="post.tags.length" class="tag-row">
              <span v-for="tag in post.tags" :key="tag" class="tech-tag">{{ tag }}</span>
            </div>
          </router-link>
        </div>

        <div v-else-if="postStore.ready && !showEditorial" class="empty-state">
          <v-icon name="search" :size="25" />
          <h2>没有找到这篇记录</h2>
          <p>换个关键词，或者查看全部文章。</p>
          <v-button variant="outline" @click="resetFilters">清除筛选</v-button>
        </div>
      </div>

      <aside class="posts-sidebar">
        <div v-if="allTags.length" class="side-box">
          <h3>按标签浏览</h3>
          <div class="tag-row">
            <v-button
              v-for="tag in allTags"
              :key="tag"
              variant="ghost"
              size="sm"
              class="tag-filter-btn"
              :class="{ 'is-active': selectedTag === tag }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </v-button>
          </div>
        </div>

        <div class="side-box">
          <h3>系统学习专题</h3>
          <div class="side-links">
            <router-link
              v-for="topic in topics"
              :key="topic.slug"
              class="side-link-item"
              :to="`/learn/${topic.slug}`"
            >
              <span>{{ topic.title }}</span>
              <span class="side-link-cat">{{ topic.category }}</span>
            </router-link>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
