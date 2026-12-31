import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import Collection from './collection.vue'
import { buildSearchEntries } from '../data/search'
import { projects as fallbackProjects } from '../data/projects'
import type { BookmarkListQuery, BookmarkPage } from '@/api/blog-cms'
import * as blogCmsApi from '@/api/blog-cms'

const recommendedRepositories = [
  'dlt-hub/dlt',
  'dagster-io/dagster',
  'pgvector/pgvector',
  'deepset-ai/haystack',
  'microsoft/graphrag',
  'livekit/agents',
  'pipecat-ai/pipecat',
  'langchain-ai/langgraph',
  'langchain-ai/deepagents',
  'browser-use/browser-use',
  'temporalio/temporal',
  'immich-app/immich',
  'medusajs/medusa',
  'HumanSignal/label-studio',
  'hiyouga/LlamaFactory',
  'huggingface/peft',
  'mlflow/mlflow',
  'vllm-project/vllm',
  'langfuse/langfuse',
  'open-telemetry/opentelemetry-collector',
]

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function pageOf(list: BookmarkPage['list'], extras: Partial<BookmarkPage> = {}): BookmarkPage {
  return {
    list,
    pageIndex: extras.pageIndex ?? 1,
    pageSize: extras.pageSize ?? 12,
    total: extras.total ?? list.length,
    categories: extras.categories ?? ['github', 'huggingface', 'skill'],
  }
}

async function mountCollection(path = '/collection') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/collection', component: Collection },
      { path: '/works', component: stub },
    ],
  })
  await router.push(path)
  await router.isReady()
  wrapper = mount(Collection, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return { page: wrapper, router }
}

it('shows a paginated first page, clean title, and outbound project cards', async () => {
  vi.spyOn(blogCmsApi, 'fetchBlogBookmarkPage').mockImplementation(async (query = {}) =>
    blogCmsApi.paginateBookmarks(fallbackProjects, query),
  )
  const { page } = await mountCollection()
  expect(page.get('h1').text()).toBe('开源书签')
  expect(page.text()).not.toContain('开源发现')
  const cards = page.findAll('.project-card')
  expect(cards).toHaveLength(12)
  expect(page.find('.pagination-bar').exists()).toBe(true)
  const urls = cards.map((card) => card.attributes('href')?.toLowerCase().replace(/\/$/, ''))
  expect(urls).toContain('https://github.com/nandhakishorm/laya')
  expect(urls).toContain('https://github.com/dream-num/univer')
  for (const repository of recommendedRepositories) {
    expect(
      fallbackProjects.some(
        (project) => project.url.toLowerCase() === `https://github.com/${repository.toLowerCase()}`,
      ),
      repository,
    ).toBe(true)
  }
  expect(new Set(urls).size).toBe(urls.length)
  for (const card of cards) {
    expect(card.attributes('target')).toBe('_blank')
    expect(card.attributes('rel')).toContain('noreferrer')
  }
})

it('renders a server-paginated bookmark page and keeps complete category tabs', async () => {
  const fetchPage = vi.spyOn(blogCmsApi, 'fetchBlogBookmarkPage').mockResolvedValue(
    pageOf(
      [
        {
          name: 'DeepSeek-V4.1-Flash-1214',
          description: '编码代理升级版',
          url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214',
          category: 'huggingface',
          added: '2026-12-21',
          initial: 'D',
        },
      ],
      { total: 25, categories: ['skill', 'github', 'huggingface'] },
    ),
  )
  const { page } = await mountCollection()
  expect(fetchPage).toHaveBeenCalledWith(expect.objectContaining({ pageIndex: 1, pageSize: 12 }))
  expect(page.findAll('.filter-tabs button').map((button) => button.text())).toEqual([
    '全部',
    'GitHub',
    'Hugging Face',
    'Skill',
  ])
  expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual([
    'DeepSeek-V4.1-Flash-1214',
  ])
  expect(page.find('.pagination-bar').exists()).toBe(true)
})

