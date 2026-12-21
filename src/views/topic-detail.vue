<script setup lang="ts">
import { computed, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VIcon, VPagination } from 'vork-ui'
import { applyPageMeta } from '@/composables/use-page-meta'
import { learningIcons } from '../data/learning-icons'
import { topicWithPosts } from '../data/topics'
import { usePostStore } from '@/stores/post-store'
import NotFound from './not-found.vue'

const route = useRoute()
const router = useRouter()
const postStore = usePostStore()
const topic = computed(() => topicWithPosts(String(route.params.slug), postStore.topicPosts))
const isToolsTopic = computed(() => String(route.params.slug) === 'tools')

function queryPage(): number {
  const raw = route.query.page
  const value = typeof raw === 'string' ? raw : Array.isArray(raw) ? String(raw[0] ?? '') : ''
  return Math.max(1, Number(value) || 1)
}

watch(
  () => [String(route.params.slug), queryPage()] as const,
  async ([slug, page]) => {
    if (slug !== 'tools') return
    await postStore.loadTopicPosts(page)
    const lastPage = Math.max(
      1,
      Math.ceil(postStore.topicPage.total / postStore.topicPage.pageSize) || 1,
    )
    if (postStore.topicPage.total > 0 && page > lastPage) {
      void router.replace({
        path: '/learn/tools',
        query: lastPage > 1 ? { page: String(lastPage) } : {},
      })
    }
  },
  { immediate: true },
)

function onPageChange(payload: { pageIndex: number }) {
  const query = payload.pageIndex > 1 ? { page: String(payload.pageIndex) } : {}
  void router.replace({ path: '/learn/tools', query })
}

watchEffect(() => {
  applyPageMeta({
    title: topic.value?.title || '专题不存在',
    description: topic.value?.description || '没有找到这个专题。',
    path: route.path,
    robots: topic.value ? 'index,follow' : 'noindex,follow',
  })
})
</script>

<template>
  <template v-if="topic">
    <div class="breadcrumb">
      <router-link to="/learn">学习</router-link><span>/</span><span>{{ topic.category }}</span>
    </div>
    <section class="page-intro">
      <span class="eyebrow">{{ topic.category }}</span>
      <h1>{{ topic.title }}</h1>
      <p>{{ topic.description }}</p>
      <p v-if="isToolsTopic" class="muted-note">
        共 {{ postStore.topicPage.total }} 篇公开文章，按页展示。
        <router-link class="inline-accent-link" to="/posts">前往文章列表筛选 →</router-link>
      </p>
    </section>
    <div class="topic-content">
      <div class="topic-resources">
        <template v-for="item in topic.resources" :key="item.title">
          <router-link v-if="item.route" :to="item.href">
            <span class="resource-icon">
              <v-icon :name="learningIcons[item.icon ?? 'file']" :size="20" />
            </span>
            <div>
              <h2>{{ item.title }}</h2>
              <p>{{ item.description }}</p>
            </div>
            <span class="resource-type">{{ item.kind }}</span>
          </router-link>
          <a v-else :href="item.href">
            <span class="resource-icon">
              <v-icon :name="learningIcons[item.icon ?? 'file']" :size="20" />
            </span>
            <div>
              <h2>{{ item.title }}</h2>
              <p>{{ item.description }}</p>
            </div>
            <span class="resource-type">{{ item.kind }}</span>
          </a>
        </template>
        <div
          v-if="isToolsTopic && !postStore.topicLoading && !topic.resources.length"
          class="empty-state"
        >
          <h2>这一页没有文章</h2>
          <p>回到第一页，或前往文章列表继续浏览。</p>
          <router-link class="primary-link" to="/learn/tools">回到第一页</router-link>
        </div>
      </div>
      <aside class="sidebar-note">
        <h3>从一个问题开始。</h3>
        <p>不必一次读完，先找到你现在关心的部分。</p>
      </aside>
    </div>
    <div
      v-if="
        isToolsTopic &&
        (postStore.topicPage.total > postStore.topicPage.pageSize ||
          postStore.topicPage.pageIndex > 1)
      "
      class="pagination-bar"
    >
      <v-pagination
        :page-index="postStore.topicPage.pageIndex"
        :page-size="postStore.topicPage.pageSize"
        :total="postStore.topicPage.total"
        @change="onPageChange"
      />
    </div>
  </template>
  <not-found v-else />
</template>
