<script setup lang="ts">
import { VIcon, useToast } from 'vork-ui'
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
          <button
            type="button"
            class="dossier-email"
            :title="`复制邮箱 ${siteConfig.email}`"
            :aria-label="`复制邮箱 ${siteConfig.email}`"
            data-tooltip="复制邮箱"
            @click="copyEmail"
          >
            {{ siteConfig.email }}
          </button>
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
    </div>
  </aside>
</template>
