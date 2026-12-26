import type { BlogPost } from '../utils/posts'
import { projects as fallbackProjects, type OpenSourceProject } from './projects'
import { works as fallbackWorks, type EngineeringWork } from './works'
import type { SearchEntry } from './search-types'

export function buildSearchEntries(
  posts: BlogPost[],
  works: EngineeringWork[] = fallbackWorks,
  projects: OpenSourceProject[] = fallbackProjects,
): SearchEntry[] {
  return [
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
