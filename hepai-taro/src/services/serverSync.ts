import { normalizeMeetupStatus } from '../constants/status'
import type { Meetup, User } from '../types/domain'
import type { AppState, AuthState, Quota, SyncOptions, SyncPayload } from '../store/appTypes'
import { apiConfig } from './config'
import type { RequestOptions, ServiceDeps } from './types'

export type { SyncOptions, SyncPayload } from '../store/appTypes'

type EnrichedMeetup = Meetup & {
  peerId?: string
  peer?: User | null
  direction?: string
  targetName?: string
  statusLabel?: string
  statusClass?: string
}

export function mergeUsers(existing: User[], incoming: User[]): User[] {
  const map = new Map(existing.map((u) => [u.id, u]))
  for (const u of incoming) {
    const prev = map.get(u.id)
    map.set(u.id, prev ? { ...prev, ...u } : u)
  }
  return Array.from(map.values())
}

export function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map(existing.map((x) => [x.id, x]))
  for (const x of incoming) map.set(x.id, x)
  return Array.from(map.values())
}

export function stripEnrichedMeetup(m: EnrichedMeetup): Meetup {
  return {
    id: m.id,
    fromUserId: m.fromUserId,
    toUserId: m.toUserId,
    status: normalizeMeetupStatus(m.status),
    time: m.time,
    point: m.point,
    pointId: m.pointId,
    code: m.code,
    createdAt: m.createdAt,
  }
}

export function meetupsFromInbox(inbox: EnrichedMeetup[]): { meetups: Meetup[]; users: User[] } {
  const users: User[] = []
  const meetups = inbox.map((m) => {
    if (m.peer) users.push(m.peer)
    return stripEnrichedMeetup(m)
  })
  return { meetups, users }
}

export function recommendationsFromUsers(users: User[]): { recommendations: string[]; users: User[] } {
  return { recommendations: users.map((u) => u.id), users }
}

export function parseRecommendationItems(data: unknown): User[] {
  if (Array.isArray(data)) return data as User[]
  if (data && typeof data === 'object' && 'items' in data) {
    const items = (data as { items?: unknown }).items
    return Array.isArray(items) ? (items as User[]) : []
  }
  return []
}

export function mapAuthMe(data: unknown): SyncPayload {
  const d = data as { user?: User; auth?: Partial<AuthState>; id?: string } | User
  if (d && typeof d === 'object' && 'user' in d && d.user) {
    return {
      currentUser: d.user,
      users: [d.user],
      auth: d.auth ? { ...d.auth, loggedIn: true } : { loggedIn: true },
    }
  }
  if (d && typeof d === 'object' && 'auth' in d && d.auth && 'id' in d) {
    const { auth, ...userRest } = d as { auth: Partial<AuthState> } & User
    const user = userRest as User
    return {
      currentUser: user,
      users: [user],
      auth: { ...auth, loggedIn: auth.loggedIn ?? true },
    }
  }
  const user = d as User
  return { currentUser: user, users: [user] }
}

export function mapCurrentActivity(data: unknown): SyncPayload {
  const activity = data as { id: string }
  return { currentActivityId: activity.id }
}

export function mapQuota(data: unknown): SyncPayload {
  const q = data as Quota & { canSend?: boolean }
  return { quota: { used: q.used, total: q.total, resetAt: q.resetAt } }
}

export function applySyncFromServer(state: AppState, p: SyncPayload): AppState {
  let users = state.users
  let recommendations = state.recommendations

  if (p.replaceRecommendations && p.recommendations) {
    recommendations = p.recommendations
    const recIds = new Set(p.recommendations)
    const cloudRecUsers = (p.users ?? []).filter((u) => recIds.has(u.id))
    const current = p.currentUser ?? state.currentUser
    users = current.id ? mergeUsers([current], cloudRecUsers) : cloudRecUsers
  } else {
    if (p.users) users = mergeUsers(users, p.users)
    if (p.currentUser) users = mergeUsers(users, [p.currentUser])
    if (p.recommendations) recommendations = p.recommendations
  }

  return {
    ...state,
    ...(p.currentUser ? { currentUser: p.currentUser } : {}),
    users,
    recommendations,
    ...(p.activities ? { activities: p.activities } : {}),
    ...(p.currentActivityId ? { currentActivityId: p.currentActivityId } : {}),
    ...(p.meetingPoints ? { meetingPoints: p.meetingPoints } : {}),
    ...(p.meetups
      ? {
          meetups:
            p.replaceMeetups && p.meetups.length === 0 && state.meetups.length > 0
              ? state.meetups
              : p.replaceMeetups
                ? p.meetups
                : mergeById(state.meetups, p.meetups),
        }
      : {}),
    ...(p.contacts
      ? {
          contacts:
            p.replaceContacts && p.contacts.length === 0 && state.contacts.length > 0
              ? state.contacts
              : p.replaceContacts
                ? p.contacts
                : mergeById(state.contacts, p.contacts),
        }
      : {}),
    ...(p.followUps
      ? {
          followUps:
            p.replaceFollowUps && p.followUps.length === 0 && state.followUps.length > 0
              ? state.followUps
              : p.replaceFollowUps
                ? p.followUps
                : mergeById(state.followUps, p.followUps),
        }
      : {}),
    ...(p.quota ? { quota: p.quota } : {}),
    ...(p.favorites ? { favorites: p.favorites } : {}),
    ...(p.auth ? { auth: { ...state.auth, ...p.auth, loggedIn: p.auth.loggedIn ?? state.auth.loggedIn } } : {}),
  }
}

