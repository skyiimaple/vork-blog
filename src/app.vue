<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { VButton, VToastHost } from 'vork-ui'
import SiteFooter from './components/site-footer.vue'
import SiteHeader from './components/site-header.vue'
import { usePostStore } from '@/stores/post-store'

const route = useRoute()
const postStore = usePostStore()
const isReadingPage = computed(() => Boolean(route.meta.readingShell))
</script>

<template>
  <div class="maple-site" :class="{ 'is-reading-page': isReadingPage }">
    <site-header />
    <main id="main-content" class="shell" tabindex="-1">
      <div
        v-if="postStore.error || postStore.loading"
        class="api-banner"
        :role="postStore.error ? 'alert' : 'status'"
      >
        <span>{{ postStore.loading ? '正在加载文章…' : postStore.error }}</span>
        <v-button
          variant="outline"
          size="sm"
          :disabled="postStore.loading"
          @click="postStore.ensureLoaded()"
        >
          {{ postStore.loading ? '加载中…' : '重新加载' }}
        </v-button>
      </div>
      <router-view />
    </main>
    <site-footer />
    <v-toast-host />
  </div>
</template>
