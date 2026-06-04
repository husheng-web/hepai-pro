import Taro from '@tarojs/taro'
import { apiConfig } from '../services/config'

/**
 * 小程序 wx.login → code（仅 mockMode=false 且需走 CloudBase 时调用）。
 * 云函数 auth.login 以 OPENID 为准；客户端仍需先 login 以建立云开发会话。
 */
export async function getWxLoginCode(): Promise<string | null> {
  if (apiConfig.mockMode || !apiConfig.cloudbaseEnabled) {
    return null
  }
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
    return null
  }
  try {
    const res = await Taro.login()
    return res.code?.trim() ? res.code : null
  } catch (e) {
    console.warn('[cloud error] Taro.login failed', e)
    return null
  }
}
