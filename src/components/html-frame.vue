<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    title?: string
    /** Fallback height before content measures itself. */
    minHeight?: number
  }>(),
  {
    title: '嵌入页面',
    minHeight: 720,
  },
)

const frame = ref<HTMLIFrameElement | null>(null)
const height = ref(props.minHeight)
const loading = ref(true)
const failed = ref(false)
const frameSrc = computed(() => {
  const base = import.meta.env.BASE_URL || '/'
  const path = props.src.replace(/^\//, '')
  return encodeURI(`${base.endsWith('/') ? base : `${base}/`}${path}`)
})
let observer: ResizeObserver | undefined
let fallbackTimer = 0

function measure() {
  const doc = frame.value?.contentDocument
  if (!doc?.documentElement) return false
  const next = Math.max(
    doc.documentElement.scrollHeight,
    doc.body?.scrollHeight ?? 0,
    props.minHeight,
  )
  if (next > 0) {
    height.value = next
    return true
  }
  return false
}

function finishLoad(ok = true) {
  loading.value = false
  failed.value = !ok
  window.clearTimeout(fallbackTimer)
  observer?.disconnect()
  observer = undefined
  if (!ok) {
    height.value = Math.max(height.value, props.minHeight)
    return
  }
  measure()
  const doc = frame.value?.contentDocument
  if (!doc?.documentElement) return
  observer = new ResizeObserver(() => {
    measure()
  })
  observer.observe(doc.documentElement)
  if (doc.body) observer.observe(doc.body)
}

function onLoad() {
  try {
    // Same-origin only; blocked frames throw or expose a null document.
    const doc = frame.value?.contentDocument
    if (!doc) {
      finishLoad(false)
      return
    }
    finishLoad(true)
  } catch {
    finishLoad(false)
  }
}

function armFallback() {
  window.clearTimeout(fallbackTimer)
  fallbackTimer = window.setTimeout(() => {
    if (!loading.value) return
    // Cached iframe may have finished before the listener attached.
    const ready = frame.value?.contentDocument?.readyState
    if (ready === 'complete' || ready === 'interactive') onLoad()
    else finishLoad(Boolean(frame.value?.contentDocument))
  }, 1200)
}

watch(
  () => props.src,
  async () => {
    loading.value = true
    failed.value = false
    height.value = props.minHeight
    observer?.disconnect()
    observer = undefined
    await nextTick()
    armFallback()
  },
)

onMounted(async () => {
  await nextTick()
  const ready = frame.value?.contentDocument?.readyState
  if (ready === 'complete' || ready === 'interactive') onLoad()
  else armFallback()
})

onUnmounted(() => {
  observer?.disconnect()
  window.clearTimeout(fallbackTimer)
})
</script>

<template>
  <div class="html-frame" :class="{ 'is-loading': loading, 'is-failed': failed }">
    <p v-if="loading" class="html-frame-status" role="status">加载中…</p>
    <p v-else-if="failed" class="html-frame-status is-error" role="alert">
      页面未能嵌入加载，
      <a :href="frameSrc" target="_blank" rel="noreferrer">在新标签打开</a>
    </p>
    <iframe
      ref="frame"
      class="html-frame-body"
      :src="frameSrc"
      :title="title"
      :style="{ height: `${height}px` }"
      referrerpolicy="no-referrer-when-downgrade"
      @load="onLoad"
    />
  </div>
</template>
