import { createApp, nextTick } from 'vue'
import { postPageView, readVisitorId, trackPageViews } from './analytics'
import { createPinia } from 'pinia'
import App from './app.vue'
import { router } from './router'
import './assets/main.css'
import './assets/learn-docs.css'
import 'vork-ui/style.css'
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
