<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import HtmlFrame from '../components/html-frame.vue'
import { getLearnDoc } from '../data/learn-docs'
import { getTopic } from '../data/topics'
import { siteConfig } from '../config'
import NotFound from './not-found.vue'

const route = useRoute()
const doc = computed(() => getLearnDoc(String(route.params.doc)))
const topic = computed(() => (doc.value?.topic ? getTopic(doc.value.topic) : undefined))

watchEffect(() => {
  document.title = `${doc.value?.title || '资料不存在'} · ${siteConfig.title}`
})
</script>

<template>
  <template v-if="doc">
    <div class="breadcrumb">
      <router-link to="/learn">学习</router-link>
      <template v-if="topic">
        <span>/</span>
        <router-link :to="`/learn/${topic.slug}`">{{ topic.category }}</router-link>
      </template>
      <span>/</span>
      <span>{{ doc.title }}</span>
    </div>
    <html-frame :src="doc.src" :title="doc.title" />
  </template>
  <not-found v-else />
</template>
