<script setup lang="ts">
import { computed, ref } from 'vue'
import { VButton, VIcon } from 'vork-ui'
import EngineerRail from '@/components/engineer-rail.vue'
import { topics } from '@/data/topics'
import { works } from '@/data/works'
import { usePostStore } from '@/stores/post-store'

const postStore = usePostStore()
const selectedCategory = ref('全部')

const categories = computed(() => ['全部', ...new Set(postStore.posts.map((p) => p.category))])

const filteredPosts = computed(() =>
  postStore.posts
    .filter((p) => selectedCategory.value === '全部' || p.category === selectedCategory.value)
    .slice(0, 6),
)

const featuredGuides = computed(() => {
  const order = ['agent-engineering', 'vork', 'agent']
  return order
    .map((slug) => topics.find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
})

function readMinutes(body: string) {
  return Math.max(1, Math.ceil(body.length / 400))
}
</script>

<template>
  <div class="desk-shell">
    <div class="main-stream">
      <!-- Editorial Pick Feature Card -->
      <router-link class="editorial-pick" to="/posts/agent-engineering-12-steps">
        <div class="pick-schematic">
          <span class="schematic-tag">FEATURED ESSAY · 置顶精读</span>
          <div class="pipeline-diagram" aria-hidden="true">
            <span class="pipe-node is-active">State Machine</span>
            <span class="pipe-arrow">→</span>
            <span class="pipe-node">MCP Tools</span>
            <span class="pipe-arrow">→</span>
            <span class="pipe-node">Docker Sandbox</span>
            <span class="pipe-arrow">→</span>
            <span class="pipe-node">Eval Trace</span>
          </div>
        </div>
        <div class="pick-body">
          <div class="pick-meta">
            <span class="cat-pill">AI Agent</span>
            <span>2026-10-20</span>
            <span>工程实践</span>
          </div>
          <h1>读懂 Agent 工程师 12 步学习路线：从会调用模型到可评测系统</h1>
          <p>
            为什么状态机、权限审批、Docker
            沙箱边界与轨迹回放评测，比再写一个聊天机器人更值得练习？附完整跟做实验与设计取舍。
          </p>
          <div class="pick-footer">
            <div class="tag-row">
              <span class="tech-tag">State Machine</span>
              <span class="tech-tag">MCP</span>
              <span class="tech-tag">Docker Sandbox</span>
              <span class="tech-tag">Eval</span>
            </div>
            <span class="read-cta">阅读全文与实验代码 →</span>
          </div>
        </div>
      </router-link>

      <!-- Live Articles Stream -->
      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>近期文章</h2>
            <span v-if="postStore.ready" class="stream-count">{{ filteredPosts.length }} 篇</span>
          </div>
          <router-link class="stream-link" to="/posts">全部文章 →</router-link>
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
          <template v-if="filteredPosts.length">
            <router-link
              v-for="post in filteredPosts"
              :key="post.slug"
              class="stream-row"
              :to="`/posts/${post.slug}`"
            >
              <div class="stream-row-top">
                <div class="stream-row-meta">
                  <span class="cat-pill is-neutral">{{ post.category }}</span>
                  <time>{{ post.date.slice(0, 10) }}</time>
                  <span>· {{ readMinutes(post.body) }} 分钟</span>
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
          <div v-else-if="postStore.ready" class="empty-stream">
            <v-icon name="pen-line" :size="20" />
            <p>发布后的文章会显示在这里。</p>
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
            <span class="guide-foot">进入专题 ({{ topic.resources.length }}) →</span>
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
