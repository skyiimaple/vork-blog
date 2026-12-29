import { createApp, nextTick } from 'vue'
import { loadRemoteIcons } from 'vork-ui'
import { postPageView, readVisitorId, trackPageViews } from './analytics'
import { createPinia } from 'pinia'
import App from './app.vue'
import { router } from './router'
import './assets/main.css'
import 'vork-ui/style.css'

const rawAssetsBase = import.meta.env.VITE_ASSETS_BASE_URL
const assetsBase = (rawAssetsBase === undefined ? 'https://image.vorkweb.cn' : rawAssetsBase)
  .trim()
  .replace(/\/+$/, '')
if (assetsBase && assetsBase !== 'off') {
  void loadRemoteIcons(`${assetsBase}/icons/manifest.json`).catch(() => {})
}

trackPageViews(router, nextTick, (path) => {
  postPageView({
    site: 'blog',
    path,
    title: document.title.slice(0, 240),
    visitorId: readVisitorId(),
    apiBase: import.meta.env.VITE_ANALYTICS_API_BASE,
  })
})
createApp(App).use(createPinia()).use(router).mount('#app')