it('falls back to client-side filtering and pagination when the API returns an array catalog', async () => {
  vi.spyOn(blogCmsApi, 'fetchBlogBookmarkPage').mockImplementation(async (query = {}) =>
    blogCmsApi.paginateBookmarks(fallbackProjects, query),
  )
  const { page } = await mountCollection()
  const search = page.get('input[aria-label="搜索开源项目"]')
  await search.setValue('RTC 语音客服')
  await vi.waitFor(() => {
    expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual([
      'LiveKit Agents',
      'Pipecat',
    ])
  })
  await search.setValue('')
  await vi.waitFor(() => {
    expect(page.findAll('.project-card').length).toBe(12)
  })
  await page
    .findAll('.filter-tabs button')
    .find((button) => button.text() === 'GitHub')!
    .trigger('click')
  await flushPromises()
  await search.setValue('pgvector')
  await vi.waitFor(() => {
    expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual(['pgvector'])
  })
  await search.setValue('不存在的开源项目')
  await vi.waitFor(() => {
    expect(page.text()).toContain('这个方向还没有匹配的项目')
  })
  await page
    .findAll('button')
    .find((button) => button.text() === '查看全部')!
    .trigger('click')
  await flushPromises()
  expect(page.text()).toContain('Laya')
  await search.setValue('LangGraph')
  await vi.waitFor(() => {
    expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual(['LangGraph'])
  })
})

it('filters github, huggingface, and skill categories from a paginated response', async () => {
  const items = [
    {
      name: 'Freefall',
      description: '语音操控电脑',
      url: 'https://github.com/walidboulanouar/freefall',
      category: 'github',
      added: '2026-12-21',
      initial: 'F',
    },
    {
      name: 'DeepSeek-V4.1-Flash-1214',
      description: '编码代理升级版',
      url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214',
      category: 'huggingface',
      added: '2026-12-21',
      initial: 'D',
    },
    {
      name: 'gemini-skills',
      description: 'Google 官方 Gemini 技能库',
      url: 'https://github.com/google-gemini/gemini-skills',
      category: 'skill',
      added: '2026-12-21',
      initial: 'G',
    },
  ]
  vi.spyOn(blogCmsApi, 'fetchBlogBookmarkPage').mockImplementation(
    async (query: BookmarkListQuery = {}) =>
      pageOf(
        items.filter((item) => !query.category || item.category === query.category),
        { total: query.category ? 1 : 3 },
      ),
  )
  const { page } = await mountCollection()
  expect(page.findAll('.filter-tabs button').map((button) => button.text())).toEqual([
    '全部',
    'GitHub',
    'Hugging Face',
    'Skill',
  ])

  await page
    .findAll('.filter-tabs button')
    .find((button) => button.text() === 'Hugging Face')!
    .trigger('click')
  await flushPromises()
  expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual([
    'DeepSeek-V4.1-Flash-1214',
  ])

  await page
    .findAll('.filter-tabs button')
    .find((button) => button.text() === 'Skill')!
    .trigger('click')
  await flushPromises()
  expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual(['gemini-skills'])
})

it('resets to page 1 when category or search changes and syncs the URL', async () => {
  const fetchPage = vi
    .spyOn(blogCmsApi, 'fetchBlogBookmarkPage')
    .mockImplementation(async (query = {}) =>
      pageOf(fallbackProjects.slice(0, 12), {
        pageIndex: query.pageIndex ?? 1,
        total: 30,
      }),
    )
  const { page, router } = await mountCollection('/collection?page=2')
  expect(fetchPage).toHaveBeenCalledWith(expect.objectContaining({ pageIndex: 2, pageSize: 12 }))
  expect(router.currentRoute.value.query.page).toBe('2')

  await page
    .findAll('.filter-tabs button')
    .find((button) => button.text() === 'GitHub')!
    .trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.query).toEqual({ category: 'github' })
  expect(fetchPage).toHaveBeenLastCalledWith(
    expect.objectContaining({ pageIndex: 1, pageSize: 12, category: 'github' }),
  )

  await page.get('input[aria-label="搜索开源项目"]').setValue('  LangGraph  ')
  await vi.waitFor(() => {
    expect(router.currentRoute.value.query).toEqual({ category: 'github', q: 'LangGraph' })
  })
  expect(fetchPage).toHaveBeenLastCalledWith(
    expect.objectContaining({ pageIndex: 1, category: 'github', q: 'LangGraph' }),
  )
})

