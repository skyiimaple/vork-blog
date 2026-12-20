<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { VIcon } from 'vork-ui'
import { siteConfig } from '../config'
import { learningIcons } from '../data/learning-icons'
import { topicWithPosts } from '../data/topics'
import { usePostStore } from '@/stores/post-store'
import NotFound from './not-found.vue'

const route = useRoute()
const postStore = usePostStore()
const topic = computed(() => topicWithPosts(String(route.params.slug), postStore.posts))

watchEffect(() => {
  document.title = `${topic.value?.title || '专题不存在'} · ${siteConfig.title}`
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
      </div>
      <aside class="sidebar-note">
        <h3>从一个问题开始。</h3>
        <p>不必一次读完，先找到你现在关心的部分。</p>
      </aside>
    </div>
  </template>
  <not-found v-else />
</template>
