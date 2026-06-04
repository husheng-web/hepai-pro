import Taro from '@tarojs/taro'
import { apiConfig } from '../services/config'
import { authDebugLog } from './authDebug'

/** mockMode=true 时跳过 CloudBase；mockMode=false 且 cloudbaseEnabled 才启用 */
export function shouldUseCloudBase(): boolean {
  return !apiConfig.mockMode && apiConfig.cloudbaseEnabled
}

/** 是否在小程序环境且存在 wx.cloud（不依赖 process.env） */
export function canUseWxCloud(): boolean {
  if (!shouldUseCloudBase()) return false
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) return false
  const wxApi = typeof wx !== 'undefined' ? wx : undefined
  return typeof wxApi?.cloud?.init === 'function'
}

/**
 * mock 模式下静默跳过；有 envId 时传入 env，否则仅 traceUser。
 */
export function safeInitWxCloud(): void {
  if (!shouldUseCloudBase()) return
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) return
  const wxApi = typeof wx !== 'undefined' ? wx : undefined
  if (typeof wxApi?.cloud?.init !== 'function') return

  try {
    const envId = apiConfig.cloudbaseEnvId?.trim()
    if (envId) {
      wxApi.cloud.init({ env: envId, traceUser: true })
      authDebugLog('[auth debug] wx.cloud.init ok', { env: envId })
    } else {
      wxApi.cloud.init({ traceUser: true })
      authDebugLog('[auth debug] wx.cloud.init ok', { env: '(default)' })
    }
  } catch (e) {
    authDebugLog('[auth debug] wx.cloud.init failed', e)
  }
}
