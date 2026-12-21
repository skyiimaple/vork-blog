export type FileVisibility = 'PUBLIC' | 'HIDDEN'

export interface PublicFile {
  id: number
  name: string
  relativePath: string | null
  mimeType: string
  extension: string
  sizeBytes: number
  visibility: FileVisibility
  folder: string | null
  createdAt: string | null
  updatedAt: string | null
  contentPath: string
  libraryPath: string | null
}

export interface FileGroup {
  folder: string
  count: number
}

export interface FileListQuery {
  pageIndex?: number
  pageSize?: number
  folder?: string
  q?: string
}

export type FileKind = 'markdown' | 'text' | 'html' | 'pdf' | 'image' | 'svg' | 'download'
