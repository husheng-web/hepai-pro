/** 云函数 / CloudBase 原始错误特征（仅用于判断是否替换为短文案） */
const CLOUD_ERROR_PATTERNS = [
  /callfunction/i,
  /wx-server-sdk/i,
  /-504002/,
  /require stack/i,
  /cannot find module/i,
  /docs\.cloudbase/i,
  /cloudbase/i,
  /errcode/i,
  /errmsg/i,
]

const DEFAULT_USER_MESSAGE = '云函数暂时不可用，请稍后再试'

/**
 * Map known error codes to user-friendly messages.
 * Code is the canonical identifier; if recognized it takes priority.
 */
const KNOWN_CODES: Record<string, string> = {
  STATE_INVALID: '当前状态不可重复操作',
}

/**
 * 将 CloudBase 长错误转为用户可见短文案（≤20 字），详细错误请打 console。
 * 同时支持通过 error code 映射到已知友好消息。
 */
export function sanitizeCloudErrorForUser(
  raw: string | undefined | null,
  code?: string,
  fallback = DEFAULT_USER_MESSAGE,
): string {
  const text = (raw ?? '').trim()

  // Known code mapping takes priority
  if (code && KNOWN_CODES[code]) return KNOWN_CODES[code]

  // CloudBase infra errors → generic message
  if (!text) return fallback
  if (CLOUD_ERROR_PATTERNS.some((p) => p.test(text))) return fallback

  // Long messages are generic infrastructure errors
  if (text.length > 20) return fallback

  return text
}

export function logCloudError(context: string, raw: unknown): void {
  console.error(`[cloud error] ${context}`, raw)
}
