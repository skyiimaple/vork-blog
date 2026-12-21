<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    title?: string
    minHeight?: number
    sandbox?: string
  }>(),
  {
    title: '嵌入页面',
    minHeight: 720,
    sandbox: 'allow-scripts allow-downloads allow-same-origin',
  },
)

const loading = ref(true)
const failed = ref(false)
const frameSrc = computed(() => props.src)

watch(
  () => props.src,
  () => {
    loading.value = true
    failed.value = false
  },
)

function onLoad() {
  loading.value = false
}

function onError() {
  loading.value = false
  failed.value = true
}
</script>

<template>
  <div class="html-frame" :class="{ 'is-loading': loading, 'is-failed': failed }">
    <p v-if="loading" class="html-frame-status" role="status">加载中…</p>
    <p v-else-if="failed" class="html-frame-status is-error" role="alert">
      页面未能嵌入加载，
      <a :href="frameSrc" target="_blank" rel="noreferrer">在新标签打开</a>
    </p>
    <iframe
      class="html-frame-body"
      :src="frameSrc"
      :title="title"
      :sandbox="sandbox"
      :style="{ minHeight: `${minHeight}px`, height: `${minHeight}px` }"
      referrerpolicy="no-referrer"
      @load="onLoad"
      @error="onError"
    />
    <p class="html-frame-open">
      <a :href="frameSrc" target="_blank" rel="noreferrer">在新标签打开原文</a>
    </p>
  </div>
</template>
