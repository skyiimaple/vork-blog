export interface Envelope<T> {
  success: boolean
  message: string
  msgType: 'text'
  code: number
  data: T
  timestamp: string
}

export interface Page<T> {
  list: T[]
  pageIndex: number
  pageSize: number
  total: number
}

export function unwrap<T>(value: Envelope<T>): T {
  if (value.success !== true) throw new Error(value.message || '请求失败')
  return value.data
}
