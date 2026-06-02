import { randomUUID } from 'node:crypto'
import { ICEBREAKERS } from '../data/seed.js'
import type { AppState, AuthState, Contact, ContactStatus, Meetup, User } from '../data/types.js'
import { loadAppState } from '../repositories/appStateRepo.js'
import * as activityRepo from '../repositories/activityRepo.js'
import * as crmRepo from '../repositories/crmRepo.js'
import * as matchRepo from '../repositories/matchRepo.js'
import * as meetupRepo from '../repositories/meetupRepo.js'
import * as notificationRepo from '../repositories/notificationRepo.js'
import * as userRepo from '../repositories/userRepo.js'

interface SessionContext {
  userId: string
  auth: AuthState
}

const sessions = new Map<string, SessionContext>()

export async function createSession(): Promise<{ token: string; state: AppState }> {
  const token = randomUUID()
  const prefs = await userRepo.getPrefs('u0')
  const auth: AuthState = {
    loggedIn: false,
    onboardingDone: prefs.onboardingDone,
    profileConfirmed: prefs.profileConfirmed,
  }
  sessions.set(token, { userId: 'u0', auth })
  const state = await loadAppState('u0', auth)
  return { token, state }
}

export function getSession(token: string): SessionContext | null {
  return sessions.get(token) ?? null
}

export async function getState(token: string): Promise<AppState> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  return loadAppState(ctx.userId, ctx.auth)
}

function getUser(state: AppState, id: string): User | undefined {
  return state.users.find((u) => u.id === id)
}

export function hasOutgoingMeetup(state: AppState, userId: string): boolean {
  const me = state.currentUser.id
  const OUTGOING_ACTIVE = ['pending', 'accepted', 'rescheduled', 'finding']
  return state.meetups.some(
    (m) =>
      m.fromUserId === me &&
      m.toUserId === userId &&
      OUTGOING_ACTIVE.includes(m.status),
  )
}

export function getRecommendations(state: AppState): User[] {
  return state.recommendations
    .map((id) => getUser(state, id))
    .filter((u): u is User => !!u)
    .filter((u) => !hasOutgoingMeetup(state, u.id))
    .map((u) => ({
      ...u,
      reason: u.reason ?? 'AI 推荐高匹配人脉',
    }))
}

export function getMeetup(state: AppState, id: string): Meetup | undefined {
  const nid = meetupRepo.normalizeMeetupId(id)
  return state.meetups.find((m) => m.id === nid || m.id === id)
}

export function enrichMeetup(state: AppState, m: Meetup) {
  const me = state.currentUser.id
  const peerId = m.fromUserId === me ? m.toUserId : m.fromUserId
  const peer = getUser(state, peerId) ?? null
  return {
    ...m,
    peerId,
    peer,
    direction: m.fromUserId === me ? ('sent' as const) : ('received' as const),
    targetName: peer?.name ?? '',
  }
}

export function getMeetupInbox(state: AppState) {
  const me = state.currentUser.id
  const OUTGOING_ACTIVE = ['pending', 'accepted', 'rescheduled', 'finding']
  const enriched = state.meetups
    .filter((m) => m.fromUserId === me || m.toUserId === me)
    .map((m) => enrichMeetup(state, m))
    .sort((a, b) => b.createdAt - a.createdAt)

  const seenActiveSentPeer = new Set<string>()
  const result: ReturnType<typeof enrichMeetup>[] = []
  for (const m of enriched) {
    const isActiveSent =
      m.direction === 'sent' && OUTGOING_ACTIVE.includes(m.status)
    if (isActiveSent) {
      if (seenActiveSentPeer.has(m.peerId)) continue
      seenActiveSentPeer.add(m.peerId)
    }
    result.push(m)
  }
  return result
}

export function getContactsByTab(state: AppState, tabKey: string): Contact[] {
  const pending = ['unknown', 'favorited', 'meetup_sent', 'meetup_confirmed', 'finding']
  if (!tabKey || tabKey === 'all') return [...state.contacts]
  if (tabKey === 'pending') return state.contacts.filter((c) => pending.includes(c.status))
  if (tabKey === 'progress') return state.contacts.filter((c) => c.status === 'progressing')
  if (tabKey === 'closed') return state.contacts.filter((c) => c.status === 'deal_closed')
  if (tabKey === 'none') return state.contacts.filter((c) => c.status === 'no_need')
  return state.contacts.filter((c) => c.status === tabKey)
}

export function loginState(state: AppState): AppState {
  return { ...state, auth: { ...state.auth, loggedIn: true } }
}

function patchSessionAuth(token: string, patch: Partial<AuthState>) {
  const ctx = sessions.get(token)
  if (ctx) ctx.auth = { ...ctx.auth, ...patch }
}

export async function completeOnboarding(
  token: string,
  payload?: Partial<User>,
): Promise<User> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  await userRepo.completeOnboarding(ctx.userId, payload)
  patchSessionAuth(token, { loggedIn: true, onboardingDone: true, profileConfirmed: false })
  const state = await loadAppState(ctx.userId, sessions.get(token)!.auth)
  return state.currentUser
}

export async function confirmProfile(token: string): Promise<AuthState> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  await userRepo.confirmProfile(ctx.userId)
  patchSessionAuth(token, { profileConfirmed: true })
  return sessions.get(token)!.auth
}

export async function updateProfile(token: string, payload: Partial<User>): Promise<User> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  return userRepo.updateUser(ctx.userId, payload)
}

export async function switchActivity(token: string, activityId: string) {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  const activity = await activityRepo.getActivityById(activityId)
  if (!activity) throw new Error('活动不存在')
  await userRepo.switchActivity(ctx.userId, activityId)
  return activity
}

