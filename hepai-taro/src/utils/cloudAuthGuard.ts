import Taro, { useDidShow } from '@tarojs/taro'
import type { Dispatch } from 'react'
import { authDebugLog } from './authDebug'
import {
  clearCloudLoginSession,
  hasCloudLoginSession,
  isCloudAuthMode,
} from './cloudAuthSession'
import { clearAuthToken } from '../services/httpClient'
import type { AppAction, AppState } from '../store/appTypes'
import { showToast } from './toast'

const LOGIN_URL = '/pages/login/index'

export async function redirectToLoginPage(): Promise<void> {
  await Taro.reLaunch({ url: LOGIN_URL })
}

export function clearLocalAuthForCloud(
  dispatch: Dispatch<AppAction>,
  state: AppState,
): void {
  clearCloudLoginSession()
  clearAuthToken()
  dispatch({
    type: 'HYDRATE',
    payload: {
      ...state,
      auth: {
        loggedIn: false,
        onboardingDone: false,
        profileConfirmed: false,
      },
    },
  })
}

export function isAuthUnauthorizedResponse(
  res: { success: boolean; code?: string; error?: string; message?: string },
): boolean {
  if (res.code === 'AUTH_UNAUTHORIZED') return true
  const text = `${res.error ?? ''}${res.message ?? ''}`
  return text.includes('请先') || text.includes('未登录') || text.includes('login')
}

export async function handleCloudUnauthorized(
  dispatch: Dispatch<AppAction>,
  state: AppState,
): Promise<void> {
  authDebugLog('[auth debug] unauthorized -> clear local auth and redirect login')
  clearLocalAuthForCloud(dispatch, state)
  await redirectToLoginPage()
}

/** 受保护页面：无 Cloud 登录会话时提示并回登录页 */
export function useRequireCloudLoginOnShow(): void {
  useDidShow(() => {
    if (!isCloudAuthMode() || hasCloudLoginSession()) return
    void (async () => {
      showToast('请先登录')
      await redirectToLoginPage()
    })()
  })
}
