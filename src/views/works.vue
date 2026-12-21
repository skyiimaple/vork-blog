<script setup lang="ts">
import { computed, ref } from 'vue'
import { VButton, VIcon } from 'vork-ui'
import { workCategories, works } from '@/data/works'

const selectedCategory = ref('全部')

const filteredWorks = computed(() =>
  works.filter(
    (work) => selectedCategory.value === '全部' || work.category === selectedCategory.value,
  ),
)
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">SELECTED WORKS · PORTFOLIO</span>
        <h1>代表作品与工程拆解</h1>
        <p>面向面试官与技术同行的真实可验证项目：架构边界、设计取舍、组件库与生产实践。</p>
      </div>
      <router-link to="/about" class="dossier-primary-cta page-header-cta">
        查看完整履历与能力矩阵 →
      </router-link>
    </header>

    <div class="filter-bar works-filter-bar">
      <div class="filter-tabs" aria-label="作品分类">
        <v-button
          v-for="item in workCategories"
          :key="item"
          variant="ghost"
          :class="{ active: selectedCategory === item }"
          @click="selectedCategory = item"
        >
          {{ item }}
        </v-button>
      </div>
      <span class="stream-count">共 {{ filteredWorks.length }} 项代表工程</span>
    </div>

    <div class="works-deep-grid">
      <article v-for="work in filteredWorks" :key="work.id" class="work-deep-card">
        <div>
          <div class="case-head">
            <span class="cat-pill">{{ work.category }}</span>
            <span class="case-badge">{{ work.badge }}</span>
          </div>
          <h2>{{ work.title }}</h2>
          <p class="work-deep-summary">{{ work.summary }}</p>
          <div class="work-metrics-row">
            <span v-for="metric in work.metrics" :key="metric" class="work-metric-chip">
              {{ metric }}
            </span>
          </div>
          <ul class="work-bullets">
            <li v-for="bullet in work.bullets" :key="bullet">{{ bullet }}</li>
          </ul>
        </div>

        <div>
          <div class="work-proof-panel">{{ work.proof }}</div>
          <div class="work-card-foot">
            <div class="tag-row">
              <span v-for="tech in work.stack" :key="tech" class="tech-tag">{{ tech }}</span>
            </div>
            <div class="work-links-row">
              <template v-for="link in work.links" :key="link.to || link.href">
                <router-link v-if="link.to" :to="link.to" class="work-link-primary">
                  {{ link.label }}
                  <span class="work-link-arrow" aria-hidden="true">
                    <v-icon name="arrow-right" :size="14" />
                  </span>
                </router-link>
                <a
                  v-else-if="link.href"
                  :href="link.href"
                  target="_blank"
                  rel="noreferrer"
                  class="work-link-ext"
                >
                  {{ link.label }}
                  <span class="work-link-arrow" aria-hidden="true">
                    <v-icon name="arrow-right" :size="14" />
                  </span>
                </a>
              </template>
            </div>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
