<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { VAppShell, VTopbar } from 'vork-ui'
import { bindScrollPane, readingPane, scrollToId } from '../utils/scroll-pane'

const props = withDefaults(
  defineProps<{
    title: string
    storageKey?: string
  }>(),
  {
    storageKey: 'vork-blog:toc',
  },
)

const route = useRoute()
const progress = ref(0)
const wrapRef = ref<HTMLElement | null>(null)
let scroller: HTMLElement | null = null
let stopPaneScroll: (() => void) | undefined
let hashObserver: ResizeObserver | undefined
let hashTimers: number[] = []

function clearHashSync() {
  hashObserver?.disconnect()
  hashObserver = undefined
  hashTimers.forEach((timer) => window.clearTimeout(timer))
  hashTimers = []
}

async function syncReadingScroll() {
  await nextTick()
  scroller = wrapRef.value?.querySelector<HTMLElement>('.vk-shell__content') ?? scroller
  clearHashSync()
  const hash = route.hash.slice(1)
  if (hash) {
    const apply = () => {
      scrollToId(hash, 'auto')
      const target = document.getElementById(hash)
      const pane = scroller
      if (target && pane) {
        const offset = target.getBoundingClientRect().top - pane.getBoundingClientRect().top
        if (offset >= 0 && offset < 96) hashObserver?.disconnect()
      }
      updateProgress()
    }
    apply()
    requestAnimationFrame(apply)
    hashTimers.push(window.setTimeout(apply, 160), window.setTimeout(apply, 480))
    if (scroller && typeof ResizeObserver !== 'undefined') {
      hashObserver = new ResizeObserver(apply)
      hashObserver.observe(scroller)
      hashTimers.push(window.setTimeout(() => hashObserver?.disconnect(), 900))
    }
  } else if (scroller) {
    scroller.scrollTop = 0
  }
  updateProgress()
}

function updateProgress() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) {
    const total = scroller.scrollHeight - scroller.clientHeight
    progress.value =
      total <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((scroller.scrollTop / total) * 100)))
    return
  }
  const doc = document.documentElement
  const total = doc.scrollHeight - window.innerHeight
  progress.value =
    total <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)))
}

onMounted(() => {
  if (typeof window === 'undefined') return
  scroller = wrapRef.value?.querySelector<HTMLElement>('.vk-shell__content') ?? null
  scroller?.addEventListener('scroll', updateProgress, { passive: true })
  window.addEventListener('scroll', updateProgress, { passive: true })
  window.addEventListener('resize', updateProgress, { passive: true })
  stopPaneScroll = bindScrollPane(() => readingPane())
  void syncReadingScroll()
})

watch(
  () => [props.title, route.hash] as const,
  () => {
    void syncReadingScroll()
  },
)

onUnmounted(() => {
  clearHashSync()
  scroller?.removeEventListener('scroll', updateProgress)
  stopPaneScroll?.()
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', updateProgress)
    window.removeEventListener('resize', updateProgress)
  }
})
</script>

<template>
  <div ref="wrapRef" class="reading-shell-wrap">
    <v-app-shell
      collapse-mode="hidden"
      :storage-key="storageKey"
      :topbar-height="44"
      :sidebar-width="232"
    >
      <template #topbar>
        <v-topbar :progress="progress">
          <template #left>
            <span class="text-muted-foreground truncate text-xs font-medium">{{ title }}</span>
          </template>
          <template #right>
            <span class="text-muted-foreground text-xs tabular-nums">
              阅读进度 {{ progress }}% · ⌘B 切换目录
            </span>
          </template>
        </v-topbar>
      </template>

      <template #sidebar>
        <slot name="toc" />
      </template>

      <slot />
    </v-app-shell>
  </div>
</template>
