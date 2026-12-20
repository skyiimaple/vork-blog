import { createRouter, createWebHistory } from 'vue-router'
import { siteConfig } from '../config'
import { usePostStore } from '@/stores/post-store'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('../views/home.vue'), meta: { title: '首页' } },
    {
      path: '/posts',
      component: () => import('../views/posts.vue'),
      meta: { title: '文章' },
    },
    {
      path: '/posts/agent-engineering-12-steps',
      component: () => import('../views/engineering-guide.vue'),
      meta: { title: 'Agent 工程师 12 步学习路线解读', readingShell: true },
    },
    {
      path: '/posts/:slug',
      component: () => import('../views/post-detail.vue'),
      meta: { readingShell: true },
    },
    {
      path: '/works',
      component: () => import('../views/works.vue'),
      meta: { title: '作品' },
    },
    {
      path: '/learn',
      component: () => import('../views/learn.vue'),
      meta: { title: '专题' },
    },
    {
      path: '/learn/docs/:doc',
      component: () => import('../views/learn-doc.vue'),
      meta: { title: '学习资料' },
    },
    {
      path: '/learn/ai-agent-app-from-zero',
      component: () => import('../views/ai-agent-application-guide.vue'),
      meta: { title: 'AI Agent 应用开发' },
    },
    {
      path: '/learn/agent/guide',
      redirect: '/learn/docs/ai-agent-guide',
    },
    {
      path: '/learn/roadmap/:chapter',
      component: () => import('../views/learning-path.vue'),
      meta: { title: 'Agent 学习路线', readingShell: true },
    },
    {
      path: '/learn/engineering/:chapter',
      component: () => import('../views/engineering-guide.vue'),
      meta: { title: 'Agent 工程师 12 步实战', readingShell: true },
    },
    {
      path: '/learn/:slug',
      component: () => import('../views/topic-detail.vue'),
    },
    {
      path: '/collection',
      component: () => import('../views/collection.vue'),
      meta: { title: '开源书签' },
    },
    {
      path: '/bookmarks',
      redirect: '/collection',
    },
    {
      path: '/archives',
      component: () => import('../views/archives.vue'),
      meta: { title: '归档' },
    },
    {
      path: '/about',
      component: () => import('../views/about.vue'),
      meta: { title: '关于与履历' },
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('../views/not-found.vue'),
      meta: { title: '页面不存在' },
    },
  ],
  scrollBehavior(to, _from, saved) {
    if (
      (to.path.startsWith('/learn/roadmap/') ||
        to.path.startsWith('/learn/engineering/') ||
        to.path === '/posts/agent-engineering-12-steps') &&
      to.hash
    )
      return false
    if (to.meta.readingShell && to.hash) return false
    return saved || (to.hash ? { el: to.hash, top: 90 } : { top: 0 })
  },
})

router.beforeEach(async (to) => {
  // These authored learning resources and works showcase are local and do not require the posts API.
  if (
    to.path === '/works' ||
    to.path === '/learn' ||
    to.path === '/learn/agent-engineering' ||
    to.path.startsWith('/learn/engineering/') ||
    to.path === '/posts/agent-engineering-12-steps' ||
    to.path === '/learn/ai-agent-app-from-zero' ||
    to.path.startsWith('/learn/roadmap/') ||
    to.path === '/learn/agent-roadmap'
  )
    return
  await usePostStore().ensureLoaded()
})

router.afterEach((to) => {
  if (
    to.path.startsWith('/learn/docs/') ||
    to.path.startsWith('/learn/roadmap/') ||
    to.path.startsWith('/learn/engineering/') ||
    to.path === '/posts/agent-engineering-12-steps'
  )
    return
  document.title = `${String(to.meta.title || '文章')} · ${siteConfig.title}`
})
