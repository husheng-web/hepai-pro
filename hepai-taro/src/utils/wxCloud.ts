import Taro from '@tarojs/taro'
import { apiConfig } from '../services/config'

/** 是否在小程序环境且存在 wx.cloud（不依赖 process.env） */
export function canUseWxCloud(): boolean {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) return false
  if (apiConfig.mockMode && !apiConfig.cloudbaseEnabled) return false
  const wxApi = typeof wx !== 'undefined' ? wx : undefined
  return typeof wxApi?.cloud?.init === 'function'
}

/**
 * mock 模式下静默跳过；无 envId 时仅 traceUser，不阻塞启动。
 */
export function safeInitWxCloud(): void {
  if (!canUseWxCloud()) return
  try {
    wx.cloud.init({ traceUser: true })
  } catch {
    // CloudBase 未开通或 env 未配置时不影响 mock 主流程
  }
}
