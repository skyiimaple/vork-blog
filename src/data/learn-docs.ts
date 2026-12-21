export type LearnDocVariant = 'guide' | 'qa'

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
]

export function getLearnDoc(slug: string) {
  return learnDocs.find((doc) => doc.slug === slug)
}
