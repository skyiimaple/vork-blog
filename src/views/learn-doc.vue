<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import HtmlFrame from '../components/html-frame.vue'
import { FileNotFoundError, libraryUrl, probeLibraryPath } from '@/api/files'
import { getLearnDoc } from '../data/learn-docs'
import { getTopic } from '../data/topics'
import { siteConfig } from '../config'
import NotFound from './not-found.vue'

const route = useRoute()
const doc = computed(() => getLearnDoc(String(route.params.doc)))
const topic = computed(() => (doc.value?.topic ? getTopic(doc.value.topic) : undefined))
const loading = ref(true)
const missing = ref(false)
const failed = ref(false)
const frameSrc = computed(() => (doc.value ? libraryUrl(doc.value.libraryPath) : ''))

watch(
  () => doc.value?.libraryPath,
  async (path, _previous, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    loading.value = true
    missing.value = false
    failed.value = false
    document.title = `${doc.value?.title || '资料不存在'} · ${siteConfig.title}`
    if (!path) {
      loading.value = false
      missing.value = true
      return
    }
    try {
      await probeLibraryPath(path)
    } catch (reason) {
      if (!active) return
      if (reason instanceof FileNotFoundError) missing.value = true
      else failed.value = true
    } finally {
      if (active) loading.value = false
    }
  },
  { immediate: true },
)
</script>

<template>
  <p v-if="loading" class="empty-state" role="status">正在载入学习资料…</p>
  <p v-else-if="failed" class="empty-state" role="alert">学习资料载入失败，请刷新后重试。</p>
  <template v-else-if="doc && !missing">
    <div class="breadcrumb">
      <router-link to="/learn">学习</router-link>
      <template v-if="topic">
        <span>/</span>
        <router-link :to="`/learn/${topic.slug}`">{{ topic.category }}</router-link>
      </template>
      <span>/</span>
      <span>{{ doc.title }}</span>
    </div>
    <html-frame :src="frameSrc" :title="doc.title" />
  </template>
  <not-found v-else />
</template>
