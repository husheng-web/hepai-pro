import { apiConfig } from '../services/config'
import { getStorageItem, removeStorageItem, setStorageItem } from './storage'

export const CLOUD_LOGIN_SESSION_KEY = 'hepai-cloud-login-session'

/** CloudBase 登录态：仅 mockMode=false 且 cloudbaseEnabled 时使用 */
export function isCloudAuthMode(): boolean {
  return !apiConfig.mockMode && apiConfig.cloudbaseEnabled
}

export function markCloudLoginSession(): void {
  if (!isCloudAuthMode()) return
  setStorageItem(CLOUD_LOGIN_SESSION_KEY, '1')
}

export function clearCloudLoginSession(): void {
  removeStorageItem(CLOUD_LOGIN_SESSION_KEY)
}

export function hasCloudLoginSession(): boolean {
  if (!isCloudAuthMode()) return true
  return getStorageItem(CLOUD_LOGIN_SESSION_KEY) === '1'
}
