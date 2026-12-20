import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useTheme } from 'vork-ui'

const LEGACY_THEME_KEY = 'shrimp-blog:theme'

export const useAppearanceStore = defineStore('appearance', () => {
  const { resolvedTheme, toggleTheme } = useTheme('vork:theme')
  const dark = computed(() => resolvedTheme.value === 'dark')

  function toggle() {
    toggleTheme()
    try {
      localStorage.setItem(LEGACY_THEME_KEY, dark.value ? 'dark' : 'light')
    } catch {
      // Ignore storage failures
    }
  }

  return { dark, resolvedTheme, toggle }
})
