<script setup lang="ts">
import { onMounted } from 'vue'
import { useToast } from 'vork-ui'
import { siteConfig } from '@/config'
import { useSiteStore } from '@/stores/site-store'

const toast = useToast()
const siteStore = useSiteStore()

onMounted(() => {
  void siteStore.loadProfile()
})

async function copyEmail() {
  const email = siteStore.profile.email || siteConfig.email
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(email)
      toast.success(`已复制邮箱 ${email}`)
      return
    }
  } catch {
    // Fallback to toast notice when clipboard API is blocked.
  }
  toast.info(`联系邮箱：${email}`)
}
</script>

<template>
  <aside class="dossier-rail" aria-label="工程师名片与履历摘要">
    <div class="dossier-card dossier-card-linked">
      <router-link
        to="/about"
        class="dossier-card-hit"
        :aria-label="`查看 ${siteStore.profile.author} 的关于页与完整履历`"
      />
      <div class="dossier-identity">
        <img
          class="dossier-avatar"
          :src="siteConfig.mark"
          alt="Maple's Blog 标识"
          width="44"
          height="44"
        />
        <div>
          <div class="dossier-name">{{ siteStore.profile.author }}</div>
          <button
            type="button"
            class="dossier-email"
            :title="`复制邮箱 ${siteStore.profile.email}`"
            :aria-label="`复制邮箱 ${siteStore.profile.email}`"
            data-tooltip="复制邮箱"
            @click="copyEmail"
          >
            {{ siteStore.profile.email }}
          </button>
        </div>
      </div>

      <div class="role-pill">
        <span class="role-dot" aria-hidden="true"></span>
        {{ siteStore.profile.role }}
      </div>

      <p class="dossier-bio">{{ siteStore.profile.bio }}</p>

      <div v-if="siteStore.profile.metrics.length" class="metric-strip">
        <div v-for="metric in siteStore.profile.metrics" :key="metric.label" class="metric-cell">
          <div class="metric-val">{{ metric.value }}</div>
          <div class="metric-lbl">{{ metric.label }}</div>
        </div>
      </div>

      <div v-if="siteStore.profile.techStackGroups.length" class="stack-section">
        <div v-for="group in siteStore.profile.techStackGroups" :key="group.label">
          <div class="stack-group-label">{{ group.label }}</div>
          <div class="stack-pills">
            <span v-for="item in group.items" :key="item" class="stack-pill">{{ item }}</span>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
