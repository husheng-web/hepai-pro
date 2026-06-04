import { canUseWxCloud } from '../utils/wxCloud'
import { apiConfig } from './config'
import { callCloudFunction, hasWxCloud } from './cloudbaseClient'
import { resolveCloudRoute } from './cloudRoutes'
import { httpRequest } from './httpClient'
import type { ApiResponse, CloudRequestOptions, HttpRequestOptions, RequestOptions } from './types'

/** @deprecated use apiConfig.mockMode */
export const mockMode = apiConfig.mockMode

/** @deprecated use apiConfig.apiBaseUrl */
export const baseURL = apiConfig.apiBaseUrl

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

export function ok<T>(data: T, message?: string): ApiResponse<T> {
  return { success: true, data, message, code: 'OK' }
}

export function fail<T>(
  data: T,
  error: string,
  code?: string,
  message?: string,
): ApiResponse<T> {
  return { success: false, data, error, message: message ?? error, code }
}

export function fallbackResponse<T>(value: T, error?: string): ApiResponse<T> {
  return {
    success: false,
    data: value,
    error: error ?? '请求失败，已返回本地数据',
  }
}

async function runMock<T>(
  handler: () => T | Promise<T>,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  try {
    const data = await handler()
    return ok(data, options?.message)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误'
    if (options?.fallback !== undefined) {
      return fallbackResponse(options.fallback as T, msg)
    }
    return fail(null as T, msg)
  }
}

async function runHttp<T>(
  handler: () => T | Promise<T>,
  options: RequestOptions & { http: HttpRequestOptions },
): Promise<ApiResponse<T>> {
  const isRead = options.http.method === 'GET'
  const canFallback = isRead && apiConfig.mockFallback && options.allowMockFallback !== false

  try {
    const res = await httpRequest<T>(options.http)
    if (options.onHttpSuccess) {
      await options.onHttpSuccess(res.data)
    }
    if (!isRead) {
      await handler()
    }
    return ok(res.data, res.message)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误'
    const code = e instanceof Error && 'code' in e ? String(e.code) : undefined

    if (canFallback) {
      return runMock(handler, options)
    }

    if (options.fallback !== undefined && isRead) {
      return fallbackResponse(options.fallback as T, msg)
    }

    return fail(null as T, msg, code)
  }
}

function resolveCloudCall(options: RequestOptions & { http: HttpRequestOptions }): CloudRequestOptions | null {
  if (options.cloud) return options.cloud
  return resolveCloudRoute(options.http)
}

async function runCloud<T>(
  handler: () => T | Promise<T>,
  options: RequestOptions & { http: HttpRequestOptions },
): Promise<ApiResponse<T>> {
  const cloudCall = resolveCloudCall(options)
  if (!cloudCall) {
    return runHttp(handler, options)
  }

  const isRead = options.http.method === 'GET'
  const canFallback = isRead && apiConfig.mockFallback && options.allowMockFallback !== false

  try {
    const res = await callCloudFunction<T>(
      cloudCall.name,
      cloudCall.action,
      cloudCall.payload ?? options.http.body,
    )
    if (options.onHttpSuccess) {
      await options.onHttpSuccess(res.data)
    }
    if (!isRead) {
      await handler()
    }
    return ok(res.data, res.message)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '未知错误'
    const code = e instanceof Error && 'code' in e ? String(e.code) : undefined
    console.warn('[cloud error]', cloudCall.name, cloudCall.action, msg, code)

    if (canFallback) {
      console.warn('[cloud fallback]', cloudCall.name, cloudCall.action, msg)
      return runMock(handler, options)
    }

    if (options.fallback !== undefined && isRead) {
      return fallbackResponse(options.fallback as T, msg)
    }

    return fail(null as T, msg, code)
  }
}

/**
 * Unified request wrapper.
 * mockMode=true (default): local handler only — no fetch.
 * mockMode=false + cloudbaseEnabled + wx.cloud: CloudBase callFunction.
 * mockMode=false + options.http: HTTP via httpClient; read failures may fallback to handler.
 */
export async function request<T>(
  handler: () => T | Promise<T>,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  if (apiConfig.mockMode) {
    return runMock(handler, options)
  }

  if (options?.http) {
    const useCloud = apiConfig.cloudbaseEnabled && hasWxCloud()
    if (useCloud) {
      return runCloud(handler, options as RequestOptions & { http: HttpRequestOptions })
    }
    if (apiConfig.cloudbaseEnabled && !hasWxCloud()) {
      if (apiConfig.mockFallback) {
        console.warn('[cloud error] wx.cloud unavailable, using local mock')
        return runMock(handler, options)
      }
    }
    return runHttp(handler, options as RequestOptions & { http: HttpRequestOptions })
  }

  if (apiConfig.cloudbaseEnabled && !hasWxCloud() && apiConfig.mockFallback) {
    return runMock(handler, options)
  }

  return runMock(handler, options)
}
