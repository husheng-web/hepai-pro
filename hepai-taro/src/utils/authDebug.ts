/**
 * Phase 5A 临时调试开关。验收后删除本文件，并移除各处的 authDebugLog 调用。
 */
export const AUTH_DEBUG = true

export function authDebugLog(tag: string, payload?: unknown): void {
  if (!AUTH_DEBUG) return
  // 使用 warn：build:weapp 生产构建可能剔除 console.log
  if (payload !== undefined) {
    console.warn(tag, payload)
  } else {
    console.warn(tag)
  }
}
