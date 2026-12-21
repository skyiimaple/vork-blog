import type { BlogPost } from '../utils/posts'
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
    slug: 'tools',
    title: 'AI 编程工具观察',
    category: '开发工具',
    description: '理解不同工具如何组织模型、上下文与执行过程。',
    tags: ['Pi', 'Codex', 'Jev'],
    icon: 'terminal',
    resources: [],
  },
]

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
