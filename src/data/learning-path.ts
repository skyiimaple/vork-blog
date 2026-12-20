export const learningChapters = [
  {
    slug: 'overview',
    icon: 'route',
    title: '总体学习路线',
    description: '五个阶段、先修关系与可检查的阶段成果。',
  },
  {
    slug: 'foundations',
    icon: 'library',
    title: '第一阶段 · 基础与知识原理',
    description: '11 份学习档案：原理、实验、排错和掌握标准。',
  },
  {
    slug: 'interviews',
    icon: 'messages',
    title: '第一阶段 · 100 道场景面试题',
    description: '20 道原理、40 道工程、30 道架构、10 道综合设计，附定位证据、方案取舍与递进追问。',
  },
  {
    slug: 'projects',
    icon: 'compass',
    title: '第二阶段 · 项目架构与开源地图',
    description: '两大基础设施、九个电商项目、架构与数据流，以及 20 个开源参考。',
  },
  {
    slug: 'practice',
    icon: 'rocket',
    title: '第三至五阶段 · 实践与求职',
    description: '整理真实证据、模拟面试，并迁移到 WorkBuddy 等新工具。',
  },
] as const

const sources = import.meta.glob(
  ['../content/agent-route/*.md', '!../content/agent-route/README.md'],
  {
    query: '?raw',
    import: 'default',
  },
) as Record<string, () => Promise<string>>

export async function getLearningChapter(slug: string) {
  const chapter = learningChapters.find((item) => item.slug === slug)
  if (!chapter) return undefined
  const body = await sources[`../content/agent-route/${chapter.slug}.md`]?.()
  return body ? { ...chapter, body } : undefined
}
