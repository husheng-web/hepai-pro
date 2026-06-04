import {
  CONTACT_STATUS,
  CRM_TAB,
  FOLLOWUP_STATUS,
  MEETUP_STATUS,
  getContactClass,
  getContactLabel,
  getFollowUpLabel,
  getMeetupClass,
  getMeetupLabel,
  normalizeContactStatus,
  normalizeMeetupStatus,
  validateContactTransition,
  validateMeetupTransition,
  type ContactStatus,
} from '../constants/status'
import type { Contact, FollowUp, Meetup, User } from '../types/domain'
import type { AppState } from './appTypes'

export type EnrichedMeetup = Meetup & {
  direction: 'sent' | 'received'
  targetName: string
  peerId: string
  peer: User | null
  statusLabel: string
  statusClass: string
}

export type EnrichedContact = Contact & {
  statusLabel: string
  statusClass: string
}

export type EnrichedFollowUp = FollowUp & {
  statusLabel: string
  targetName: string
  contactName: string
  title?: string
  company?: string
  avatar?: string
}

export function normalizeMeetupId(id: string): string {
  return id === '1' ? 'm1' : id
}

export function getUserById(state: AppState, id: string): User | null {
  return state.users.find((u) => u.id === id) ?? null
}

export function getCurrentActivity(state: AppState) {
  return state.activities.find((a) => a.id === state.currentActivityId) ?? state.activities[0]
}

export function enrichMeetup(state: AppState, meetup: Meetup): EnrichedMeetup {
  const isSent = meetup.fromUserId === state.currentUser.id
  const peerId = isSent ? meetup.toUserId : meetup.fromUserId
  const peer = getUserById(state, peerId)
  const status = normalizeMeetupStatus(meetup.status)

  return {
    ...meetup,
    status,
    direction: isSent ? 'sent' : 'received',
    targetName: peer?.name ?? '未知用户',
    peerId,
    peer,
    statusLabel: getMeetupLabel(status),
    statusClass: getMeetupClass(status),
  }
}

export function enrichContact(state: AppState, contact: Contact): EnrichedContact {
  const status = normalizeContactStatus(contact.status)
  const user = getUserById(state, contact.userId)

  return {
    ...contact,
    status,
    avatar: contact.avatar ?? user?.avatar,
    statusLabel: getContactLabel(status),
    statusClass: getContactClass(status),
  }
}

export function enrichFollowUp(state: AppState, item: FollowUp): EnrichedFollowUp {
  const contact = state.contacts.find((c) => c.id === item.contactId)
  const user = getUserById(state, item.userId)
  return {
    ...item,
    statusLabel: getFollowUpLabel(item.status),
    targetName: user?.name ?? contact?.name ?? '未知',
    contactName: contact?.name ?? user?.name ?? '未知',
    title: user?.title ?? contact?.title,
    company: user?.company ?? contact?.company,
    avatar: contact?.avatar ?? user?.avatar,
  }
}

export function getRecommendations(state: AppState): User[] {
  return state.recommendations
    .map((id) => getUserById(state, id))
    .filter((u): u is User => u != null)
    .filter((u) => !hasOutgoingMeetupWithUser(state, u.id))
    .map((u) => ({ ...u, reason: u.reason ?? 'AI 推荐高匹配人脉' }))
}

const DEFAULT_MATCH_REASON =
  '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。'

export function getAiMatchReason(state: AppState, userId: string) {
  return state.aiMatchReasons[userId]
}

export function getDisplayMatchReason(state: AppState, user: User): string {
  return state.aiMatchReasons[user.id]?.reason ?? user.reason ?? DEFAULT_MATCH_REASON
}

export function getDisplayMatchScore(state: AppState, user: User): number {
  return state.aiMatchReasons[user.id]?.matchScore ?? user.matchScore
}

/** 当前用户已向对方发出且仍在进行中的约见（防重复发卡） */
const OUTGOING_ACTIVE_MEETUP = [
  MEETUP_STATUS.PENDING,
  MEETUP_STATUS.ACCEPTED,
  MEETUP_STATUS.RESCHEDULED,
  MEETUP_STATUS.FINDING,
] as const

export function hasOutgoingMeetupWithUser(state: AppState, userId: string): boolean {
  const meId = state.currentUser.id
  return state.meetups.some((m) => {
    if (m.fromUserId !== meId || m.toUserId !== userId) return false
    const status = normalizeMeetupStatus(m.status)
    return (OUTGOING_ACTIVE_MEETUP as readonly string[]).includes(status)
  })
}

export function getMeetupById(state: AppState, id: string): EnrichedMeetup | null {
  const meetup = state.meetups.find((m) => m.id === normalizeMeetupId(id))
  return meetup ? enrichMeetup(state, meetup) : null
}

export function getMeetupsInbox(state: AppState): EnrichedMeetup[] {
  const inboxVisible = new Set<string>([
    MEETUP_STATUS.PENDING,
    MEETUP_STATUS.RESCHEDULED,
    MEETUP_STATUS.ACCEPTED,
    MEETUP_STATUS.FINDING,
  ])

  const enriched = [...state.meetups]
    .map((m) => enrichMeetup(state, m))
    .filter((m) => inboxVisible.has(normalizeMeetupStatus(m.status)))
    .sort((a, b) => b.createdAt - a.createdAt)

  const seenActiveSentPeer = new Set<string>()
  const result: EnrichedMeetup[] = []
  for (const m of enriched) {
    const status = normalizeMeetupStatus(m.status)
    const isActiveSent =
      m.direction === 'sent' &&
      (OUTGOING_ACTIVE_MEETUP as readonly string[]).includes(status)
    if (isActiveSent) {
      if (seenActiveSentPeer.has(m.peerId)) continue
      seenActiveSentPeer.add(m.peerId)
    }
    result.push(m)
  }
  return result
}

