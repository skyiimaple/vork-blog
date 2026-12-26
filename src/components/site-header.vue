<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { watchDebounced } from '@vueuse/core'
import { useRoute, useRouter } from 'vue-router'
import { VButton, VIcon, VIconButton, VMotionSvg, VThemeToggle } from 'vork-ui'
import GlobalSearch from './global-search.vue'
import { useNavIndicator } from '@/composables/use-nav-indicator'
import { siteConfig } from '@/config'
import { buildSearchEntries } from '@/data/search'
import { usePostStore } from '@/stores/post-store'
import { useSiteStore } from '@/stores/site-store'

const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const desktopNav = ref<HTMLElement | null>(null)
const postStore = usePostStore()
const siteStore = useSiteStore()
const searchEntries = computed(() =>
  buildSearchEntries(postStore.searchHits, siteStore.works, siteStore.bookmarks),
)

const nav = [
  { path: '/', label: '首页' },
  { path: '/posts', label: '文章' },
  { path: '/works', label: '作品' },
  { path: '/about', label: '关于' },
]

const activeNav = computed(() => {
  const path = route.path
  if (path.startsWith('/posts') || path === '/archives') return '/posts'
  if (path.startsWith('/works')) return '/works'
  if (path.startsWith('/about')) return '/about'
  return path === '/' ? '/' : path
})

const indicatorStyle = useNavIndicator(desktopNav, activeNav)

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)

watchDebounced(
  searchQuery,
  (value) => {
    if (!searchOpen.value) return
    void postStore.searchPublished(value)
  },
  { debounce: 250 },
)

function openSearch() {
  mobileOpen.value = false
  searchOpen.value = true
  void postStore.searchPublished(searchQuery.value)
}

function handleKeyboard(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (event.key === 'Escape') mobileOpen.value = false
  if (
    (event.key === 'k' || event.key === 'K') &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey
  ) {
    event.preventDefault()
    mobileOpen.value = false
    searchOpen.value = !searchOpen.value
    return
  }
  if (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !target?.closest('input, textarea, [contenteditable]')
  ) {
    event.preventDefault()
    openSearch()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyboard)
  void siteStore.loadProfile()
  void siteStore.loadWorks()
  void siteStore.loadBookmarks()
})
onUnmounted(() => window.removeEventListener('keydown', handleKeyboard))

function go(path: string) {
  mobileOpen.value = false
  void router.push(path)
}
</script>

<template>
  <a class="skip-link" href="#main-content">跳到内容</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="Maple's Blog 首页" @click.prevent="go('/')">
        <img :src="siteConfig.mark" alt="" width="28" height="28" decoding="async" />
        <span class="brand-name">{{ siteConfig.title }}</span>
      </a>

      <nav ref="desktopNav" class="desktop-nav" aria-label="主导航">
        <router-link
          v-for="item in nav"
          :key="item.path"
          :to="item.path"
          active-class=""
          exact-active-class=""
          :class="{ selected: activeNav === item.path }"
          :aria-current="activeNav === item.path ? 'page' : undefined"
        >
          {{ item.label }}
        </router-link>
        <span class="nav-indicator" :style="indicatorStyle" aria-hidden="true"></span>
      </nav>

      <div class="header-actions">
        <v-button variant="ghost" class="search-toggle" aria-label="全局搜索" @click="openSearch">
          <v-icon name="search" :size="15" />
          <span>搜索</span>
          <kbd>⌘K</kbd>
        </v-button>
        <v-theme-toggle size="sm" />
        <a
          class="icon-link"
          :href="siteStore.profile.uiUrl || siteConfig.uiUrl"
          aria-label="vork-ui 组件库"
          title="vork-ui 组件库"
          target="_blank"
          rel="noreferrer"
        >
          <v-motion-svg name="brand-vork" :width="18" :height="18" />
        </a>
        <a
          class="icon-link"
          :href="siteStore.profile.toolboxUrl || siteConfig.toolboxUrl"
          aria-label="Maple's 工具箱"
          title="Maple's 工具箱"
          target="_blank"
          rel="noreferrer"
        >
          <v-icon name="toolbox" :size="17" />
        </a>
        <a
          class="icon-link"
          :href="siteConfig.svgUrl"
          aria-label="MotionSVG Studio"
          title="MotionSVG Studio"
          target="_blank"
          rel="noreferrer"
        >
          <v-icon name="sparkles" :size="17" />
        </a>
        <a
          class="icon-link"
          :href="siteConfig.githubUrl"
          aria-label="Maple 的 GitHub"
          title="GitHub"
          target="_blank"
          rel="noreferrer"
        >
          <v-icon name="github" :size="17" />
        </a>
        <v-icon-button
          class="menu-toggle"
          variant="ghost"
          :icon="mobileOpen ? 'x' : 'menu'"
          :label="mobileOpen ? '关闭导航菜单' : '切换导航菜单'"
          :aria-expanded="mobileOpen"
          aria-controls="mobile-nav"
          @click="mobileOpen = !mobileOpen"
        />
      </div>
    </div>

    <nav v-if="mobileOpen" id="mobile-nav" class="mobile-nav" aria-label="手机导航">
      <a
        v-for="item in nav"
        :key="item.path"
        href="#"
        :class="{ selected: activeNav === item.path }"
        :aria-current="activeNav === item.path ? 'page' : undefined"
        @click.prevent="go(item.path)"
      >
        {{ item.label }}
      </a>
      <a href="#" @click.prevent="go('/collection')">开源书签</a>
      <a href="#" @click.prevent="go('/archives')">文章归档</a>
    </nav>
  </header>
  <global-search v-model:open="searchOpen" :entries="searchEntries" @query="searchQuery = $event" />
</template>
