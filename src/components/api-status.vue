<script setup lang="ts">
import { VButton } from 'vork-ui'

defineProps<{
  loading?: boolean
  error?: string
  loadingText?: string
}>()

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="error || loading" class="api-banner" :role="error ? 'alert' : 'status'">
    <span>{{ loading ? loadingText || '正在加载文章…' : error }}</span>
    <v-button v-if="error" variant="outline" size="sm" :disabled="loading" @click="emit('retry')">
      {{ loading ? '加载中…' : '重新加载' }}
    </v-button>
  </div>
</template>
