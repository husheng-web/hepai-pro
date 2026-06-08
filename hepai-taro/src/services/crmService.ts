import { CONTACT_STATUS } from '../constants/status'
import type {
  ContactStatus,
  FollowUpPayload,
  FollowUpStatus,
  SaveMemoPayload,
} from '../store/appTypes'
import {
  getContactById,
  getContactsByTab,
  getFollowUps,
  getMeetupById,
  normalizeMeetupId,
} from '../store/selectors'
import { canUseDemoFallback } from './config'
import { mockAdapter } from './mockAdapter'
import { fail, ok } from './request'
import {
  afterWriteRefresh,
  type ServiceDepsWithRefresh,
  type SyncOptions,
  withSyncToStore,
} from './serverSync'
import type { ApiResponse, RequestOptions } from './types'

export function createCrmService(deps: ServiceDepsWithRefresh) {
  const { getState, dispatch } = deps

  const wrap = async <T>(
    fn: () => T,
    options?: RequestOptions,
    refresh?: { kind: 'memo' | 'crmMark' },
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
        void afterWriteRefresh(deps, refresh.kind).catch(() => {
          /* 后台同步失败不阻塞 UI */
        })
      }
      return res
    }

    if (demoFallback && canUseDemoFallback()) {
      try {
        const data = fn()
        console.warn('[crm demo fallback]', options?.http?.path, res.error)
        return { ...ok(data), demoFallback: true }
      } catch (e) {
        const msg = e instanceof Error ? e.message : '操作失败'
        return fail(null as T, msg)
      }
    }

    return res
  }

  return {
    async getContacts(tabKey = 'all', opts?: SyncOptions) {
      return mockAdapter(
        () => getContactsByTab(getState(), tabKey),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: `/crm/contacts?tab=${tabKey}`,
              token: true,
            },
          },
          (data) => ({
            contacts: data as import('../types/domain').Contact[],
            replaceContacts: opts?.replaceContacts,
          }),
          opts?.syncToStore,
        ),
      )
    },

    async getContactDetail(contactId: string, opts?: SyncOptions) {
      return mockAdapter(
        () => {
          const contact = getContactById(getState(), contactId)
          if (!contact) throw new Error('联系人不存在')
          return contact
        },
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: null,
            http: {
              method: 'GET',
              path: `/crm/contacts/${contactId}`,
              token: true,
            },
          },
          (data) => ({ contacts: [data as import('../types/domain').Contact] }),
          opts?.syncToStore,
        ),
      )
    },

    async saveMemo(meetupId: string, payload: SaveMemoPayload) {
      const id = normalizeMeetupId(meetupId)
      return wrap(
        () => {
          dispatch({ type: 'SAVE_MEMO', meetupId: id, payload })
          const meetup = getMeetupById(getState(), id)
          const peerId = meetup?.peerId
          const contact = peerId
            ? getState().contacts.find((c) => c.userId === peerId)
            : undefined
          return { meetup, contactId: contact?.id }
        },
        {
          http: {
            method: 'POST',
            path: `/meetups/${id}/memo`,
            body: payload,
            token: true,
          },
        },
        { kind: 'memo' },
        true,
      )
    },

    async getFollowUps(opts?: SyncOptions) {
      return mockAdapter(
        () => getFollowUps(getState()),
        undefined,
        withSyncToStore(
          deps,
          {
            fallback: [],
            http: {
              method: 'GET',
              path: '/crm/follow-ups',
              token: true,
            },
          },
          (data) => ({
            followUps: data as import('../types/domain').FollowUp[],
            replaceFollowUps: opts?.replaceFollowUps,
          }),
          opts?.syncToStore,
        ),
      )
    },

    async updateFollowUp(
      followUpId: string,
      payload: Partial<FollowUpPayload & { status: FollowUpStatus }>,
    ) {
      return wrap(
        () => {
          dispatch({ type: 'UPDATE_FOLLOWUP', followUpId, payload })
          return getState().followUps.find((f) => f.id === followUpId)
        },
        {
          http: {
            method: 'PATCH',
            path: `/crm/follow-ups/${followUpId}`,
            body: payload,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async markFollowUpDone(followUpId: string) {
      return wrap(
        () => {
          dispatch({ type: 'MARK_FOLLOWUP_DONE', followUpId })
          return getState().followUps.find((f) => f.id === followUpId)
        },
        {
          http: {
            method: 'POST',
            path: `/crm/follow-ups/${followUpId}/done`,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async updateContactStatus(contactId: string, status: ContactStatus) {
      return wrap(
        () => {
          dispatch({ type: 'UPDATE_CONTACT_STATUS', contactId, status })
          return getContactById(getState(), contactId)
        },
        {
          http: {
            method: 'PATCH',
            path: `/crm/contacts/${contactId}/status`,
            body: { status },
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async markProgressing(contactId: string) {
      return wrap(
        () => {
          dispatch({
            type: 'UPDATE_CONTACT_STATUS',
            contactId,
            status: CONTACT_STATUS.PROGRESSING,
          })
          return getContactById(getState(), contactId)
        },
        {
          http: {
            method: 'POST',
            path: `/crm/contacts/${contactId}/mark-progressing`,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async markDealClosed(contactId: string) {
      return wrap(
        () => {
          dispatch({ type: 'MARK_DEAL_CLOSED', contactId })
          return getContactById(getState(), contactId)
        },
        {
          http: {
            method: 'POST',
            path: `/crm/contacts/${contactId}/mark-deal-closed`,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async markNoNeed(contactId: string) {
      return wrap(
        () => {
          dispatch({
            type: 'UPDATE_CONTACT_STATUS',
            contactId,
            status: CONTACT_STATUS.NO_NEED,
          })
          return getContactById(getState(), contactId)
        },
        {
          http: {
            method: 'POST',
            path: `/crm/contacts/${contactId}/mark-no-need`,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },

    async createFollowUp(contactId: string, payload: FollowUpPayload) {
      return wrap(
        () => {
          dispatch({ type: 'CREATE_FOLLOWUP', contactId, payload })
          const list = getState().followUps
          return list[list.length - 1]
        },
        {
          http: {
            method: 'POST',
            path: `/crm/contacts/${contactId}/follow-ups`,
            body: payload,
            token: true,
          },
        },
        { kind: 'crmMark' },
        true,
      )
    },
  }
}

export type CrmService = ReturnType<typeof createCrmService>
