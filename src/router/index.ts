import { createRouter, createWebHistory } from 'vue-router'
import { siteConfig } from '../config'
import { applyPageMeta } from '@/composables/use-page-meta'

function libraryRedirect(prefix: string, pathMatch: unknown) {
  const rest = Array.isArray(pathMatch)
    ? pathMatch.join('/')
    : typeof pathMatch === 'string'
      ? pathMatch
      : ''
  return rest ? `/library/p/${prefix}/${rest}` : `/library?folder=${prefix}`
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('../views/home.vue'),
      meta: { title: '首页', description: siteConfig.description },
    },
    {
      path: '/posts',
      component: () => import('../views/posts.vue'),
      meta: {
        title: '文章',
        description: '按分类、内容类型与关键词浏览深度文章、AI 速递和每周汇总。',
      },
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
      meta: { title: '作品', description: '代表工程作品与架构拆解。' },
    },
    {
      path: '/learn',
      component: () => import('../views/learn.vue'),
      meta: { title: '专题', description: '系统学习专题与工程实践路线。' },
    },
    {
      path: '/library',
      component: () => import('../views/library.vue'),
      meta: { title: '资料库', description: '浏览已公开的学习资料、面试手册、图示与附件。' },
    },
    {
      path: '/library/files/:id',
      component: () => import('../views/library-file.vue'),
      meta: { title: '资料' },
    },
    {
      path: '/library/p/:pathMatch(.*)*',
      component: () => import('../views/library-file.vue'),
      meta: { title: '资料' },
    },
    {
      path: '/learning/:pathMatch(.*)*',
      redirect: (to) => libraryRedirect('learning', to.params.pathMatch),
    },
    {
      path: '/interview/:pathMatch(.*)*',
      redirect: (to) => libraryRedirect('interview', to.params.pathMatch),
    },
    {
      path: '/images/:pathMatch(.*)*',
      redirect: (to) => libraryRedirect('images', to.params.pathMatch),
    },
    {
      path: '/assets/:pathMatch(.*)*',
      redirect: (to) => libraryRedirect('assets', to.params.pathMatch),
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
      meta: { title: '开源书签', description: '平时收集的优秀仓库与实践项目。' },
    },
    {
      path: '/bookmarks',
      redirect: '/collection',
    },
    {
      path: '/archives',
      component: () => import('../views/archives.vue'),
      meta: { title: '归档', description: '按时间分页浏览已发布文章。' },
    },
    {
      path: '/about',
      component: () => import('../views/about.vue'),
      meta: { title: '关于与履历', description: siteConfig.bio },
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('../views/not-found.vue'),
      meta: { title: '页面不存在', description: '这条小路还没有记录。', robots: 'noindex,follow' },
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

router.afterEach((to) => {
  if (
    to.path.startsWith('/learn/docs/') ||
    to.path.startsWith('/learn/roadmap/') ||
    to.path.startsWith('/learn/engineering/') ||
    to.path.startsWith('/library/') ||
    to.path === '/posts/agent-engineering-12-steps' ||
    (to.path.startsWith('/posts/') && to.path !== '/posts')
  )
    return
  applyPageMeta({
    title: String(to.meta.title || '文章'),
    description:
      typeof to.meta.description === 'string' ? to.meta.description : siteConfig.description,
    path: to.fullPath,
    robots: typeof to.meta.robots === 'string' ? to.meta.robots : 'index,follow',
  })
})
