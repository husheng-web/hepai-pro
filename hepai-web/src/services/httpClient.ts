import { apiConfig } from './config'
import type { ApiResponse, HttpRequestOptions } from './types'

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
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function clearAuthToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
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

  const res = await fetch(buildUrl(path), {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  })

  let json: ApiResponse<T>
  try {
    json = (await res.json()) as ApiResponse<T>
  } catch {
    throw new HttpClientError(
      res.ok ? '响应解析失败' : `HTTP ${res.status}`,
      res.ok ? undefined : String(res.status),
    )
  }

  if (!res.ok) {
    const message = json.message ?? json.error ?? `HTTP ${res.status}`
    throw new HttpClientError(message, json.code ?? String(res.status))
  }

  if (!json.success) {
    const message = json.message ?? json.error ?? '请求失败'
    throw new HttpClientError(message, json.code)
  }

  return json
}
