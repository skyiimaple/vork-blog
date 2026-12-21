export type LearnDocVariant = 'guide' | 'qa' | 'report'

export interface LearnDoc {
  slug: string
  title: string
  description: string
  variant: LearnDocVariant
  /** Parent topic slug for breadcrumb, if any. */
  topic?: string
  /** Library relative path served through the public file API. */
  libraryPath: string
}

export const learnDocs: LearnDoc[] = [
  {
    slug: 'ai-agent-guide',
    title: 'AI Agent 应用指南',
    description: '从架构到数据流转的完整指南',
    variant: 'guide',
    topic: 'agent',
    libraryPath: 'interview/ai-agent-application-guide.html',
  },
  {
    slug: 'ai-agent-principles-100',
    title: 'AI Agent 原理与常识 · 100 题',
    description: '题库与讲解，巩固基础概念',
    variant: 'qa',
    topic: 'agent',
    libraryPath: 'interview/2026-10-15/review/AI-Agent原理常识-100题.html',
  },
  {
    slug: 'ai-agent-application-100',
    title: 'AI Agent 应用 · 100 题',
    description: '场景题与实践要点',
    variant: 'qa',
    topic: 'agent',
    libraryPath: 'interview/2026-10-15/review/AI-Agent应用-100题.html',
  },
  {
    slug: 'vork-report',
    title: 'Vork Bot 开发报告与面试手册',
    description: '架构、链路与可展开的面试材料',
    variant: 'report',
    topic: 'vork',
    libraryPath: 'interview/vork-bot/2026-10-17/vork-bot-development-report-zh-CN.html',
  },
  {
    slug: 'vork-sdk-migration',
    title: 'Agents SDK 替换前后优化对比',
    description: '迁移动机、边界与结果对照',
    variant: 'report',
    topic: 'vork',
    libraryPath: 'interview/vork-bot/2026-10-17/agents-sdk-migration-comparison-zh-CN.html',
  },
]

export function getLearnDoc(slug: string) {
  return learnDocs.find((doc) => doc.slug === slug)
}
