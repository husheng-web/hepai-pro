import type { CreateMeetupPayload, ReschedulePayload } from '../store/appTypes'
import type { User } from '../types/domain'
import { getMeetupById, normalizeMeetupId } from '../store/selectors'
import { canUseDemoFallback } from './config'
import { mockAdapter } from './mockAdapter'
import { fail, ok } from './request'
import {
  afterWriteRefresh,
  meetupsFromInbox,
  stripEnrichedMeetup,
  type ServiceDepsWithRefresh,
  type SyncOptions,
  withSyncToStore,
} from './serverSync'
import type { ApiResponse, RequestOptions } from './types'

export function createMeetupService(deps: ServiceDepsWithRefresh) {
  const { getState, dispatch } = deps

  const wrap = async <T>(
    fn: () => T,
    options?: RequestOptions,
    refresh?: { kind: import('./serverSync').RefreshTrigger; meetupId?: string },
    demoFallback = false,
  ): Promise<ApiResponse<T>> => {
    const writeOptions: RequestOptions = {
      ...options,
      allowMockFallback: false,
    }
    const res = await mockAdapter(
      () => {
        try {
          return fn()
        } catch (e) {
          throw e instanceof Error ? e : new Error('操作失败')
        }
      },
      undefined,
      writeOptions,
    )
    if (res.success) {
      if (refresh) {
        void afterWriteRefresh(deps, refresh.kind, { meetupId: refresh.meetupId }).catch(() => {
          /* 后台同步失败不阻塞 UI */
        })
      }
      return res
    }

    if (demoFallback && canUseDemoFallback()) {
      try {
        const data = fn()
        console.warn('[meetup demo fallback]', options?.http?.path, res.error)
        return { ...ok(data), demoFallback: true }
      } catch (e) {
        const msg = e instanceof Error ? e.message : '操作失败'
        return fail(null as T, msg)
      }
    }

    return res
  }

  return {
    async createMeetupCard(userId: string, payload: CreateMeetupPayload) {
      return wrap(
        () => {
          dispatch({ type: 'CREATE_MEETUP_CARD', userId, payload })
          const meetups = getState().meetups
          return meetups[meetups.length - 1]
        },
        {
          http: {
            method: 'POST',
            path: '/meetups',
            body: { peerUserId: userId, ...payload },
            token: true,
          },
        },
        { kind: 'meetupCreate' },
        true,
      )
    },

    async getMeetupInbox(opts?: SyncOptions) {
      return mockAdapter(
        () => getState().meetups.map((m) => getMeetupById(getState(), m.id)).filter(Boolean),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: '/meetups/inbox',
              token: true,
            },
          },
          (data) => {
            const parsed = meetupsFromInbox(
              data as Parameters<typeof meetupsFromInbox>[0],
            )
            const meId = getState().currentUser.id
            const peerIds = parsed.meetups.map((m) =>
              m.fromUserId === meId ? m.toUserId : m.fromUserId,
            )
            const fromState = getState().users.filter((u) => peerIds.includes(u.id))
            return {
              meetups: parsed.meetups,
              users: [...parsed.users, ...fromState],
              replaceMeetups: opts?.replaceMeetups,
            }
          },
          opts?.syncToStore,
        ),
      )
    },

    async getMeetupDetail(meetupId: string, opts?: SyncOptions) {
      return mockAdapter(
        () => {
          const meetup = getMeetupById(getState(), meetupId)
          if (!meetup) throw new Error('约见不存在')
          return meetup
        },
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: null,
            http: {
              method: 'GET',
              path: `/meetups/${meetupId}`,
              token: true,
            },
          },
          (data) => {
            const m = stripEnrichedMeetup(data as Parameters<typeof stripEnrichedMeetup>[0])
            const peer = (data as { peer?: User | null }).peer
            const meId = getState().currentUser.id
            const peerId = m.fromUserId === meId ? m.toUserId : m.fromUserId
            const fromState = getState().users.find((u) => u.id === peerId)
            const users = [peer, fromState].filter(Boolean) as User[]
            return {
              meetups: [m],
              users,
            }
          },
          opts?.syncToStore,
        ),
      )
    },

    async acceptMeetup(meetupId: string) {
      return wrap(
        () => {
          dispatch({ type: 'ACCEPT_MEETUP', meetupId })
          const meetup = getMeetupById(getState(), meetupId)
          if (!meetup) throw new Error('约见不存在')
          return meetup
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${meetupId}/respond`,
            body: { action: 'accept' },
            token: true,
          },
        },
        { kind: 'meetupRespond', meetupId },
        true,
      )
    },

    async rejectMeetup(meetupId: string) {
      return wrap(
        () => {
          dispatch({ type: 'REJECT_MEETUP', meetupId })
          return getMeetupById(getState(), meetupId)
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${meetupId}/respond`,
            body: { action: 'reject' },
            token: true,
          },
        },
        { kind: 'meetupRespond', meetupId },
        true,
      )
    },

    async rescheduleMeetup(meetupId: string, payload: ReschedulePayload) {
      return wrap(
        () => {
          dispatch({ type: 'RESCHEDULE_MEETUP', meetupId, payload })
          return getMeetupById(getState(), meetupId)
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${meetupId}/reschedule`,
            body: payload,
            token: true,
          },
        },
        { kind: 'meetupRespond', meetupId },
        true,
      )
    },

    async startFinding(meetupId: string) {
      const id = normalizeMeetupId(meetupId)
      const existing = getMeetupById(getState(), id)
      if (
        existing &&
        (existing.status === 'finding' || existing.status === 'met')
      ) {
        return { success: true, data: existing, message: '', code: 'OK' }
      }
      return wrap(
        () => {
          dispatch({ type: 'START_FINDING', meetupId: id })
          const meetup = getMeetupById(getState(), id)
          if (!meetup) throw new Error('约见不存在')
          return meetup
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${id}/finding/start`,
            token: true,
          },
        },
        { kind: 'meetupStatus', meetupId: id },
        true,
      )
    },

    async confirmArrived(meetupId: string) {
      return wrap(
        () => {
          dispatch({ type: 'CONFIRM_ARRIVED', meetupId })
          return getMeetupById(getState(), meetupId)
        },
        {
          http: {
            method: 'PATCH',
            path: `/meetups/${meetupId}/status`,
            body: { status: 'arrived' },
            token: true,
          },
        },
        { kind: 'meetupStatus', meetupId },
        true,
      )
    },

    async confirmMet(meetupId: string) {
      const id = normalizeMeetupId(meetupId)
      return wrap(
        () => {
          dispatch({ type: 'CONFIRM_MET', meetupId: id })
          const meetup = getMeetupById(getState(), id)
          if (!meetup) throw new Error('约见不存在')
          return meetup
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${id}/met`,
            token: true,
          },
        },
        { kind: 'memo', meetupId: id },
        true,
      )
    },

    async markMissed(meetupId: string) {
      return wrap(
        () => {
          dispatch({ type: 'MARK_MISSED', meetupId })
          return getMeetupById(getState(), meetupId)
        },
        {
          http: {
            method: 'PATCH',
            path: `/meetups/${meetupId}/status`,
            body: { status: 'missed' },
            token: true,
          },
        },
        { kind: 'meetupStatus', meetupId },
        true,
      )
    },

    async cancelMeetup(meetupId: string, reason?: string) {
      return wrap(
        () => {
          dispatch({ type: 'CANCEL_MEETUP', meetupId, reason })
          return getMeetupById(getState(), meetupId)
        },
        {
          http: {
            method: 'PATCH',
            path: `/meetups/${meetupId}/status`,
            body: { status: 'cancelled', reason },
            token: true,
          },
        },
        { kind: 'meetupStatus', meetupId },
        true,
      )
    },

    async setOpeningTopic(meetupId: string, topic: string) {
      const id = normalizeMeetupId(meetupId)
      return wrap(
        () => {
          dispatch({ type: 'SET_MEETUP_OPENING_TOPIC', meetupId: id, topic })
          return getMeetupById(getState(), id)
        },
        {
          http: {
            method: 'PATCH',
            path: `/meetups/${id}/opening-topic`,
            body: { topic },
            token: true,
          },
        },
        { kind: 'meetupStatus', meetupId: id },
        true,
      )
    },

    async getRecognitionCode(meetupId: string) {
      return mockAdapter(
        () => {
          const meetup = getMeetupById(getState(), meetupId)
          if (!meetup) throw new Error('约见不存在')
          const id = normalizeMeetupId(meetupId)
          const raw = getState().meetups.find((m) => m.id === id)
          return { code: raw?.code ?? meetup.code, meetupId: id }
        },
        undefined,
        {
          fallback: { code: 'A-00', meetupId },
          http: {
            method: 'GET',
            path: `/meetups/${meetupId}/recognition-code`,
            token: true,
          },
        },
      )
    },

    async getMeetingPoints(opts?: SyncOptions) {
      return mockAdapter(
        () => getState().meetingPoints,
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: '/meetups/meeting-points',
              token: true,
            },
          },
          (data) => ({
            meetingPoints: data as import('../types/domain').MeetingPoint[],
          }),
          opts?.syncToStore,
        ),
      )
    },
  }
}

export type MeetupService = ReturnType<typeof createMeetupService>
