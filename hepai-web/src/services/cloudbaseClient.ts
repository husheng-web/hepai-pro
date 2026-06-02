import { clearAuthToken } from './httpClient'
import type { ApiResponse } from './types'

export class CloudBaseError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'CloudBaseError'
    this.code = code
  }
}

type WxCloud = {
  callFunction: (opts: {
    name: string
    data?: unknown
  }) => Promise<{ result?: unknown; errMsg?: string }>
  init?: (opts: { env?: string; traceUser?: boolean }) => void
}

declare global {
  interface Window {
    wx?: { cloud?: WxCloud }
  }
}

export function hasWxCloud(): boolean {
  if (typeof window === 'undefined') return false
  return typeof window.wx?.cloud?.callFunction === 'function'
}

function parseCloudResult<T>(raw: unknown): ApiResponse<T> {
  if (raw == null || typeof raw !== 'object') {
    throw new CloudBaseError('云函数返回格式无效')
  }
  const res = raw as ApiResponse<T>
  if (typeof res.success !== 'boolean') {
    throw new CloudBaseError('云函数返回缺少 success 字段')
  }
  if (!res.success) {
    const message = res.message ?? res.error ?? '云函数调用失败'
    if (res.code === 'AUTH_UNAUTHORIZED') {
      clearAuthToken()
    }
    throw new CloudBaseError(message, res.code)
  }
  return res
}

/**
 * Wrap wx.cloud.callFunction with ApiResponse parsing and auth error handling.
 */
export async function callCloudFunction<T>(
  name: string,
  action: string,
  payload?: unknown,
): Promise<ApiResponse<T>> {
  if (!hasWxCloud()) {
    throw new CloudBaseError('当前环境不支持 wx.cloud', 'SERVICE_UNAVAILABLE')
  }

  try {
    const callResult = await window.wx!.cloud!.callFunction({
      name,
      data: { action, payload },
    })
    return parseCloudResult<T>(callResult.result)
  } catch (e) {
    if (e instanceof CloudBaseError) throw e
    const msg = e instanceof Error ? e.message : '云函数调用失败'
    throw new CloudBaseError(msg, 'SERVICE_UNAVAILABLE')
  }
}
