import type { BlogPost } from '../utils/posts'
import { topics } from './topics'
import { projects } from './projects'
import { works } from './works'
import type { SearchEntry } from './search-types'
import { engineeringChapters, engineeringHref } from './agent-engineering'

export function buildSearchEntries(posts: BlogPost[]): SearchEntry[] {
  const topicEntries = topics.map((topic) => ({
    id: `topic-${topic.slug}`,
    title: topic.title,
    description: topic.description,
    group: '学习' as const,
    href: `/learn/${topic.slug}`,
    content: `${topic.category} ${topic.tags.join(' ')} ${topic.resources.map((r) => r.title).join(' ')}`,
  }))

  const materialEntries = topics.flatMap((topic) =>
    topic.resources
      .filter((resource) => resource.kind === '学习资料')
      .map((resource) => ({
        id: `material-${topic.slug}-${resource.title}`,
        title: resource.title,
        description: resource.description,
        group: '学习' as const,
        href: resource.href,
        content: `${topic.title} ${topic.category} ${resource.kind}`,
      })),
  )

  return [
    {
      id: 'library',
      title: '资料库',
      description: '浏览已公开的学习资料、面试手册、图示与附件。',
      group: '学习' as const,
      href: '/library',
      content: '资料库 文件 公开 教程 面试',
    },
    ...engineeringChapters
      .filter((chapter) => chapter.kind === '文章')
      .map((chapter) => ({
        id: `editorial-${chapter.slug}`,
        title: chapter.title,
        description: chapter.description,
        group: '文章' as const,
        href: engineeringHref(chapter.slug),
        content: 'Agent 工程 学习路线 MCP 状态机 沙箱 审批 轨迹评测',
      })),
    ...posts.map((post) => ({
      id: `post-${post.slug}`,
      title: post.title,
      description: post.summary,
      group: '文章' as const,
      href: `/posts/${post.slug}`,
      content: `${post.summary} ${post.category} ${post.tags.join(' ')} ${post.contentType}`,
    })),
    ...works.map((work) => ({
      id: `work-${work.id}`,
      title: work.title,
      description: work.summary,
      group: '作品' as const,
      href: '/works',
      content: `${work.category} ${work.badge} ${work.stack.join(' ')} ${work.bullets.join(' ')}`,
    })),
    ...topicEntries,
    ...materialEntries,
    ...projects.map((project) => ({
      id: `project-${project.name}`,
      title: project.name,
      description: project.description,
      group: '开源' as const,
      href: project.url,
      content: `${project.category} ${project.url} ${project.added}`,
    })),
  ]
}
