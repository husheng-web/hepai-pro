import Taro from '@tarojs/taro'
import { canUseWxCloud } from '../utils/wxCloud'
import { sanitizeCloudErrorForUser, logCloudError } from '../utils/cloudError'
import { clearAuthToken } from './httpClient'
import type { ApiResponse } from './types'

type CloudCallFn = (opts: {
  name: string
  data: { action: string; payload?: unknown }
}) => Promise<{ result?: unknown }>

/** 微信基础库为 wx.cloud；Taro.cloud 在部分版本不存在 */
function getCloudApi(): { callFunction: CloudCallFn } | null {
  const wxApi = typeof wx !== 'undefined' ? wx : undefined
  if (wxApi?.cloud && typeof wxApi.cloud.callFunction === 'function') {
    return wxApi.cloud as { callFunction: CloudCallFn }
  }
  const taroCloud = Taro.cloud as { callFunction?: CloudCallFn } | undefined
  if (taroCloud && typeof taroCloud.callFunction === 'function') {
    return taroCloud as { callFunction: CloudCallFn }
  }
  return null
}

export class CloudBaseError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'CloudBaseError'
    this.code = code
  }
}

export function hasWxCloud(): boolean {
  if (!canUseWxCloud()) return false
  return getCloudApi() != null
}

function unwrapCloudRaw(raw: unknown): unknown {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as unknown
    } catch {
      return raw
    }
  }
  return raw
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 将 CloudBase 各种历史返回格式规范为 ApiResponse */
export function normalizeCloudResult<T>(raw: unknown): ApiResponse<T> | null {
  const unwrapped = unwrapCloudRaw(raw)
  if (unwrapped == null) return null
  if (!isRecord(unwrapped)) return null

  if (typeof unwrapped.success === 'boolean') {
    const data = ('data' in unwrapped ? unwrapped.data : {}) as T
    return {
      success: unwrapped.success,
      data,
      message: typeof unwrapped.message === 'string' ? unwrapped.message : undefined,
      code: typeof unwrapped.code === 'string' ? unwrapped.code : undefined,
      error: typeof unwrapped.error === 'string' ? unwrapped.error : undefined,
    }
  }

  if (unwrapped.ok === true) {
    console.warn('[cloud] response uses ok:true without success, normalizing')
    return {
      success: true,
      data: ('data' in unwrapped ? unwrapped.data : unwrapped) as T,
      message: typeof unwrapped.message === 'string' ? unwrapped.message : undefined,
    }
  }

  if (unwrapped.ok === false) {
    console.warn('[cloud] response uses ok:false without success, normalizing')
    const msg =
      typeof unwrapped.message === 'string'
        ? unwrapped.message
        : typeof unwrapped.error === 'string'
          ? unwrapped.error
          : '云函数调用失败'
    return {
      success: false,
      data: null as T,
      message: msg,
      code: typeof unwrapped.code === 'string' ? unwrapped.code : undefined,
      error: msg,
    }
  }

  return null
}

function parseCloudResult<T>(raw: unknown): ApiResponse<T> {
  const normalized = normalizeCloudResult<T>(raw)
  if (normalized) {
    if (!normalized.success) {
      const rawMsg = normalized.message ?? normalized.error ?? '云函数调用失败'
      const message = sanitizeCloudErrorForUser(rawMsg)
      if (rawMsg !== message) logCloudError('parseCloudResult', rawMsg)
      if (normalized.code === 'AUTH_UNAUTHORIZED') {
        clearAuthToken()
      }
      throw new CloudBaseError(message, normalized.code)
    }
    return normalized
  }

  if (raw == null) {
    throw new CloudBaseError('云函数返回为空', 'SERVICE_UNAVAILABLE')
  }

  throw new CloudBaseError('云函数返回缺少 success 字段', 'SERVICE_UNAVAILABLE')
}

export async function callCloudFunction<T>(
  name: string,
  action: string,
  payload?: unknown,
): Promise<ApiResponse<T>> {
  const cloud = getCloudApi()
  if (!cloud) {
    throw new CloudBaseError('当前环境不支持 wx.cloud', 'SERVICE_UNAVAILABLE')
  }

  try {
    const callResult = await cloud.callFunction({
      name,
      data: { action, payload },
    })
    return parseCloudResult<T>(callResult.result)
  } catch (e) {
    if (e instanceof CloudBaseError) throw e
    logCloudError(`${name}.${action}`, e)
    const raw = e instanceof Error ? e.message : '云函数调用失败'
    throw new CloudBaseError(sanitizeCloudErrorForUser(raw), 'SERVICE_UNAVAILABLE')
  }
}
