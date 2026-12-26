import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it } from 'vitest'
import About from './about.vue'

const stub = { template: '<div />' }

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
})

it('renders about content in a single column without the right-side dossier rail', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/about', component: About },
      { path: '/works', component: stub },
    ],
  })
  await router.push('/about')
  await router.isReady()
  wrapper = mount(About, { global: { plugins: [createPinia(), router] } })
  await flushPromises()

  expect(wrapper.find('.page-shell').exists()).toBe(true)
  expect(wrapper.find('.dossier-rail').exists()).toBe(false)
  expect(wrapper.text()).toContain('核心能力矩阵')
  expect(wrapper.text()).toContain('工程经历与重要里程碑')
  expect(wrapper.text()).not.toContain('12 步实战体系')
})
