<script setup lang="ts">
import { VIcon } from 'vork-ui'
import { learningIcons } from '../data/learning-icons'
import { topics } from '../data/topics'
</script>

<template>
  <div class="page-shell">
    <header class="page-header">
      <div>
        <span class="page-eyebrow">CURATED LEARNING TRACKS</span>
        <h1>系统学习专题与实战路线</h1>
        <p>按问题域组织的系统性材料：可运行实验代码、项目复盘手册与面试知识库。</p>
      </div>
      <router-link class="stream-link" to="/collection">前往开源书签（原开源发现）→</router-link>
    </header>

    <div class="learn-stack">
      <section v-for="topic in topics" :key="topic.slug" class="learn-track-card">
        <router-link :to="`/learn/${topic.slug}`" class="learn-track-top">
          <div class="learn-track-intro">
            <div class="learn-track-head">
              <span class="topic-badge-icon">
                <v-icon :name="learningIcons[topic.icon]" :size="18" />
              </span>
              <span class="guide-tag">{{ topic.category }}</span>
            </div>
            <h2>{{ topic.title }}</h2>
            <p>{{ topic.description }}</p>
            <div class="tag-row">
              <span v-for="tag in topic.tags" :key="tag" class="tech-tag">{{ tag }}</span>
            </div>
          </div>
          <span class="case-link">进入专题 ({{ topic.resources.length }}) →</span>
        </router-link>

        <div v-if="topic.resources.length" class="learn-chapters">
          <template v-for="item in topic.resources.slice(0, 6)" :key="item.title">
            <router-link v-if="item.route" :to="item.href" class="chapter-item">
              <span>{{ item.title }}</span>
              <span>↗</span>
            </router-link>
            <a v-else :href="item.href" target="_blank" rel="noreferrer" class="chapter-item">
              <span>{{ item.title }}</span>
              <span>↗</span>
            </a>
          </template>
        </div>
      </section>
    </div>

    <div class="bookmark-bar learn-bookmark-bar">
      <span>专题按问题组织，文章记录实践。想查看我收藏的第三方优秀开源项目或按时间回看？</span>
      <div class="bookmark-bar-links">
        <router-link to="/collection">开源书签（原「开源发现」）→</router-link>
        <router-link to="/archives">浏览所有记录 →</router-link>
      </div>
    </div>
  </div>
</template>
