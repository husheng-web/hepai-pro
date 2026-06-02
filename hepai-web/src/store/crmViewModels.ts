import { MEETUP_STATUS, CONTACT_STATUS } from '../constants/status'
import {
  FIGMA_CRM_CLOSED,
  FIGMA_CRM_PENDING,
  FIGMA_CRM_PROGRESS,
  type CrmClosedCardData,
  type CrmListContact,
  type CrmMeetupCardData,
  type CrmNoneContactData,
  type CrmProgressCardData,
} from '../data/crmFigmaMock'
import type { AppState } from './appTypes'
import { getContactsByTab, getMeetupsInbox, getUserById } from './selectors'

function initials(name: string): string {
  if (name.length <= 2) return name
  return name.slice(0, 2)
}

export function toAllListRows(state: AppState, subTab: string): CrmListContact[] {
  let list = getContactsByTab(state, 'all').map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    title: c.title,
    company: c.company,
    avatar: c.avatar,
    initials: c.avatar ? undefined : initials(c.name),
    statusLabel: c.statusLabel,
    badge: mapBadge(c.status),
    activityName: c.activityName || undefined,
    activityIcon: 'calendar' as const,
    tags: c.demand ? [c.demand.split('、')[0]].filter(Boolean) : undefined,
    letter: c.name.charAt(0).toUpperCase(),
    starred: state.starredContactIds.includes(c.id),
  }))

  if (subTab === 'star') list = list.filter((c) => c.starred)
  if (subTab === 'tag') list = list.filter((c) => (c.tags?.length ?? 0) > 0)
  return list
}

function findContactForRow(state: AppState, row: CrmListContact) {
  return state.contacts.find((c) => c.id === row.id || c.userId === row.userId)
}

