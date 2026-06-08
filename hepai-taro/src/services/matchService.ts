import { canCreateMeetup, getQuota } from '../store/appReducer'
import { getRecommendations, getUserById } from '../store/selectors'
import { createAiService } from './aiService'
import { mockAdapter } from './mockAdapter'
import {
  mapQuota,
  parseRecommendationItems,
  recommendationsFromUsers,
  type ServiceDepsWithRefresh,
  type SyncOptions,
  withSyncToStore,
} from './serverSync'

export function createMatchService(deps: ServiceDepsWithRefresh) {
  const { getState, dispatch } = deps
  const ai = createAiService(deps)

  return {
    async getRecommendations(opts?: SyncOptions) {
      console.log('[matchService] getRecommendations called')
      console.log('[matchService] cloud request start')
      return mockAdapter(
        () => getRecommendations(getState()),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: '/matches/recommendations',
              token: true,
            },
          },
          (data) => {
            const items = parseRecommendationItems(data)
            console.log('[matchService] received items count', Array.isArray(items) ? items.length : 0)
            return recommendationsFromUsers(items)
          },
          opts?.syncToStore,
          opts,
        ),
      )
    },

    async getUserDetail(userId: string, opts?: SyncOptions) {
      return mockAdapter(
        () => {
          const user = getUserById(getState(), userId)
          if (!user) throw new Error('用户不存在')
          return user
        },
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: null,
            http: {
              method: 'GET',
              path: `/matches/users/${userId}`,
              token: true,
            },
          },
          (data) => ({ users: [data as import('../types/domain').User] }),
          opts?.syncToStore,
        ),
      )
    },

    async favoriteUser(userId: string) {
      return mockAdapter(
        () => {
          dispatch({ type: 'FAVORITE_USER', userId })
          return { userId, favorited: true }
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: `/matches/users/${userId}/favorite`,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async unfavoriteUser(userId: string) {
      return mockAdapter(
        () => {
          dispatch({ type: 'UNFAVORITE_USER', userId })
          return { userId, favorited: false }
        },
        undefined,
        {
          http: {
            method: 'DELETE',
            path: `/matches/users/${userId}/favorite`,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async exchangeCard(userId: string) {
      return mockAdapter(
        () => {
          dispatch({ type: 'FAVORITE_USER', userId })
          return { userId, exchanged: true }
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: `/matches/users/${userId}/exchange-card`,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async getIcebreakers(userId: string, options?: { preferAiBackend?: boolean }) {
      return ai.getIcebreakers(userId, options)
    },

    async getQuota(opts?: SyncOptions) {
      return mockAdapter(
        () => ({
          ...getQuota(getState()),
          canSend: canCreateMeetup(getState()),
        }),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: { used: 0, total: 5, resetAt: '', canSend: false },
            http: {
              method: 'GET',
              path: '/matches/quota',
              token: true,
            },
          },
          mapQuota,
          opts?.syncToStore,
        ),
      )
    },

    canCreateMeetup(): boolean {
      return canCreateMeetup(getState())
    },
  }
}

export type MatchService = ReturnType<typeof createMatchService>
