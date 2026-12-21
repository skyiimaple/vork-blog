<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { VToastHost } from 'vork-ui'
import SiteFooter from './components/site-footer.vue'
import SiteHeader from './components/site-header.vue'

const route = useRoute()
const isReadingPage = computed(() => Boolean(route.meta.readingShell))
</script>

<template>
  <div class="maple-site" :class="{ 'is-reading-page': isReadingPage }">
    <site-header />
    <main id="main-content" class="shell" tabindex="-1">
      <router-view />
    </main>
    <site-footer />
    <v-toast-host />
  </div>
</template>
