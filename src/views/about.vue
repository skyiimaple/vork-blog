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

const avatarSrc = computed(() => (avatarFailed.value ? siteConfig.mark : siteStore.authorAvatarUrl))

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

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim())
}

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

onMounted(() => {
  void siteStore.loadProfile()
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="page-shell">
    <div class="about-bento-grid">
      <!-- 1. Hero 宣言卡 -->
      <section class="about-bento-card about-span-7 about-hero-card">
        <div class="about-hero-top">
          <div class="about-hero-identity">
            <img
              class="about-hero-avatar"
              :src="avatarSrc"
              :alt="`${siteStore.profile.author} 头像`"
              width="56"
              height="56"
              @error="avatarFailed = true"
            />
            <div>
              <div class="about-hero-name">{{ siteStore.profile.author }}</div>
              <div class="about-hero-role">{{ siteStore.profile.role }}</div>
            </div>
          </div>
          <span v-if="siteStore.profile.aboutStatus" class="role-pill about-status-pill">
            <span class="role-dot" aria-hidden="true"></span>
            {{ siteStore.profile.aboutStatus }}
          </span>
        </div>

        <h1 class="about-hero-tagline">
          {{ siteStore.profile.aboutTagline || `你好，我是 ${siteStore.profile.author}` }}
        </h1>
        <p class="about-hero-intro">{{ siteStore.profile.aboutIntro }}</p>

        <div class="about-hero-actions">
          <button type="button" class="about-primary-btn" @click="copyEmail">
            复制邮箱 · {{ siteStore.profile.email || siteConfig.email }}
          </button>
          <router-link to="/works" class="about-secondary-btn">查看代表作拆解 →</router-link>
        </div>
      </section>

      <!-- 2. NOW · 最近在折腾 -->
      <section class="about-bento-card about-span-5 about-now-card">
        <div class="about-card-head">
          <span class="about-card-eyebrow">NOW · 最近在折腾</span>
          <span v-if="siteStore.profile.nowUpdatedAt" class="about-card-meta">
            {{ siteStore.profile.nowUpdatedAt }}
          </span>
        </div>

        <ul v-if="siteStore.profile.nowItems.length" class="about-now-list">
          <li v-for="item in siteStore.profile.nowItems" :key="item">
            <span class="about-now-dot" aria-hidden="true"></span>
            <span>{{ item }}</span>
          </li>
        </ul>
      </section>

      <!-- 3. 我的工程观 -->
      <section class="about-bento-card about-span-5">
        <div class="about-card-head">
          <h2 class="about-card-title">我的工程观</h2>
          <span class="about-card-meta">PRINCIPLES</span>
        </div>

        <div class="about-principle-list">
          <div
            v-for="(item, idx) in siteStore.profile.principles"
            :key="`${idx}-${item.title}`"
            class="about-principle-item"
          >
            <div class="about-principle-head">
              <span class="about-principle-num">{{ String(idx + 1).padStart(2, '0') }}</span>
              <h3>{{ item.title }}</h3>
            </div>
            <p v-if="item.description">{{ item.description }}</p>
          </div>
        </div>
      </section>

      <!-- 4. 正在维护的角落 -->
      <section class="about-bento-card about-span-7">
        <div class="about-card-head">
          <h2 class="about-card-title">正在维护的角落</h2>
          <span class="about-card-meta">VORK ECOSYSTEM</span>
        </div>

        <div class="about-eco-grid">
          <template
            v-for="item in siteStore.profile.ecosystemItems"
            :key="`${item.name}-${item.url}`"
          >
            <a
              v-if="item.url && isExternalUrl(item.url)"
              class="about-eco-card is-link"
              :href="item.url"
              target="_blank"
              rel="noreferrer"
            >
              <div class="about-eco-head">
                <h3>{{ item.name }}</h3>
                <span v-if="item.tag" class="about-eco-tag">{{ item.tag }}</span>
              </div>
              <p>{{ item.description }}</p>
            </a>
            <router-link v-else-if="item.url" class="about-eco-card is-link" :to="item.url">
              <div class="about-eco-head">
                <h3>{{ item.name }}</h3>
                <span v-if="item.tag" class="about-eco-tag">{{ item.tag }}</span>
              </div>
              <p>{{ item.description }}</p>
            </router-link>
            <div v-else class="about-eco-card">
              <div class="about-eco-head">
                <h3>{{ item.name }}</h3>
                <span v-if="item.tag" class="about-eco-tag">{{ item.tag }}</span>
              </div>
              <p>{{ item.description }}</p>
            </div>
          </template>
        </div>
      </section>

      <!-- 5. 走过的节点 -->
      <section class="about-bento-card about-span-7">
        <div class="about-card-head">
          <h2 class="about-card-title">走过的节点</h2>
          <span class="about-card-meta">TIMELINE</span>
        </div>

        <div class="about-timeline">
          <div
            v-for="entry in siteStore.profile.engineeringTimeline"
            :key="`${entry.period}-${entry.title}`"
            class="about-timeline-row"
          >
            <span class="timeline-date">{{ entry.period }}</span>
            <div>
              <h3>{{ entry.title }}</h3>
              <p>{{ entry.description }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. 代码之外 + 3D 翻转扫码卡 -->
      <div class="about-flip-stage about-span-5">
        <div class="dossier-card-flipper about-flip-inner" :class="{ 'is-flipped': flipped }">
          <section
            class="about-bento-card dossier-card-face dossier-card-face--front about-offline-card"
            :aria-hidden="flipped ? 'true' : undefined"
          >
            <div>
              <div class="about-card-head">
                <h2 class="about-card-title">代码之外</h2>
                <span class="about-card-meta">OFFLINE</span>
              </div>

              <div v-if="siteStore.profile.offlineTags.length" class="about-offline-tags">
                <span
                  v-for="tag in siteStore.profile.offlineTags"
                  :key="tag"
                  class="about-tag-chip"
                >
                  {{ tag }}
                </span>
              </div>

              <p v-if="siteStore.profile.offlineNote" class="about-offline-note">
                {{ siteStore.profile.offlineNote }}
              </p>
            </div>

            <div v-if="qrItems.length" class="about-offline-connect">
              <button
                type="button"
                class="dossier-connect-trigger"
                :aria-expanded="flipped"
                aria-label="认识一下，翻转卡片查看二维码"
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
          </section>

          <section
            v-if="qrItems.length"
            class="about-bento-card dossier-card-face dossier-card-face--back about-qr-back"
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
                aria-label="返回代码之外卡片"
                @click="flipped = false"
              >
                <v-icon name="arrow-left" :size="12" />
                <span>返回</span>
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
          </section>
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
  </div>
</template>
