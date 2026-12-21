<script setup lang="ts">
import { VButton, useToast } from 'vork-ui'
import { siteConfig } from '@/config'
import { engineerMetrics, techStackGroups } from '@/data/works'

const toast = useToast()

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
  <aside class="dossier-rail" aria-label="工程师名片与履历摘要">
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
          <div class="dossier-handle">@{{ siteConfig.githubHandle }}</div>
        </div>
      </div>

      <div class="role-pill">
        <span class="role-dot" aria-hidden="true"></span>
        {{ siteConfig.role }}
      </div>

      <p class="dossier-bio">{{ siteConfig.bio }}</p>

      <div class="metric-strip">
        <div v-for="metric in engineerMetrics" :key="metric.label" class="metric-cell">
          <div class="metric-val">{{ metric.value }}</div>
          <div class="metric-lbl">{{ metric.label }}</div>
        </div>
      </div>

      <div class="stack-section">
        <div v-for="group in techStackGroups" :key="group.label">
          <div class="stack-group-label">{{ group.label }}</div>
          <div class="stack-pills">
            <span v-for="item in group.items" :key="item" class="stack-pill">{{ item }}</span>
          </div>
        </div>
      </div>

      <div class="dossier-actions">
        <router-link to="/about" class="dossier-primary-cta">
          阅读完整履历与项目拆解 →
        </router-link>
        <div class="utility-row">
          <a :href="siteConfig.githubUrl" target="_blank" rel="noreferrer" class="utility-btn">
            GitHub
          </a>
          <a :href="siteConfig.toolboxUrl" target="_blank" rel="noreferrer" class="utility-btn">
            工具箱
          </a>
          <a :href="siteConfig.svgUrl" target="_blank" rel="noreferrer" class="utility-btn">
            SVG
          </a>
          <v-button variant="outline" size="sm" class="utility-copy-btn" @click="copyEmail">
            复制邮箱
          </v-button>
        </div>
      </div>
    </div>

    <div class="rail-note-card">
      <strong>面试官快速入口</strong>
      点击上方按钮直接查阅完整履历与技术能力矩阵，或从左侧「代表工程作品」查看架构拆解。
    </div>
  </aside>
</template>