export async function joinActivity(token: string, inviteCode: string) {
  const activity = await activityRepo.getActivityByInviteCode(inviteCode)
  if (!activity) throw new Error('邀请码无效')
  return switchActivity(token, activity.id)
}

export async function favoriteUser(token: string, userId: string) {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  await matchRepo.addFavorite(ctx.userId, userId)
  await crmRepo.upsertContact(ctx.userId, userId, { status: 'favorited' })
}

export async function unfavoriteUser(token: string, userId: string) {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  await matchRepo.removeFavorite(ctx.userId, userId)
  const contact = await crmRepo.getContact(ctx.userId, userId)
  if (contact?.status === 'favorited') {
    await crmRepo.upsertContact(ctx.userId, userId, { status: 'unknown' })
  }
}

export async function createMeetupCard(
  token: string,
  peerUserId: string,
  payload: { time: string; pointId: string; point: string },
): Promise<Meetup> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  const quota = await userRepo.getQuota(ctx.userId)
  if (quota.used >= quota.total) throw new Error('约见配额已用尽')
  if (await meetupRepo.hasOutgoingMeetup(ctx.userId, peerUserId)) {
    throw new Error('已向该用户发送约见卡')
  }
  const meetup = await meetupRepo.createMeetup(ctx.userId, peerUserId, payload)
  await matchRepo.removeRecommendation(ctx.userId, peerUserId)
  await userRepo.incrementQuotaUsed(ctx.userId)
  return meetup
}

export async function respondMeetup(
  token: string,
  id: string,
  action: 'accept' | 'reject',
): Promise<Meetup> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  return meetupRepo.respondMeetup(id, action, ctx.userId)
}

export async function rescheduleMeetup(
  token: string,
  id: string,
  payload: { time: string; point?: string; pointId?: string },
): Promise<Meetup> {
  return meetupRepo.rescheduleMeetup(id, payload)
}

export async function updateMeetupStatus(
  token: string,
  id: string,
  status: string,
  reason?: string,
): Promise<Meetup> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  return meetupRepo.updateMeetupStatus(id, status, ctx.userId, reason)
}

export async function saveMemo(
  token: string,
  meetupId: string,
  payload: { intent: string; actions: string[]; followUpAt: string; note: string },
) {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  const nid = meetupRepo.normalizeMeetupId(meetupId)
  const meetup = await meetupRepo.getMeetupById(nid)
  if (!meetup) throw new Error('约见不存在')
  const peerId =
    meetup.fromUserId === ctx.userId ? meetup.toUserId : meetup.fromUserId
  const { contactId } = await crmRepo.saveMemo(ctx.userId, nid, payload, peerId)
  const updated = await meetupRepo.getMeetupById(nid)
  return { meetup: updated!, contactId }
}

export async function updateContactStatus(
  token: string,
  contactId: string,
  status: ContactStatus,
): Promise<Contact> {
  const ctx = sessions.get(token)
  if (!ctx) throw new Error('SESSION_NOT_FOUND')
  return crmRepo.updateContactStatus(ctx.userId, contactId, status)
}

export function resolveScan(state: AppState, type: string) {
  const row = state.scanResults.find((r) => r.type === type)
  if (!row) {
    if (type === 'invalid') return { type: 'invalid', route: '/scan?type=invalid' }
    if (type === 'expired') return { type: 'expired', route: '/scan?type=expired' }
    return { type, route: '/home' }
  }
  return { type, route: row.route }
}

export function getIcebreakers(userId: string) {
  return { userId, topics: [...ICEBREAKERS] }
}

export function parseProfile(payload: {
  fileName?: string
  industry?: string
  title?: string
}) {
  return {
    confidence: 0.86,
    parsed: {
      industry: payload.industry ?? '科技互联网',
      title: payload.title ?? '产品总监',
      supply: ['产品设计', '团队管理'],
      demand: ['A轮融资', '渠道合作'],
    },
    source: payload.fileName ?? 'upload.pdf',
  }
}

/** Phase 8C 对齐：支持完整请求体或 legacy `{ userId }`（HTTP stub :3000） */
export function enhanceMatchReason(
  state: AppState,
  body: {
    userId?: string
    currentUser?: {
      name?: string
      title?: string
      company?: string
      industry?: string
      supplyTags?: string[]
      demandTags?: string[]
    }
    targetUser?: {
      name?: string
      title?: string
      company?: string
      industry?: string
      supplyTags?: string[]
      demandTags?: string[]
    }
    activityContext?: { name?: string; scene?: string }
  } = {},
) {
  const userId = body.userId ?? ''
  const user = userId ? getUser(state, userId) : undefined
  const target = body.targetUser

  const reason =
    user?.reason ??
    '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。'
  const supplyTags = target?.supplyTags ?? user?.supply ?? []
  const demandTags = target?.demandTags ?? user?.demand ?? []
  const commonTopics = [...supplyTags.slice(0, 2), ...demandTags.slice(0, 1)]
    .filter(Boolean)
    .slice(0, 4)

  return {
    matchScore: user?.matchScore ?? 88,
    reason,
    commonTopics: commonTopics.length >= 2 ? commonTopics : ['业务合作', '资源对接', '产品交流'],
    suggestedAction: '建议发送约见卡，进行一次简短交流。',
    fallback: false,
  }
}

export async function getNotificationSubscribed(): Promise<boolean> {
  return notificationRepo.getSubscribed()
}

export async function setNotificationSubscribed(v: boolean): Promise<void> {
  return notificationRepo.setSubscribed(v)
}

export function logoutSession(token: string) {
  sessions.delete(token)
}

export function patchSessionAuthAfterLogin(token: string, auth: AuthState) {
  const ctx = sessions.get(token)
  if (ctx) ctx.auth = auth
}