export function getContactById(state: AppState, id: string): EnrichedContact | null {
  const contact = state.contacts.find((c) => c.id === id || c.userId === id)
  if (contact) return enrichContact(state, contact)

  const user = getUserById(state, id)
  if (!user) return null

  const activity = getCurrentActivity(state)
  return enrichContact(state, {
    id: `c_${user.id}`,
    userId: user.id,
    name: user.name,
    company: user.company,
    title: user.title,
    status: CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: activity?.name ?? '',
    demand: user.demand.join('、'),
    supply: user.supply.join('、'),
    nextAction: '',
    followUpAt: '',
    avatar: user.avatar,
  })
}

export function getContactsByTab(state: AppState, tabKey: string): EnrichedContact[] {
  const list = state.contacts.map((c) => enrichContact(state, c))
  if (!tabKey || tabKey === CRM_TAB.ALL) return list

  if (tabKey === CRM_TAB.PENDING) {
    const pendingStatuses: ContactStatus[] = [
      CONTACT_STATUS.UNKNOWN,
      CONTACT_STATUS.FAVORITED,
      CONTACT_STATUS.MEETUP_SENT,
      CONTACT_STATUS.MEETUP_CONFIRMED,
      CONTACT_STATUS.FINDING,
    ]
    return list.filter((c) => pendingStatuses.includes(c.status))
  }

  const normalized = normalizeContactStatus(tabKey)
  return list.filter((c) => c.status === normalized)
}

export function getFollowUps(state: AppState): EnrichedFollowUp[] {
  return state.followUps.map((f) => enrichFollowUp(state, f))
}

export function getHomeStats(state: AppState) {
  const meetups = getMeetupsInbox(state)
  const pendingMeetups = meetups.filter(
    (m) => m.direction === 'received' && m.status === MEETUP_STATUS.PENDING,
  ).length
  const acceptedMeetups = meetups.filter(
    (m) => m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING,
  ).length
  const followPending = state.contacts.filter(
    (c) => normalizeContactStatus(c.status) === CONTACT_STATUS.FOLLOW_PENDING,
  ).length
  const activeTasks =
    state.followUps.filter(
      (f) => f.status === FOLLOWUP_STATUS.TODO || f.status === FOLLOWUP_STATUS.PROGRESSING,
    ).length + pendingMeetups

  const quotaTotal = Number.isFinite(state.quota.total) ? state.quota.total : 0
  const quotaUsed = Number.isFinite(state.quota.used) ? state.quota.used : 0

  return {
    recommendations: getRecommendations(state).length,
    quotaRemaining: Math.max(0, quotaTotal - quotaUsed),
    quotaTotal,
    quotaUsed,
    pendingMeetups,
    acceptedMeetups,
    followPending,
    activeTasks,
  }
}

export function findContactByUserId(state: AppState, userId: string): Contact | undefined {
  return state.contacts.find((c) => c.userId === userId)
}

export function findMeetupForUsers(
  state: AppState,
  userIdA: string,
  userIdB: string,
): Meetup | undefined {
  return state.meetups.find(
    (m) =>
      (m.fromUserId === userIdA && m.toUserId === userIdB) ||
      (m.fromUserId === userIdB && m.toUserId === userIdA),
  )
}

export function resolveScanResult(state: AppState, type: string): { route: string } {
  const config = state.scanResults.find((s) => s.type === type)
  return { route: config?.route ?? '/home' }
}

export function upsertContactForUser(state: AppState, userId: string, patch: Partial<Contact>): Contact {
  const existing = findContactByUserId(state, userId)
  const user = getUserById(state, userId)
  const activity = getCurrentActivity(state)

  if (existing) {
    return { ...existing, ...patch }
  }

  return {
    id: `c_${userId}_${Date.now()}`,
    userId,
    name: user?.name ?? '未知',
    company: user?.company ?? '',
    title: user?.title ?? '',
    status: CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: activity?.name ?? '',
    demand: user?.demand.join('、') ?? '',
    supply: user?.supply.join('、') ?? '',
    nextAction: '',
    followUpAt: '',
    avatar: user?.avatar,
    ...patch,
  }
}

export function applyContactPatch(
  state: AppState,
  contactId: string,
  status: Contact['status'],
): AppState {
  const idx = state.contacts.findIndex((c) => c.id === contactId || c.userId === contactId)
  if (idx < 0) return state
  const current = state.contacts[idx]
  validateContactTransition(current.status, status)
  const contacts = [...state.contacts]
  contacts[idx] = { ...current, status: normalizeContactStatus(status) }
  return { ...state, contacts }
}

export function applyMeetupPatch(
  state: AppState,
  meetupId: string,
  status: Meetup['status'],
  patch?: Partial<Meetup>,
): AppState {
  const id = normalizeMeetupId(meetupId)
  const idx = state.meetups.findIndex((m) => m.id === id)
  if (idx < 0) return state
  const current = state.meetups[idx]
  validateMeetupTransition(current.status, status)
  const meetups = [...state.meetups]
  meetups[idx] = {
    ...current,
    ...patch,
    status: normalizeMeetupStatus(status),
  }
  return { ...state, meetups }
}
