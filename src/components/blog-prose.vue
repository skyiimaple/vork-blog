<script setup lang="ts">
import { VMotionSvg, useToast } from 'vork-ui'
import { getBlogSvgMarkup } from '@/api/media'
import type { RenderedSegment } from '@/utils/posts'

defineProps<{
  segments: RenderedSegment[]
  proseClass?: string
}>()

const toast = useToast()

async function copyCodeTarget(el: HTMLElement | null) {
  const trigger = el?.closest<HTMLElement>('[data-copy-code]')
  const encoded = trigger?.getAttribute('data-copy-code')
  if (!trigger || !encoded) return
  try {
    await navigator.clipboard.writeText(decodeURIComponent(encoded))
    trigger.textContent = '已复制'
    toast.success('代码已复制到剪贴板')
    setTimeout(() => {
      trigger.textContent = '复制'
    }, 1800)
  } catch {
    toast.error('复制失败，请手动选中代码')
  }
}

function handleClick(event: MouseEvent) {
  void copyCodeTarget(event.target as HTMLElement | null)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-copy-code]')) {
      event.preventDefault()
      void copyCodeTarget(target)
    }
  }
}
</script>

<template>
  <div class="prose" :class="proseClass" @click="handleClick" @keydown="handleKeydown">
    <template v-for="(seg, idx) in segments" :key="idx">
      <!-- Sanitized Markdown HTML generated via renderPost (DOMPurify). -->
      <!-- eslint-disable vue/no-v-html -->
      <div v-if="seg.kind === 'html'" v-html="seg.html" />
      <!-- eslint-enable vue/no-v-html -->
      <div v-else class="blog-motion-svg-stage">
        <v-motion-svg
          :code="seg.code"
          :loader="getBlogSvgMarkup"
          :label="seg.code"
          width="100%"
          height="240px"
        />
        <span class="blog-motion-svg-caption">::motion-svg[{{ seg.code }}]</span>
      </div>
    </template>
  </div>
</template>
