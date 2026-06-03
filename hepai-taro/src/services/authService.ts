import type {
  AuthState,
  OnboardingPayload,
  ProfileConfirmPayload,
  ProfileUpdatePayload,
} from '../store/appTypes'
import { getCurrentActivity } from '../store/selectors'
import { resetToSeed } from '../store/persistence'
import { getWxLoginCode } from '../utils/wechatLogin'
import { clearAuthToken, setAuthToken } from './httpClient'
import { apiConfig } from './config'
import { DEMO_TOAST } from '../constants/demoCopy'
import { mockAdapter } from './mockAdapter'
import { fail, ok } from './request'
import {
  mapAuthMe,
  type ServiceDepsWithRefresh,
  type SyncOptions,
  withSyncToStore,
} from './serverSync'
import type { ApiResponse } from './types'

type CloudLoginData = {
  user?: unknown
  auth?: Partial<AuthState>
  token?: string
  loggedIn?: boolean
}

export function createAuthService(deps: ServiceDepsWithRefresh) {
  const { getState, dispatch } = deps

  return {
    async login(): Promise<ApiResponse<{ loggedIn: true }>> {
      const mockLogin = () => {
        dispatch({ type: 'LOGIN' })
        return { loggedIn: true as const }
      }

      const wxCode = await getWxLoginCode()

      const res = await mockAdapter(mockLogin, undefined, {
        http: {
          method: 'POST',
          path: '/auth/wechat-login',
          body: { code: wxCode ?? 'mock_wx_code' },
          token: false,
        },
        allowMockFallback: true,
        onHttpSuccess: (data) => {
          const d = data as CloudLoginData
          if (d?.token) setAuthToken(d.token)
          if (d?.user) {
            dispatch({ type: 'SYNC_FROM_SERVER', payload: mapAuthMe(d) })
          } else if (d?.auth) {
            dispatch({
              type: 'SYNC_FROM_SERVER',
              payload: { auth: { ...d.auth, loggedIn: true } },
            })
          }
        },
      })

      if (res.success) {
        const d = res.data as CloudLoginData | { loggedIn: true }
        if (d && 'loggedIn' in d && d.loggedIn === true) {
          return res as ApiResponse<{ loggedIn: true }>
        }
        return ok({ loggedIn: true as const }, res.message)
      }

      if (!apiConfig.mockMode && apiConfig.mockFallback) {
        return ok(mockLogin(), DEMO_TOAST.demoLoginMode)
      }

      return fail(null as { loggedIn: true }, res.error ?? '登录失败，请稍后重试')
    },

    async joinActivity(inviteCode: string) {
      return mockAdapter(
        () => {
          const activity = getState().activities.find((a) => a.inviteCode === inviteCode)
          if (!activity) throw new Error('邀请码无效')
          dispatch({ type: 'SWITCH_ACTIVITY', activityId: activity.id })
          return getCurrentActivity(getState())
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/auth/join-activity',
            body: { inviteCode },
            token: true,
          },
          allowMockFallback: true,
        },
      )
    },

    async completeOnboarding(payload?: OnboardingPayload) {
      return mockAdapter(
        () => {
          dispatch({ type: 'COMPLETE_ONBOARDING', payload })
          return getState().currentUser
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/auth/onboarding',
            body: payload ?? {},
            token: true,
          },
          allowMockFallback: true,
        },
      )
    },

    async confirmProfile(payload?: ProfileConfirmPayload) {
      return mockAdapter(
        () => {
          dispatch({ type: 'CONFIRM_PROFILE', payload })
          return getState().auth
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/auth/profile/confirm',
            body: payload ?? {},
            token: true,
          },
          allowMockFallback: true,
        },
      )
    },

    async getCurrentUser(opts?: SyncOptions) {
      return mockAdapter(
        () => getState().currentUser,
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: getState().currentUser,
            http: {
              method: 'GET',
              path: '/auth/me',
              token: true,
            },
          },
          mapAuthMe,
          opts?.syncToStore,
        ),
      )
    },

    async updateProfile(payload: ProfileUpdatePayload) {
      return mockAdapter(
        () => {
          dispatch({ type: 'UPDATE_PROFILE', payload })
          return getState().currentUser
        },
        undefined,
        {
          http: {
            method: 'PATCH',
            path: '/auth/profile',
            body: payload,
            token: true,
          },
        },
      )
    },

    async logout() {
      return mockAdapter(
        () => {
          dispatch({ type: 'LOGIN' })
          const seed = resetToSeed()
          dispatch({ type: 'HYDRATE', payload: seed })
          return { loggedIn: false }
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/auth/logout',
            token: true,
          },
          allowMockFallback: false,
          onHttpSuccess: () => {
            clearAuthToken()
          },
        },
      )
    },

    async resetMockSession() {
      return mockAdapter(() => {
        clearAuthToken()
        const seed = resetToSeed()
        dispatch({ type: 'HYDRATE', payload: seed })
        return seed
      })
    },
  }
}

export type AuthService = ReturnType<typeof createAuthService>

export function runDispatch<T>(fn: () => T): ApiResponse<T> {
  try {
    const data = fn()
    return ok(data)
  } catch (e) {
    return fail(null as T, e instanceof Error ? e.message : '操作失败')
  }
}
