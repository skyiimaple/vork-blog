<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { watchDebounced } from '@vueuse/core'
import { useRoute, useRouter } from 'vue-router'
import { VButton, VIcon, VIconButton, VMotionSvg, VThemeToggle } from 'vork-ui'
import GlobalSearch from './global-search.vue'
import type { BlogHeaderLink, BlogNavItem } from '@/api/blog-cms'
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

function isExternalUrl(url: string, explicitExternal: boolean): boolean {
  return explicitExternal || /^https?:\/\//i.test(url)
}

const visibleNavItems = computed<BlogNavItem[]>(() =>
  siteStore.blogConfig.navItems.filter(
    (item) => item.visible && item.label.trim() && item.path.trim(),
  ),
)

const visibleHeaderLinks = computed<BlogHeaderLink[]>(() =>
  siteStore.blogConfig.headerLinks.filter(
    (link) => link.visible && link.url.trim() && link.icon.trim(),
  ),
)

const activeNav = computed(() => {
  const path = route.path
  const direct = visibleNavItems.value.find(
    (item) => !isExternalUrl(item.path, item.external) && item.path === path,
  )
  if (direct) return direct.path
  if (path.startsWith('/posts') || path === '/archives') return '/posts'
  if (path.startsWith('/works')) return '/works'
  if (path.startsWith('/about')) return '/about'
  return path === '/' ? '/' : path
})

const navLayoutKey = computed(() =>
  visibleNavItems.value.map((item) => `${item.path}:${item.label}`).join('|'),
)

const indicatorStyle = useNavIndicator(desktopNav, activeNav, navLayoutKey)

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
  void siteStore.loadBlogConfig()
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
        <template v-for="item in visibleNavItems" :key="`${item.path}-${item.label}`">
          <a
            v-if="isExternalUrl(item.path, item.external)"
            :href="item.path"
            target="_blank"
            rel="noreferrer"
          >
            {{ item.label }}
          </a>
          <router-link
            v-else
            :to="item.path"
            active-class=""
            exact-active-class=""
            :class="{ selected: activeNav === item.path }"
            :aria-current="activeNav === item.path ? 'page' : undefined"
          >
            {{ item.label }}
          </router-link>
        </template>
        <span class="nav-indicator" :style="indicatorStyle" aria-hidden="true"></span>
      </nav>

      <div class="header-actions">
        <v-button variant="ghost" class="search-toggle" aria-label="全局搜索" @click="openSearch">
          <v-icon name="search" :size="15" />
          <span>搜索</span>
          <kbd>⌘K</kbd>
        </v-button>
        <v-theme-toggle size="sm" />
        <template v-for="link in visibleHeaderLinks" :key="`${link.url}-${link.label}`">
          <a
            v-if="isExternalUrl(link.url, link.external)"
            class="icon-link"
            :href="link.url"
            :aria-label="link.label"
            :title="link.label"
            target="_blank"
            rel="noreferrer"
          >
            <v-motion-svg
              v-if="link.iconType === 'motion'"
              :name="link.icon"
              :width="18"
              :height="18"
            />
            <v-icon v-else :name="link.icon" :size="17" />
          </a>
          <router-link
            v-else
            class="icon-link"
            :to="link.url"
            :aria-label="link.label"
            :title="link.label"
          >
            <v-motion-svg
              v-if="link.iconType === 'motion'"
              :name="link.icon"
              :width="18"
              :height="18"
            />
            <v-icon v-else :name="link.icon" :size="17" />
          </router-link>
        </template>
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
      <template v-for="item in visibleNavItems" :key="`m-${item.path}-${item.label}`">
        <a
          v-if="isExternalUrl(item.path, item.external)"
          :href="item.path"
          target="_blank"
          rel="noreferrer"
          @click="mobileOpen = false"
        >
          {{ item.label }}
        </a>
        <a
          v-else
          href="#"
          :class="{ selected: activeNav === item.path }"
          :aria-current="activeNav === item.path ? 'page' : undefined"
          @click.prevent="go(item.path)"
        >
          {{ item.label }}
        </a>
      </template>
      <a href="#" @click.prevent="go('/collection')">开源书签</a>
      <a href="#" @click.prevent="go('/archives')">文章归档</a>
    </nav>
  </header>
  <global-search v-model:open="searchOpen" :entries="searchEntries" @query="searchQuery = $event" />
</template>