function buildSearchHaystack(state: AppState, row: CrmListContact): string {
  const contact = findContactForRow(state, row)
  const user = getUserById(state, row.userId)
  return [
    row.name,
    row.company,
    row.title,
    ...(row.tags ?? []),
    contact?.memo,
    contact?.demand,
    contact?.supply,
    contact?.nextAction,
    ...(user?.supply ?? []),
    ...(user?.demand ?? []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

function parseRecencyScore(lastMeetAt: string): number {
  if (!lastMeetAt.trim()) return 0
  const dayMatch = lastMeetAt.match(/(\d+)\s*天前/)
  if (dayMatch) return 1000 - Number(dayMatch[1])
  const weekMatch = lastMeetAt.match(/(\d+)\s*周前/)
  if (weekMatch) return 900 - Number(weekMatch[1]) * 7
  if (lastMeetAt.includes('昨天') || lastMeetAt.includes('今日')) return 999
  return 500
}

export function filterAllListRows(
  state: AppState,
  rows: CrmListContact[],
  opts: { query: string; quickFilter: string },
): CrmListContact[] {
  let result = rows
  const q = opts.query.trim().toLowerCase()

  if (q) {
    result = result.filter((row) => buildSearchHaystack(state, row).includes(q))
  }

  if (opts.quickFilter === '最近联系') {
    result = result
      .filter((row) => {
        const contact = findContactForRow(state, row)
        return Boolean(contact?.lastMeetAt?.trim())
      })
      .sort((a, b) => {
        const ca = findContactForRow(state, a)
        const cb = findContactForRow(state, b)
        return parseRecencyScore(cb?.lastMeetAt ?? '') - parseRecencyScore(ca?.lastMeetAt ?? '')
      })
  } else if (opts.quickFilter === '高匹配') {
    result = result.filter((row) => (getUserById(state, row.userId)?.matchScore ?? 0) >= 90)
  } else if (opts.quickFilter === '已碰面') {
    result = result.filter((row) => {
      const contact = findContactForRow(state, row)
      return contact?.status === CONTACT_STATUS.MET || Boolean(contact?.lastMeetAt?.trim())
    })
  } else if (opts.quickFilter === '待跟进') {
    result = result.filter((row) => {
      const contact = findContactForRow(state, row)
      return (
        row.badge === 'followup' ||
        contact?.status === CONTACT_STATUS.FOLLOW_PENDING ||
        contact?.status === CONTACT_STATUS.PROGRESSING
      )
    })
  }

  return result
}

function mapBadge(status: string): CrmListContact['badge'] {
  if (status === 'deal_closed') return 'closed'
  if (status === 'follow_pending' || status === 'progressing') return 'followup'
  return 'exchanged'
}

export type PendingTaskFilterKey = 'all' | 'today' | 'overdue' | 'progressing' | 'closed'

export const PENDING_TASK_FILTER_OPTIONS: { key: PendingTaskFilterKey; label: string }[] = [
  { key: 'all', label: '全部会议' },
  { key: 'today', label: '今日会议' },
  { key: 'overdue', label: '逾期未处理' },
  { key: 'progressing', label: '已确认会议' },
  { key: 'closed', label: '已完成会议' },
]

export function filterPendingCards(
  state: AppState,
  cards: CrmMeetupCardData[],
  filter: PendingTaskFilterKey,
): CrmMeetupCardData[] {
  if (filter === 'all') return cards

  return cards.filter((card) => {
    const meetup = state.meetups.find((m) => m.id === card.id)
    const status = meetup?.status

    switch (filter) {
      case 'today':
        return card.urgencyTone === 'accent' || (card.urgency?.includes('今日') ?? false)
      case 'overdue':
        return card.dimmed === true || card.urgencyTone === 'muted'
      case 'progressing':
        return status === MEETUP_STATUS.ACCEPTED || status === MEETUP_STATUS.FINDING
      case 'closed':
        return status === MEETUP_STATUS.MET
      default:
        return true
    }
  })
}

export function toPendingCards(state: AppState): CrmMeetupCardData[] {
  const pendingMeetups = getMeetupsInbox(state).filter(
    (m) =>
      m.direction === 'received' &&
      (m.status === MEETUP_STATUS.PENDING ||
        m.status === MEETUP_STATUS.ACCEPTED ||
        m.status === MEETUP_STATUS.FINDING ||
        m.status === MEETUP_STATUS.RESCHEDULED),
  )

  if (pendingMeetups.length > 0) {
    return pendingMeetups.map((meetup, i) => {
      const peer = meetup.peer
      const template = FIGMA_CRM_PENDING[i] ?? FIGMA_CRM_PENDING[FIGMA_CRM_PENDING.length - 1]
      const tags = peer?.supply?.length
        ? peer.supply.slice(0, 2).map((label, j) => ({ label, accent: j === 0 }))
        : template.tags

      return {
        ...template,
        id: meetup.id,
        userId: meetup.peerId,
        name: peer?.name ?? meetup.targetName,
        title: peer?.title ?? template.title,
        company: peer?.company ?? template.company,
        avatar: peer?.avatar ?? template.avatar,
        tags,
        timeRange: meetup.time || template.timeRange,
        location: meetup.point || template.location,
        urgency: i === 0 ? template.urgency : template.urgencyTone === 'muted' ? '今日稍后' : template.urgency,
        urgencyTone: i === 0 ? 'accent' : 'muted',
        primaryCta:
          meetup.status === MEETUP_STATUS.ACCEPTED || meetup.status === MEETUP_STATUS.FINDING
            ? '进入约见模式'
            : template.primaryCta,
        dimmed: i > 0,
      }
    })
  }

  return FIGMA_CRM_PENDING
}

export function toProgressCards(state: AppState): CrmProgressCardData[] {
  const storeCards = getContactsByTab(state, 'progress')

  return FIGMA_CRM_PROGRESS.map((template, i) => ({
    ...template,
    id: storeCards[i]?.id ?? template.id,
    userId: storeCards[i]?.userId ?? template.userId,
  }))
}

export function toClosedCards(state: AppState): CrmClosedCardData[] {
  const storeCards = getContactsByTab(state, 'closed')

  return FIGMA_CRM_CLOSED.map((template, i) => ({
    ...template,
    id: storeCards[i]?.id ?? template.id,
    userId: storeCards[i]?.userId ?? template.userId,
  }))
}

export function toNoneCards(state: AppState): CrmNoneContactData[] {
  return getContactsByTab(state, 'none').map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    title: c.title,
    company: c.company,
    avatar: c.avatar,
    initials: c.avatar ? undefined : initials(c.name),
    summary: c.memo || '当前暂无合作窗口',
    intentRating: '❄️ 暂无需求',
    lastContact: formatNoneLastContact(c),
  }))
}

function formatNoneLastContact(c: ReturnType<typeof getContactsByTab>[0]): string {
  const when = c.lastMeetAt || '1周前'
  if (when.includes('天前') || when.includes('周前') || when.includes('10天')) {
    const shortActivity = c.activityName?.includes('IXDC')
      ? 'IXDC 2026'
      : c.activityName?.split(' ')[0]
    return shortActivity && when.includes('天前') ? `${when} · ${shortActivity}` : when
  }
  return when
}

export function getPendingMeetupCount(state: AppState): number {
  return toPendingCards(state).length
}

export function getProgressCount(state: AppState): number {
  return toProgressCards(state).length
}

export function getClosedCount(state: AppState): number {
  return toClosedCards(state).length
}

export function getNoneCount(state: AppState): number {
  return Math.max(toNoneCards(state).length, getContactsByTab(state, 'none').length)
}
