import raw from '../content/projects.json'

export interface OpenSourceProject {
  name: string
  description: string
  url: string
  category: string
  added: string
  initial: string
}

export const projects: OpenSourceProject[] = (raw as Omit<OpenSourceProject, 'initial'>[]).map(
  (project) => ({
    ...project,
    initial: project.name.slice(0, 1).toUpperCase(),
  }),
)

export const projectCategories = ['全部', ...new Set(projects.map((p) => p.category))]
