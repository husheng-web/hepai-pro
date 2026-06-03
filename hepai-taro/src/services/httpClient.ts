import Taro from '@tarojs/taro'
import { apiConfig } from './config'
import type { ApiResponse, HttpRequestOptions } from './types'
import { getStorageItem, removeStorageItem, setStorageItem } from '../utils/storage'

const TOKEN_KEY = 'hepai-access-token'

export class HttpClientError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'HttpClientError'
    this.code = code
  }
}

export function getAuthToken(): string | null {
  return getStorageItem(TOKEN_KEY)
}

export function setAuthToken(token: string): void {
  setStorageItem(TOKEN_KEY, token)
}

export function clearAuthToken(): void {
  removeStorageItem(TOKEN_KEY)
}

function buildUrl(path: string): string {
  const base = apiConfig.apiBaseUrl.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}

export async function httpRequest<T>(options: HttpRequestOptions): Promise<ApiResponse<T>> {
  const { method, path, body, token = true } = options
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) {
    const accessToken = getAuthToken()
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`
    }
  }

  const res = await Taro.request({
    url: buildUrl(path),
    method: method as keyof Taro.request.Method,
    header: headers,
    data: body,
  })

  let json: ApiResponse<T>
  try {
    json = res.data as ApiResponse<T>
  } catch {
    throw new HttpClientError(
      res.statusCode >= 200 && res.statusCode < 300 ? '响应解析失败' : `HTTP ${res.statusCode}`,
      res.statusCode >= 200 && res.statusCode < 300 ? undefined : String(res.statusCode),
    )
  }

  if (res.statusCode < 200 || res.statusCode >= 300) {
    const message = json.message ?? json.error ?? `HTTP ${res.statusCode}`
    throw new HttpClientError(message, json.code ?? String(res.statusCode))
  }

  if (!json.success) {
    const message = json.message ?? json.error ?? '请求失败'
    throw new HttpClientError(message, json.code)
  }

  return json
}