export function withSyncToStore(
  deps: ServiceDeps,
  options: RequestOptions | undefined,
  mapper: (data: unknown) => SyncPayload,
  syncToStore?: boolean,
  syncOptions?: SyncOptions,
): RequestOptions | undefined {
  if (!syncToStore || apiConfig.mockMode) return options
  const prev = options?.onHttpSuccess
  return {
    ...options,
    onHttpSuccess: async (data) => {
      if (prev) await prev(data)
      deps.dispatch({
        type: 'SYNC_FROM_SERVER',
        payload: {
          ...mapper(data),
          ...(syncOptions?.replaceMeetups ? { replaceMeetups: true } : {}),
          ...(syncOptions?.replaceContacts ? { replaceContacts: true } : {}),
          ...(syncOptions?.replaceFollowUps ? { replaceFollowUps: true } : {}),
          ...(syncOptions?.replaceRecommendations ? { replaceRecommendations: true } : {}),
        },
      })
    },
  }
}

export type RefreshTrigger =
  | 'meetupCreate'
  | 'meetupRespond'
  | 'meetupStatus'
  | 'memo'
  | 'crmMark'
  | 'switchActivity'

export type RefreshService = {
  hydrateApp: () => Promise<void>
  trigger: (kind: RefreshTrigger, ctx?: { meetupId?: string }) => Promise<void>
}

export function createRefreshService(
  _deps: ServiceDeps,
  services: {
    getCurrentUser: (opts?: SyncOptions) => Promise<unknown>
    getActivities: (opts?: SyncOptions) => Promise<unknown>
    getCurrentActivity: (opts?: SyncOptions) => Promise<unknown>
    getRecommendations: (opts?: SyncOptions) => Promise<unknown>
    getMeetupInbox: (opts?: SyncOptions) => Promise<unknown>
    getMeetupDetail: (id: string, opts?: SyncOptions) => Promise<unknown>
    getContacts: (tab?: string, opts?: SyncOptions) => Promise<unknown>
    getFollowUps: (opts?: SyncOptions) => Promise<unknown>
    getQuota: (opts?: SyncOptions) => Promise<unknown>
    getMeetingPoints: (opts?: SyncOptions) => Promise<unknown>
  },
): RefreshService {
  const sync = { syncToStore: true as const }

  async function hydrateApp() {
    console.log('[hydrate] start')
    await Promise.all([
      services.getCurrentUser(sync),
      services.getActivities(sync),
      services.getCurrentActivity(sync),
      services.getRecommendations({ ...sync, replaceRecommendations: true }),
      services.getMeetupInbox({ ...sync, replaceMeetups: true }),
      services.getMeetingPoints(sync),
      services.getContacts('all', { ...sync, replaceContacts: true }),
      services.getFollowUps({ ...sync, replaceFollowUps: true }),
      services.getQuota(sync),
    ])
    console.log('[hydrate] done')
  }

  async function trigger(kind: RefreshTrigger, ctx?: { meetupId?: string }) {
    if (apiConfig.mockMode) return
    switch (kind) {
      case 'meetupCreate':
        await Promise.all([
          services.getMeetupInbox({ ...sync, replaceMeetups: true }),
          services.getQuota(sync),
          services.getContacts('all', { ...sync, replaceContacts: true }),
          services.getRecommendations({ ...sync, replaceRecommendations: true }),
        ])
        break
      case 'meetupRespond':
        await Promise.all([
          services.getMeetupInbox({ ...sync, replaceMeetups: true }),
          ...(ctx?.meetupId ? [services.getMeetupDetail(ctx.meetupId, sync)] : []),
        ])
        break
      case 'meetupStatus':
        await Promise.all([
          ...(ctx?.meetupId ? [services.getMeetupDetail(ctx.meetupId, sync)] : []),
          services.getMeetupInbox({ ...sync, replaceMeetups: true }),
        ])
        break
      case 'memo':
      case 'crmMark':
        await Promise.all([
          services.getContacts('all', { ...sync, replaceContacts: true }),
          services.getFollowUps({ ...sync, replaceFollowUps: true }),
        ])
        break
      case 'switchActivity':
        await Promise.all([
          services.getCurrentActivity(sync),
          services.getActivities(sync),
          services.getRecommendations({ ...sync, replaceRecommendations: true }),
          services.getMeetupInbox({ ...sync, replaceMeetups: true }),
          services.getContacts('all', { ...sync, replaceContacts: true }),
        ])
        break
    }
  }

  return { hydrateApp, trigger }
}

export type ServiceDepsWithRefresh = ServiceDeps & {
  triggerRefresh?: (kind: RefreshTrigger, ctx?: { meetupId?: string }) => Promise<void>
}

export async function afterWriteRefresh(
  deps: ServiceDepsWithRefresh,
  kind: RefreshTrigger,
  ctx?: { meetupId?: string },
) {
  if (deps.triggerRefresh) await deps.triggerRefresh(kind, ctx)
}
