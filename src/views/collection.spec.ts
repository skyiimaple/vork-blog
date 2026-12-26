import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, expect, it } from 'vitest'
import Collection from './collection.vue'
import { buildSearchEntries } from '../data/search'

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

let wrapper: ReturnType<typeof mount> | undefined
afterEach(() => wrapper?.unmount())

it('shows all practical-project repositories once and uses clean title', () => {
  wrapper = mount(Collection, { global: { plugins: [createPinia()] } })
  expect(wrapper.get('h1').text()).toBe('开源书签')
  expect(wrapper.text()).not.toContain('开源发现')
  const cards = wrapper.findAll('.project-card')
  const urls = cards.map((card) => card.attributes('href')?.toLowerCase().replace(/\/$/, ''))
  for (const repository of recommendedRepositories) {
    expect(
      urls.filter((url) => url === `https://github.com/${repository.toLowerCase()}`),
      repository,
    ).toHaveLength(1)
  }
  expect(urls).toContain('https://github.com/nandhakishorm/laya')
  expect(urls).toContain('https://github.com/dream-num/univer')
  expect(new Set(urls).size).toBe(urls.length)
  for (const card of cards) {
    expect(card.attributes('target')).toBe('_blank')
    expect(card.attributes('rel')).toContain('noreferrer')
  }
})

it('finds project directions and combines category filtering with keyword search', async () => {
  wrapper = mount(Collection, { global: { plugins: [createPinia()] } })
  const search = wrapper.get('input[aria-label="搜索开源项目"]')
  await search.setValue('RTC 语音客服')
  expect(wrapper.findAll('.project-card h2').map((card) => card.text())).toEqual([
    'LiveKit Agents',
    'Pipecat',
  ])
  await search.setValue('')
  await wrapper
    .findAll('.filter-tabs button')
    .find((button) => button.text() === '数据与基础设施')!
    .trigger('click')
  await search.setValue('pgvector')
  expect(wrapper.findAll('.project-card h2').map((card) => card.text())).toEqual(['pgvector'])
  await search.setValue('不存在的开源项目')
  expect(wrapper.text()).toContain('这个方向还没有匹配的项目')
  await wrapper
    .findAll('button')
    .find((button) => button.text() === '查看全部')!
    .trigger('click')
  expect(wrapper.text()).toContain('Laya')
  expect(wrapper.text()).toContain('LangGraph')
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
