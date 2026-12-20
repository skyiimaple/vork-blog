import type { ApiResponse, PageData } from '@telosia/vork-sdk'

export type Envelope<T> = ApiResponse<T>
export type Page<T> = PageData<T>

export function unwrap<T>(value: Envelope<T>): T {
  if (value.success !== true) throw new Error(value.message || '请求失败')
  return value.data
}
