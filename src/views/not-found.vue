<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { applyPageMeta } from '@/composables/use-page-meta'

const route = useRoute()

onMounted(() => {
  applyPageMeta({
    title: '页面不存在',
    description: '这条小路还没有记录。',
    path: route.fullPath,
    robots: 'noindex,follow',
  })
})
</script>

<template>
  <section class="not-found">
    <span>404</span>
    <h1>这条小路，还没有记录。</h1>
    <p>换个方向，看看其他的探索吧。</p>
    <router-link class="primary-link" to="/">回到首页</router-link>
  </section>
</template>
