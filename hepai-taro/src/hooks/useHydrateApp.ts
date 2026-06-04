import { useCallback, useEffect, useRef, useState } from 'react'
import { apiConfig } from '../services/config'
import { getAuthToken } from '../services/httpClient'
import { hasWxCloud } from '../services/cloudbaseClient'
import { useAppActions } from './useAppActions'
import { useAppStoreApi } from '../store/appStore'
import { authDebugLog } from '../utils/authDebug'
import {
  handleCloudUnauthorized,
  isAuthUnauthorizedResponse,
} from '../utils/cloudAuthGuard'
import {
  hasCloudLoginSession,
  isCloudAuthMode,
  markCloudLoginSession,
} from '../utils/cloudAuthSession'

export function useHydrateApp() {
  const { hydrateApp } = useAppActions()
  const [isHydrating, setIsHydrating] = useState(false)
  const [hydrateError, setHydrateError] = useState<string | null>(null)

  const runHydrate = useCallback(async () => {
    setIsHydrating(true)
    setHydrateError(null)
    try {
      await hydrateApp()
    } catch (e) {
      setHydrateError(e instanceof Error ? e.message : '同步失败')
      throw e
    } finally {
      setIsHydrating(false)
    }
  }, [hydrateApp])

  return { hydrateApp: runHydrate, isHydrating, hydrateError }
}

/**
 * 启动鉴权：
 * - mockMode：有 token 时 hydrate（演示）
 * - cloud：getCurrentUser 校验会话；未登录清本地并回登录页；已登录再 hydrate
 */
export function AuthBoot() {
  const { getCurrentUser, hydrateApp } = useAppActions()
  const { state, dispatch } = useAppStoreApi()
  const stateRef = useRef(state)
  stateRef.current = state
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    if (apiConfig.mockMode) {
      if (!getAuthToken()) return
      void hydrateApp().catch(() => {})
      return
    }

    if (!isCloudAuthMode() || !hasWxCloud()) return

    void (async () => {
      authDebugLog('[auth debug] cloud boot -> getCurrentUser')
      const res = await getCurrentUser({ syncToStore: true })
      if (res.success) {
        markCloudLoginSession()
        authDebugLog('[auth debug] cloud boot getCurrentUser ok')
        try {
          await hydrateApp()
        } catch (e) {
          authDebugLog('[auth debug] cloud boot hydrateApp failed (mockFallback may apply)', e)
        }
        return
      }

      if (isAuthUnauthorizedResponse(res)) {
        await handleCloudUnauthorized(dispatch, stateRef.current)
      }
    })()
  }, [dispatch, getCurrentUser, hydrateApp])

  return null
}

/** @deprecated 使用 AuthBoot */
export const HydrateOnBoot = AuthBoot
