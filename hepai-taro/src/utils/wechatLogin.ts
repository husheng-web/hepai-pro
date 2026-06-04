import Taro from '@tarojs/taro'
import { apiConfig } from '../services/config'
import { authDebugLog } from './authDebug'

/**
 * 小程序 wx.login → code（仅 mockMode=false 且需走 CloudBase 时调用）。
 * 云函数 auth.login 以 OPENID 为准；客户端仍需先 login 以建立云开发会话。
 */
export async function getWxLoginCode(): Promise<string | null> {
  if (apiConfig.mockMode || !apiConfig.cloudbaseEnabled) {
    authDebugLog('[auth debug] getWxLoginCode skipped', {
      mockMode: apiConfig.mockMode,
      cloudbaseEnabled: apiConfig.cloudbaseEnabled,
    })
    return null
  }
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
    authDebugLog('[auth debug] getWxLoginCode skipped: not WEAPP env')
    return null
  }
  authDebugLog('[auth debug] before Taro.login')
  try {
    const res = await Taro.login()
    const code = res.code?.trim() ? res.code : null
    authDebugLog('[auth debug] wx login code', code)
    return code
  } catch (e) {
    authDebugLog('[auth debug] Taro.login error', e)
    return null
  }
}
