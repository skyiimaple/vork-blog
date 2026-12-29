<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VIcon, useToast } from 'vork-ui'
import { resolveMediaUrl } from '@/api/files'
import { siteConfig } from '@/config'
import { useSiteStore } from '@/stores/site-store'

interface QrCodeItem {
  key: 'miniapp' | 'wechat'
  label: string
  caption: string
  src: string
}

const toast = useToast()
const siteStore = useSiteStore()
const avatarFailed = ref(false)
const flipped = ref(false)
const activeQr = ref<QrCodeItem | null>(null)

const avatarSrc = computed(() => {
  if (avatarFailed.value) return siteConfig.mark
  return siteStore.authorAvatarUrl
})

const qrItems = computed<QrCodeItem[]>(() => {
  const items: QrCodeItem[] = []
  const miniappSrc = resolveMediaUrl(siteStore.profile.miniappQrUrl)
  if (miniappSrc) {
    items.push({
      key: 'miniapp',
      label: siteStore.profile.miniappQrLabel || '小程序',
      caption: '微信扫一扫体验小程序',
      src: miniappSrc,
    })
  }
  const wechatSrc = resolveMediaUrl(siteStore.profile.wechatQrUrl)
  if (wechatSrc) {
    items.push({
      key: 'wechat',
      label: siteStore.profile.wechatQrLabel || '微信公众号',
      caption: '微信扫一扫关注公众号',
      src: wechatSrc,
    })
  }
  return items
})

const connectSubtitle = computed(() => qrItems.value.map((item) => item.label).join(' · '))

watch(
  () => siteStore.profile.avatarUrl,
  () => {
    avatarFailed.value = false
  },
)

watch(qrItems, (items) => {
  if (!items.length) {
    flipped.value = false
    activeQr.value = null
  }
})

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (activeQr.value) {
    activeQr.value = null
    return
  }
  if (flipped.value) {
    flipped.value = false
  }
}

onMounted(() => {
  void siteStore.loadProfile()
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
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
    <div class="dossier-flip-stage">
      <div class="dossier-card-flipper" :class="{ 'is-flipped': flipped }">
        <div
          class="dossier-card dossier-card-linked dossier-card-face dossier-card-face--front"
          :aria-hidden="flipped ? 'true' : undefined"
        >
          <router-link
            to="/about"
            class="dossier-card-hit"
            :aria-label="`查看 ${siteStore.profile.author} 的关于页与完整履历`"
          />
          <div class="dossier-identity">
            <img
              class="dossier-avatar"
              :src="avatarSrc"
              :alt="`${siteStore.profile.author} 头像`"
              width="44"
              height="44"
              @error="avatarFailed = true"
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
            <div
              v-for="metric in siteStore.profile.metrics"
              :key="metric.label"
              class="metric-cell"
            >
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

          <div v-if="qrItems.length" class="dossier-connect-section">
            <button
              type="button"
              class="dossier-connect-trigger"
              :aria-expanded="flipped"
              aria-label="认识一下，翻转名片查看二维码"
              @click="flipped = true"
            >
              <span class="dossier-connect-copy">
                <span class="dossier-connect-badge" aria-hidden="true">
                  <v-icon name="messages-square" :size="14" />
                </span>
                <span class="dossier-connect-text">
                  <span class="dossier-connect-title">认识一下 · 关注博主</span>
                  <span class="dossier-connect-sub">{{ connectSubtitle }}</span>
                </span>
              </span>
              <span class="dossier-connect-action" aria-hidden="true">查看</span>
            </button>
          </div>
        </div>

        <div
          v-if="qrItems.length"
          class="dossier-card dossier-card-face dossier-card-face--back"
          :aria-hidden="flipped ? undefined : 'true'"
        >
          <div class="dossier-back-head">
            <div class="dossier-back-author">
              <img
                class="dossier-back-avatar"
                :src="avatarSrc"
                alt=""
                width="24"
                height="24"
                @error="avatarFailed = true"
              />
              <span>关注 {{ siteStore.profile.author }}</span>
            </div>
            <button
              type="button"
              class="dossier-flip-back"
              aria-label="返回名片正面"
              @click="flipped = false"
            >
              <v-icon name="arrow-left" :size="12" />
              <span>返回名片</span>
            </button>
          </div>

          <div class="dossier-back-body">
            <div class="dossier-qr-grid" :class="{ 'is-single': qrItems.length === 1 }">
              <button
                v-for="item in qrItems"
                :key="item.key"
                type="button"
                class="dossier-qr-item"
                :aria-label="`放大查看${item.label}二维码`"
                @click="activeQr = item"
              >
                <span class="dossier-qr-frame">
                  <img :src="item.src" :alt="`${item.label}二维码`" loading="lazy" />
                </span>
                <span class="dossier-qr-label">{{ item.label }}</span>
              </button>
            </div>
          </div>

          <p class="dossier-back-tip">微信扫一扫 · 点击二维码可放大</p>
        </div>
      </div>
    </div>

    <teleport to="body">
      <div
        v-if="activeQr"
        class="dossier-qr-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="`${activeQr.label}二维码`"
        @click.self="activeQr = null"
      >
        <div class="dossier-qr-dialog">
          <div class="dossier-qr-dialog-head">
            <h3>{{ activeQr.label }}</h3>
            <button
              type="button"
              class="dossier-qr-close"
              aria-label="关闭二维码预览"
              @click="activeQr = null"
            >
              ×
            </button>
          </div>
          <div class="dossier-qr-dialog-frame">
            <img :src="activeQr.src" :alt="`${activeQr.label}二维码`" width="220" height="220" />
          </div>
          <p class="dossier-qr-dialog-caption">{{ activeQr.caption }}</p>
        </div>
      </div>
    </teleport>
  </aside>
</template>
