<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VButton, VIcon, VInput } from 'vork-ui'
import { useSiteStore } from '@/stores/site-store'

const siteStore = useSiteStore()
const search = ref('')
const collectionCategory = ref('全部')

onMounted(() => {
  void siteStore.loadBookmarks()
})

const CATEGORY_META: Record<string, { label: string; icon: string }> = {
  github: { label: 'GitHub', icon: 'github' },
  huggingface: { label: 'Hugging Face', icon: 'brain-circuit' },
  skill: { label: 'Skill', icon: 'wand-sparkles' },
}

function categoryLabel(value: string) {
  if (value === '全部') return value
  return CATEGORY_META[value]?.label ?? value
}

function categoryIcon(value: string) {
  return CATEGORY_META[value]?.icon ?? 'github'
}

const filteredProjects = computed(() =>
  siteStore.bookmarks.filter(
    (p) =>
      (collectionCategory.value === '全部' || p.category === collectionCategory.value) &&
      `${p.name} ${p.description} ${p.category} ${categoryLabel(p.category)}`
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
  ),
)

function resetFilters() {
  search.value = ''
  collectionCategory.value = '全部'
}

function formatAdded(date: string) {
  return date.replace(/-/g, '.').slice(0, 10)
}
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">OPEN SOURCE BOOKMARKS</span>
        <h1>开源书签</h1>
        <p>
          日常研究与周报沉淀的 GitHub、Hugging Face 与 Agent Skill
          开源书签；我自己的工程代表作请查看
          <router-link to="/works" class="inline-accent-link">作品页面 →</router-link>
        </p>
      </div>
      <router-link to="/works" class="stream-link">查看我的代表作品 →</router-link>
    </header>

    <div class="collection-toolbar">
      <div class="filter-tabs" aria-label="项目分类">
        <v-button
          v-for="item in siteStore.bookmarkCategories"
          :key="item"
          variant="ghost"
          :class="{ active: collectionCategory === item }"
          @click="collectionCategory = item"
        >
          {{ categoryLabel(item) }}
        </v-button>
      </div>
      <label class="search-field">
        <v-input
          v-model="search"
          size="sm"
          prefix-icon="search"
          aria-label="搜索开源项目"
          placeholder="搜索项目或方向"
          clearable
        />
      </label>
    </div>

    <div v-if="filteredProjects.length" class="project-grid">
      <a
        v-for="project in filteredProjects"
        :key="project.url"
        class="project-card"
        :href="project.url"
        target="_blank"
        rel="noreferrer"
      >
        <div class="project-top">
          <span class="project-avatar">{{ project.initial }}</span>
          <v-icon :name="categoryIcon(project.category)" :size="17" />
        </div>
        <h2>{{ project.name }}</h2>
        <p>{{ project.description }}</p>
        <div class="project-bottom">
          <span class="case-badge">{{ categoryLabel(project.category) }}</span>
          <span>{{ formatAdded(project.added) }} 收录</span>
        </div>
      </a>
    </div>

    <div v-else class="empty-state">
      <v-icon name="sliders-horizontal" :size="25" />
      <h2>这个方向还没有匹配的项目</h2>
      <p>试试其他关键词或分类。</p>
      <v-button variant="outline" @click="resetFilters">查看全部</v-button>
    </div>

    <p class="collection-footnote">项目卡片会在新窗口打开原仓库。</p>
  </div>
</template>
