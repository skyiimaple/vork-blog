<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VButton, VEmptyState, VFilterPills, VIcon, VInput, VModal } from 'vork-ui'
import type { SearchEntry } from '@/data/search-types'

export type { SearchEntry }

const props = defineProps<{ entries: SearchEntry[] }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ query: [value: string] }>()
const router = useRouter()

const query = ref('')
const selectedGroup = ref('全部')
const active = ref(-1)
const searchInputRef = ref<InstanceType<typeof VInput> | null>(null)

const groups = ['全部', '文章', '作品', '学习', '开源'] as const
const groupIcons: Record<SearchEntry['group'], string> = {
  文章: 'pen-line',
  作品: 'package',
  学习: 'book-open',
  开源: 'code-xml',
}

function openEntry(entry: SearchEntry, event: MouseEvent) {
  if (entry.href.startsWith('http')) return
  // Static HTML under public/ — let the browser navigate same-origin.
  if (/\.html(?:[?#]|$)/.test(entry.href)) {
    open.value = false
    return
  }
  event.preventDefault()
  open.value = false
  void router.push(entry.href)
}

const results = computed(() => {
  const words = query.value
    .normalize('NFKC')
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  return props.entries.filter((entry) => {
    const text = `${entry.title} ${entry.description} ${entry.content}`
      .normalize('NFKC')
      .toLocaleLowerCase()
    return (
      (selectedGroup.value === '全部' || selectedGroup.value === entry.group) &&
      words.every((word) => text.includes(word))
    )
  })
})

const visibleResults = computed(() =>
  query.value.trim() || selectedGroup.value !== '全部'
    ? results.value
    : (['文章', '作品', '学习', '开源'] as const).flatMap((group) =>
        results.value.filter((entry) => entry.group === group).slice(0, 2),
      ),
)

const groupOptions = computed(() =>
  groups.map((g) => ({
    label: g,
    value: g,
    count: g === '全部' ? props.entries.length : props.entries.filter((e) => e.group === g).length,
  })),
)

watch(open, async (value) => {
  if (value) {
    query.value = ''
    selectedGroup.value = '全部'
    active.value = -1
    await nextTick()
    searchInputRef.value?.focus()
  }
})

watch([query, selectedGroup], () => {
  active.value = -1
})

watch(query, (value) => {
  emit('query', value)
})

function move(direction: number) {
  if (!visibleResults.value.length) return
  active.value =
    active.value < 0
      ? direction > 0
        ? 0
        : visibleResults.value.length - 1
      : (active.value + direction + visibleResults.value.length) % visibleResults.value.length
  document.getElementById(`global-result-${active.value}`)?.scrollIntoView({ block: 'nearest' })
}

function choose() {
  if (visibleResults.value.length) {
    document.getElementById(`global-result-${Math.max(0, active.value)}`)?.click()
  }
}

function reset() {
  query.value = ''
  selectedGroup.value = '全部'
}

function updateGroup(value: string | number | readonly (string | number)[]) {
  const single = Array.isArray(value) ? (value[0] ?? '全部') : value
  selectedGroup.value = String(single)
}
</script>

<template>
  <v-modal :open="open" title="全局搜索" size="lg" @update:open="open = $event">
    <div class="flex flex-col gap-3" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)">
      <v-input
        ref="searchInputRef"
        v-model="query"
        prefix-icon="search"
        aria-label="搜索全站内容"
        placeholder="搜索文章、代表作品、学习专题、开源书签…"
        autocomplete="off"
        clearable
        @keydown.enter.prevent="choose"
      />

      <v-filter-pills
        :model-value="selectedGroup"
        :options="groupOptions"
        aria-label="搜索内容类型"
        @update:model-value="updateGroup"
      />

      <div class="text-muted-foreground text-xs">
        {{
          query.trim()
            ? `找到 ${results.length} 项相关内容`
            : selectedGroup === '全部'
              ? '从这些内容开始'
              : selectedGroup
        }}
      </div>

      <nav
        v-if="visibleResults.length"
        class="max-h-[340px] space-y-1 overflow-y-auto"
        aria-label="全局搜索结果"
      >
        <a
          v-for="(entry, index) in visibleResults"
          :id="`global-result-${index}`"
          :key="entry.id"
          :href="entry.href"
          :target="entry.href.startsWith('http') ? '_blank' : undefined"
          rel="noreferrer"
          class="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors"
          :class="active === index ? 'bg-accent text-foreground' : 'hover:bg-muted'"
          @click="openEntry(entry, $event)"
          @focus="active = index"
        >
          <span class="flex min-w-0 items-center gap-3">
            <span
              class="grid size-8 shrink-0 place-items-center rounded-md border"
              style="border-color: var(--vk-border)"
            >
              <v-icon :name="groupIcons[entry.group]" :size="16" />
            </span>
            <span class="min-w-0">
              <span class="block truncate text-sm font-medium">{{ entry.title }}</span>
              <span class="text-muted-foreground block truncate text-xs">
                {{ entry.description }}
              </span>
            </span>
          </span>
          <span class="text-muted-foreground shrink-0 text-xs">{{ entry.group }}</span>
        </a>
      </nav>

      <v-empty-state
        v-else
        icon="search"
        title="没有找到相关内容"
        description="试试其他关键词，或切换到全部内容。"
      >
        <template #action>
          <v-button variant="outline" size="sm" @click="reset">清除筛选</v-button>
        </template>
      </v-empty-state>
    </div>

    <template #footer>
      <div class="text-muted-foreground flex w-full items-center justify-between text-xs">
        <span>文章 · 作品 · 学习 · 开源书签</span>
        <span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>
      </div>
    </template>
  </v-modal>
</template>
