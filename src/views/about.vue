<script setup lang="ts">
import { VIcon } from 'vork-ui'
import { siteConfig } from '../config'
import { capabilityMatrix, engineeringTimeline } from '../data/works'
</script>

<template>
  <div class="desk-shell">
    <div class="main-stream">
      <header class="page-header about-page-header">
        <div>
          <span class="page-eyebrow">ABOUT &amp; RESUME · 个人履历</span>
          <h1>你好，我是 {{ siteConfig.author }}</h1>
          <p>{{ siteConfig.role }}。擅长用系统化工程方法构建组件库与可评测的 AI Agent 应用。</p>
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
          <div v-for="pillar in capabilityMatrix" :key="pillar.title" class="resume-block">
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
          <div v-for="entry in engineeringTimeline" :key="entry.period" class="timeline-item">
            <span class="timeline-date">{{ entry.period }}</span>
            <div>
              <h3>{{ entry.title }}</h3>
              <p>{{ entry.description }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <aside class="dossier-rail" aria-label="履历操作栏">
      <div class="dossier-card">
        <div class="dossier-identity">
          <img
            class="dossier-avatar"
            :src="siteConfig.mark"
            alt="Maple's Blog 标识"
            width="44"
            height="44"
          />
          <div>
            <div class="dossier-name">{{ siteConfig.author }}</div>
            <div class="dossier-handle">{{ siteConfig.role }}</div>
          </div>
        </div>

        <div class="role-pill">
          <span class="role-dot" aria-hidden="true"></span>
          可沟通全栈工程师 / AI 应用岗位
        </div>

        <p class="dossier-bio">
          希望通过博客里的真实代码、架构复盘与线上可体验产品，替代空洞的自我介绍。
        </p>

        <div class="dossier-icon-row">
          <a
            :href="siteConfig.githubUrl"
            target="_blank"
            rel="noreferrer"
            class="dossier-icon-btn"
            title="GitHub"
            aria-label="GitHub"
            data-tooltip="GitHub"
          >
            <v-icon name="github" :size="17" />
          </a>
          <a
            :href="siteConfig.toolboxUrl"
            target="_blank"
            rel="noreferrer"
            class="dossier-icon-btn"
            title="工具箱"
            aria-label="工具箱"
            data-tooltip="工具箱"
          >
            <v-icon name="toolbox" :size="17" />
          </a>
        </div>
      </div>
    </aside>
  </div>
</template>