it('loads the requested page when pagination changes', async () => {
  const fetchPage = vi
    .spyOn(blogCmsApi, 'fetchBlogBookmarkPage')
    .mockImplementation(async (query = {}) => {
      const pageIndex = query.pageIndex ?? 1
      return pageOf(
        [
          {
            name: pageIndex === 1 ? 'Laya' : 'LangGraph',
            description: '分页项目',
            url: `https://github.com/example/page-${pageIndex}`,
            category: 'github',
            added: '2026-10-19',
            initial: pageIndex === 1 ? 'L' : 'L',
          },
        ],
        { pageIndex, total: 25 },
      )
    })
  const { page, router } = await mountCollection()
  expect(page.text()).toContain('Laya')
  const next = page
    .findAll('.vk-pagination__page')
    .find((button) => button.text() === '2' || button.attributes('aria-label')?.includes('下一'))
  expect(page.find('.pagination-bar').exists()).toBe(true)
  const pageTwo = page.findAll('.vk-pagination__page').find((button) => button.text() === '2')
  expect(pageTwo || next).toBeTruthy()
  await (pageTwo ?? next)!.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.query.page).toBe('2')
  expect(fetchPage).toHaveBeenLastCalledWith(
    expect.objectContaining({ pageIndex: 2, pageSize: 12 }),
  )
  expect(page.text()).toContain('LangGraph')
})

it('ignores a stale bookmark listing response that arrives out of order', async () => {
  let releaseFirst: (value: BookmarkPage) => void = () => undefined
  const fetchPage = vi.spyOn(blogCmsApi, 'fetchBlogBookmarkPage').mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        releaseFirst = resolve
      }),
  )
  fetchPage.mockResolvedValueOnce(
    pageOf(
      [
        {
          name: 'gemini-skills',
          description: 'Google 官方 Gemini 技能库',
          url: 'https://github.com/google-gemini/gemini-skills',
          category: 'skill',
          added: '2026-12-21',
          initial: 'G',
        },
      ],
      { total: 1 },
    ),
  )
  const { page } = await mountCollection()
  await page
    .findAll('.filter-tabs button')
    .find((button) => button.text() === 'Skill')!
    .trigger('click')
  await flushPromises()
  expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual(['gemini-skills'])

  releaseFirst(
    pageOf(
      [
        {
          name: 'Laya',
          description: '过期结果',
          url: 'https://github.com/NandhaKishorM/laya',
          category: 'github',
          added: '2026-10-09',
          initial: 'L',
        },
      ],
      { total: 1 },
    ),
  )
  await flushPromises()
  expect(page.findAll('.project-card h2').map((card) => card.text())).toEqual(['gemini-skills'])
  expect(page.text()).not.toContain('过期结果')
})

it('includes the practical repositories in global discovery search', () => {
  const entries = buildSearchEntries([]).filter((entry) => entry.group === '开源')
  for (const repository of recommendedRepositories) {
    expect(
      entries.some(
        (entry) => entry.href.toLowerCase() === `https://github.com/${repository.toLowerCase()}`,
      ),
      repository,
    ).toBe(true)
  }
  expect(entries.find((entry) => entry.title === 'LangGraph')?.description).toContain('Harness')
})
