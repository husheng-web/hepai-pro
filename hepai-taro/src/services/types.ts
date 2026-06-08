import type { Dispatch } from 'react'
import type { AppAction, AppState } from '../store/appTypes'

export type ApiErrorCode =
  | 'OK'
  | 'VALIDATION_ERROR'
  | 'AUTH_UNAUTHORIZED'
  | 'AUTH_FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'STATE_INVALID'
  | 'QUOTA_EXCEEDED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'

export type ApiResponse<T> = {
  success: boolean
  data: T
  message?: string
  code?: ApiErrorCode | string
  error?: string
  /** 云函数失败后使用本地演示数据 */
  demoFallback?: boolean
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export type HttpRequestOptions = {
  method: HttpMethod
  path: string
  body?: unknown
  token?: boolean
}

export type ServiceDeps = {
  getState: () => AppState
  dispatch: Dispatch<AppAction>
}

export type CloudRequestOptions = {
  name: string
  action: string
  payload?: unknown
}

export type RequestOptions = {
  fallback?: unknown
  message?: string
  http?: HttpRequestOptions
  /** Explicit CloudBase route; auto-resolved from http when cloudbaseEnabled */
  cloud?: CloudRequestOptions
  /** default: true for GET, false for mutating methods */
  allowMockFallback?: boolean
  /** Called after successful HTTP response (before write handler dispatch) */
  onHttpSuccess?: (data: unknown) => void | Promise<void>
}
