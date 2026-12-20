<script setup lang="ts">
import { contentTypeLabel } from '@/utils/content-type'
import type { BlogContentType } from '@/api/blog-types'

defineProps<{
  category?: string
  contentType?: BlogContentType
  featured?: boolean
  source?: string
}>()
</script>

<template>
  <span v-if="category" class="cat-pill is-neutral">{{ category }}</span>
  <span
    v-if="contentType"
    class="content-pill"
    :class="{
      'is-brief': contentType === 'AI_BRIEF',
      'is-digest': contentType === 'WEEKLY_DIGEST',
      'is-deep': contentType === 'DEEP_DIVE',
    }"
  >
    {{ contentTypeLabel(contentType) }}
  </span>
  <span v-if="featured" class="featured-pill">精选</span>
  <span v-if="source === 'AI'" class="source-pill">AI</span>
</template>
