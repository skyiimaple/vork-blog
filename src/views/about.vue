<script setup lang="ts">
import { VButton, useToast } from 'vork-ui'
import { siteConfig } from '../config'
import { capabilityMatrix, engineeringTimeline } from '../data/works'

const toast = useToast()

function printResume() {
  if (typeof window !== 'undefined') window.print()
}

async function copyEmail() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(siteConfig.email)
      toast.success(`已复制邮箱 ${siteConfig.email}`)
      return
    }
  } catch {
    // Fallback to toast notice when clipboard API is blocked.
  }
  toast.info(`联系邮箱：${siteConfig.email}`)
}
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
          可沟通全栈前端 / AI 应用岗位
        </div>

        <p class="dossier-bio">
          希望通过博客里的真实代码、架构复盘与线上可体验产品，替代空洞的自我介绍。
        </p>

        <div class="dossier-actions">
          <v-button variant="primary" class="about-action-full" @click="printResume">
            打印 / 导出简历 PDF
          </v-button>
          <v-button variant="outline" class="about-action-full" @click="copyEmail">
            一键复制邮箱（{{ siteConfig.email }}）
          </v-button>
          <div class="utility-row about-utility-links">
            <a :href="siteConfig.githubUrl" target="_blank" rel="noreferrer" class="utility-btn">
              GitHub 主页 ↗
            </a>
            <a :href="siteConfig.toolboxUrl" target="_blank" rel="noreferrer" class="utility-btn">
              在线工具箱 ↗
            </a>
            <a :href="siteConfig.svgUrl" target="_blank" rel="noreferrer" class="utility-btn">
              在线 SVG ↗
            </a>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>
