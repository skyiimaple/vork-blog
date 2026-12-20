import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchPublishedPosts } from '@/api/posts'
import type { BlogPost } from '@/utils/posts'

export const usePostStore = defineStore('posts', () => {
  const posts = ref<BlogPost[]>([])
  const ready = ref(false)
  const error = ref('')
  const loading = ref(false)
  let pending: Promise<void> | null = null

  async function ensureLoaded() {
    if (ready.value) return
    if (!pending) {
      error.value = ''
      loading.value = true
      pending = fetchPublishedPosts()
        .then((items) => {
          posts.value = items
          error.value = ''
          ready.value = true
        })
        .catch((reason: unknown) => {
          error.value = reason instanceof Error ? reason.message : '文章加载失败'
          ready.value = false
        })
        .finally(() => {
          loading.value = false
          pending = null
        })
    }
    await pending
  }

  return { posts, ready, error, loading, ensureLoaded }
})
