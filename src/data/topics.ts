import type { BlogPost } from '../utils/posts'
import { learningChapters } from './learning-path'
import { engineeringChapters, engineeringHref } from './agent-engineering'
import type { LearningIconName } from './learning-icons'

export interface TopicResource {
  icon?: LearningIconName
  title: string
  description: string
  href: string
  kind: '文章' | '学习资料'
  /** App route (vue-router). External URLs use plain anchors. */
  route: boolean
}

export interface Topic {
  slug: string
  title: string
  category: string
  description: string
  tags: string[]
  icon: LearningIconName
  resources: TopicResource[]
}

export const topics: Topic[] = [
  {
    slug: 'agent',
    title: 'AI Agent：从原理到应用',
    category: 'AI Agent',
    description: '从模型、工具、记忆和上下文出发，建立完整的知识框架。',
    tags: ['原理常识', '应用实践'],
    icon: 'brainCircuit',
    resources: [
      {
        title: 'AI Agent 原理与常识 · 100 题',
        icon: 'brain',
        description: '题库与讲解，巩固基础概念',
        href: '/learn/docs/ai-agent-principles-100',
        kind: '学习资料',
        route: true,
      },
      {
        title: 'AI Agent 应用 · 100 题',
        icon: 'checklist',
        description: '场景题与实践要点',
        href: '/learn/docs/ai-agent-application-100',
        kind: '学习资料',
        route: true,
      },
      {
        title: 'AI Agent 应用指南',
        icon: 'book',
        description: '从架构到数据流转的完整指南',
        href: '/learn/docs/ai-agent-guide',
        kind: '学习资料',
        route: true,
      },
    ],
  },
  {
    slug: 'vork',
    title: 'Vork Bot 项目实践',
    category: '项目复盘',
    description: '串起项目架构、真实故障与工程取舍，整理能说清的实践经验。',
    tags: ['架构设计', '故障复盘'],
    icon: 'code',
    resources: [
      {
        title: 'Vork Bot 完整开发报告与面试手册',
        icon: 'notebook',
        description: '架构、链路与可展开的面试材料',
        href: '/learn/docs/vork-report',
        kind: '学习资料',
        route: true,
      },
      {
        title: 'Agents SDK 替换前后优化对比',
        icon: 'compare',
        description: '迁移动机、边界与结果对照',
        href: '/learn/docs/vork-sdk-migration',
        kind: '学习资料',
        route: true,
      },
    ],
  },
  {
    slug: 'tools',
    title: 'AI 编程工具观察',
    category: '开发工具',
    description: '理解不同工具如何组织模型、上下文与执行过程。',
    tags: ['Pi', 'Codex', 'Jev'],
    icon: 'terminal',
    resources: [],
  },
  {
    slug: 'agent-roadmap',
    title: 'Agent 学习路线',
    category: '学习路线',
    description: '从基础原理到电商 Agent 项目，串起学习档案、100 道场景题与架构实践。',
    tags: ['五阶段路线', '100 道面试题', '项目架构'],
    icon: 'route',
    resources: learningChapters.map((chapter) => ({
      icon: chapter.icon,
      title: chapter.title,
      description: chapter.description,
      href: `/learn/roadmap/${chapter.slug}`,
      kind: '学习资料',
      route: true,
    })),
  },
  {
    slug: 'agent-engineering',
    title: 'Agent 工程师 · 12 步实战',
    category: '工程实践',
    description: '按顺序完成 12 个练手项目，从零搭建可恢复、可控制、可评测的 Agent。',
    tags: ['从零跟做', '完整源码', '设计与面试'],
    icon: 'hammer',
    resources: engineeringChapters.map((chapter) => ({
      icon: chapter.icon,
      title: chapter.title,
      description: chapter.description,
      href: engineeringHref(chapter.slug),
      kind: chapter.kind,
      route: true,
    })),
  },
]

export function getTopic(slug: string) {
  return topics.find((topic) => topic.slug === slug)
}

export function topicWithPosts(slug: string, posts: BlogPost[]): Topic | undefined {
  const topic = topics.find((item) => item.slug === slug)
  if (!topic) return undefined
  if (slug !== 'tools') return topic
  return {
    ...topic,
    resources: posts.map((post) => ({
      title: post.title,
      description: post.summary,
      href: `/posts/${post.slug}`,
      kind: '文章' as const,
      route: true,
    })),
  }
}
