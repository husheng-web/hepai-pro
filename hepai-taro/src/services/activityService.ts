import { getCurrentActivity } from '../store/selectors'
import { mockAdapter } from './mockAdapter'
import {
  afterWriteRefresh,
  mapCurrentActivity,
  type ServiceDepsWithRefresh,
  type SyncOptions,
  withSyncToStore,
} from './serverSync'

export function createActivityService(deps: ServiceDepsWithRefresh) {
  const { getState, dispatch } = deps

  return {
    async getActivities(opts?: SyncOptions) {
      return mockAdapter(
        () => getState().activities,
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: '/activities',
              token: true,
            },
          },
          (data) => ({ activities: data as import('../store/appTypes').Activity[] }),
          opts?.syncToStore,
        ),
      )
    },

    async getCurrentActivity(opts?: SyncOptions) {
      return mockAdapter(
        () => getCurrentActivity(getState()),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: getState().activities[0],
            http: {
              method: 'GET',
              path: '/activities/current',
              token: true,
            },
          },
          (data) => {
            const act = data as import('../store/appTypes').Activity
            if (!act || !act.id) return mapCurrentActivity(data)
            return { activities: [act], currentActivityId: act.id }
          },
          opts?.syncToStore,
        ),
      )
    },

    async switchActivity(activityId: string) {
      const res = await mockAdapter(
        () => {
          dispatch({ type: 'SWITCH_ACTIVITY', activityId })
          return getCurrentActivity(getState())
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/activities/switch',
            body: { activityId },
            token: true,
          },
          allowMockFallback: false,
        },
      )
      if (res.success) await afterWriteRefresh(deps, 'switchActivity')
      return res
    },

    async getActivityDetail(activityId: string, opts?: SyncOptions) {
      return mockAdapter(
        () => {
          const activity = getState().activities.find((a) => a.id === activityId)
          if (!activity) throw new Error('活动不存在')
          return activity
        },
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: null,
            http: {
              method: 'GET',
              path: `/activities/${activityId}`,
              token: true,
            },
          },
          (data) => ({ activities: [data as import('../store/appTypes').Activity] }),
          opts?.syncToStore,
        ),
      )
    },
  }
}

export type ActivityService = ReturnType<typeof createActivityService>
