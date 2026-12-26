<script setup lang="ts">
import { onMounted } from 'vue'
import { useSiteStore } from '@/stores/site-store'

const siteStore = useSiteStore()

onMounted(() => {
  void siteStore.loadProfile()
})
</script>

<template>
  <div class="page-shell">
    <div class="main-stream">
      <header class="page-header about-page-header">
        <div>
          <span class="page-eyebrow">ABOUT &amp; RESUME · 个人履历</span>
          <h1>你好，我是 {{ siteStore.profile.author }}</h1>
          <p>{{ siteStore.profile.role }}。{{ siteStore.profile.aboutIntro }}</p>
        </div>
      </header>

      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>核心能力矩阵</h2>
            <span class="stream-count">有工程作品佐证</span>
          </div>
        </div>

        <div class="resume-grid">
          <div
            v-for="pillar in siteStore.profile.capabilityMatrix"
            :key="pillar.title"
            class="resume-block"
          >
            <h3>{{ pillar.title }}</h3>
            <ul>
              <li v-for="item in pillar.items" :key="item">{{ item }}</li>
            </ul>
          </div>
        </div>
      </section>

      <section>
        <div class="stream-head">
          <div class="stream-title-wrap">
            <h2>工程经历与重要里程碑</h2>
          </div>
          <router-link class="stream-link" to="/works">查看代表作拆解 →</router-link>
        </div>

        <div class="timeline-list">
          <div
            v-for="entry in siteStore.profile.engineeringTimeline"
            :key="`${entry.period}-${entry.title}`"
            class="timeline-item"
          >
            <span class="timeline-date">{{ entry.period }}</span>
            <div>
              <h3>{{ entry.title }}</h3>
              <p>{{ entry.description }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
