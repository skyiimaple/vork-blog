<script setup lang="ts">
import { siteConfig } from '@/config'
</script>

<template>
  <footer class="site-footer shell">
    <div class="footer-left">
      <router-link to="/" class="footer-wordmark">{{ siteConfig.title }}<span>.</span></router-link>
    </div>
    <nav aria-label="页脚导航">
      <router-link to="/posts">文章</router-link>
      <router-link to="/works">作品</router-link>
      <router-link to="/collection">开源书签</router-link>
      <router-link to="/archives">归档</router-link>
      <router-link to="/about">关于</router-link>
      <a v-if="siteConfig.uiUrl" :href="siteConfig.uiUrl" target="_blank" rel="noreferrer">UI</a>
      <a v-if="siteConfig.toolboxUrl" :href="siteConfig.toolboxUrl" target="_blank" rel="noreferrer"
        >工具箱</a
      >
      <a v-if="siteConfig.svgUrl" :href="siteConfig.svgUrl" target="_blank" rel="noreferrer">SVG</a>
    </nav>
    <span class="copyright">© {{ new Date().getFullYear() }} {{ siteConfig.author }}</span>
    <a class="icp-link" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer"
      >粤ICP备2026165355号</a
    >
  </footer>
</template>
