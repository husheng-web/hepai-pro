import Taro from '@tarojs/taro'
import { sanitizeCloudErrorForUser } from './cloudError'

/** 用户可见 Toast：云函数长错误自动替换为短文案 */
export function showToast(title: string, icon: 'none' | 'success' | 'error' = 'none'): void {
  const safeTitle = sanitizeCloudErrorForUser(title, title)
  Taro.showToast({ title: safeTitle, icon, duration: 2200 })
}
