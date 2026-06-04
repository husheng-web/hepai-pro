export const MEETUP_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  RESCHEDULED: 'rescheduled',
  FINDING: 'finding',
  MET: 'met',
  MISSED: 'missed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
} as const

export const CONTACT_STATUS = {
  UNKNOWN: 'unknown',
  FAVORITED: 'favorited',
  MEETUP_SENT: 'meetup_sent',
  MEETUP_CONFIRMED: 'meetup_confirmed',
  FINDING: 'finding',
  MET: 'met',
  FOLLOW_PENDING: 'follow_pending',
  PROGRESSING: 'progressing',
  DEAL_CLOSED: 'deal_closed',
  NO_NEED: 'no_need',
} as const

export const FOLLOWUP_STATUS = {
  TODO: 'todo',
  DONE: 'done',
  POSTPONED: 'postponed',
  PROGRESSING: 'progressing',
  CLOSED: 'closed',
} as const

/** CRM filter keys — sub-tab aliases map to contact statuses via normalizeContactStatus */
export const CRM_TAB = {
  ALL: 'all',
  PENDING: 'pending',
  PROGRESS: 'progress',
  CLOSED: 'closed',
  NONE: 'none',
} as const

export type MeetupStatus = (typeof MEETUP_STATUS)[keyof typeof MEETUP_STATUS]
export type ContactStatus = (typeof CONTACT_STATUS)[keyof typeof CONTACT_STATUS]
export type FollowUpStatus = (typeof FOLLOWUP_STATUS)[keyof typeof FOLLOWUP_STATUS]
export type CrmTabKey = (typeof CRM_TAB)[keyof typeof CRM_TAB] | ContactStatus

export const MEETUP_LABELS: Record<string, string> = {
  pending: '待确认',
  accepted: '已同意',
  rejected: '已拒绝',
  rescheduled: '已改期',
  finding: '找人中',
  met: '已碰面',
  missed: '未碰面',
  cancelled: '已取消',
  expired: '已过期',
  confirmed: '已同意',
}

export const CONTACT_LABELS: Record<string, string> = {
  unknown: '未交换',
  favorited: '已收藏',
  meetup_sent: '已发送约见',
  meetup_confirmed: '约见成功',
  finding: '找人中',
  met: '已碰面',
  follow_pending: '待跟进',
  progressing: '推进中',
  deal_closed: '已成交',
  no_need: '暂无需求',
  pending: '待见面',
  progress: '推进中',
  closed: '已成交',
  none: '暂无需求',
}

export const FOLLOWUP_LABELS: Record<string, string> = {
  todo: '待跟进',
  done: '已跟进',
  postponed: '已改期',
  progressing: '推进中',
  closed: '已成交',
}

/** Combined lookup for legacy components and StatusTag */
export const STATUS_LABELS: Record<string, string> = {
  ...MEETUP_LABELS,
  ...CONTACT_LABELS,
  ...FOLLOWUP_LABELS,
}

export const MEETUP_CLASS: Record<string, string> = {
  pending: 'status-tag--pending',
  accepted: 'status-tag--accepted',
  rejected: 'status-tag--rejected',
  rescheduled: 'status-tag--rescheduled',
  finding: 'status-tag--finding',
  met: 'status-tag--met',
  missed: 'status-tag--missed',
  cancelled: 'status-tag--cancelled',
  expired: 'status-tag--expired',
  confirmed: 'status-tag--accepted',
}

export const CONTACT_CLASS: Record<string, string> = {
  unknown: 'status-tag--pending',
  favorited: 'status-tag--accepted',
  meetup_sent: 'status-tag--pending',
  meetup_confirmed: 'status-tag--accepted',
  finding: 'status-tag--finding',
  met: 'status-tag--met',
  follow_pending: 'status-tag--pending',
  progressing: 'status-tag--finding',
  deal_closed: 'status-tag--met',
  no_need: 'status-tag--cancelled',
  pending: 'status-tag--pending',
  progress: 'status-tag--finding',
  closed: 'status-tag--met',
  none: 'status-tag--cancelled',
}

export const CRM_MAIN_TABS = [
  { key: CRM_TAB.ALL, label: '全部' },
  { key: CRM_TAB.PENDING, label: '待见面' },
  { key: CRM_TAB.PROGRESS, label: '推进中' },
  { key: CRM_TAB.CLOSED, label: '已成交' },
  { key: CRM_TAB.NONE, label: '暂无需求' },
] as const

/** Sub-tabs on「全部」list — Figma 49:1076 */
export const CRM_ALL_SUB = {
  ALL: 'all',
  STAR: 'star',
  TAG: 'tag',
} as const

export type CrmAllSubKey = (typeof CRM_ALL_SUB)[keyof typeof CRM_ALL_SUB]

export const CRM_ALL_SUB_TABS = [
  { key: CRM_ALL_SUB.ALL, label: '全部' },
  { key: CRM_ALL_SUB.STAR, label: '星标' },
  { key: CRM_ALL_SUB.TAG, label: '标签' },
] as const

/** @deprecated use CRM_ALL_SUB_TABS */
export const CRM_SUB_TABS = CRM_ALL_SUB_TABS

export function normalizeMeetupStatus(status: string): MeetupStatus {
  if (status === 'confirmed') return MEETUP_STATUS.ACCEPTED
  return status as MeetupStatus
}

export function normalizeContactStatus(status: string): ContactStatus {
  const map: Record<string, ContactStatus> = {
    [CRM_TAB.PENDING]: CONTACT_STATUS.UNKNOWN,
    [CRM_TAB.PROGRESS]: CONTACT_STATUS.PROGRESSING,
    [CRM_TAB.CLOSED]: CONTACT_STATUS.DEAL_CLOSED,
    [CRM_TAB.NONE]: CONTACT_STATUS.NO_NEED,
  }
  return map[status] ?? (status as ContactStatus)
}

export function getMeetupLabel(status: string): string {
  const key = normalizeMeetupStatus(status)
  return MEETUP_LABELS[key] ?? status
}

export function getContactLabel(status: string): string {
  const key = normalizeContactStatus(status)
  return CONTACT_LABELS[key] ?? status
}

export function getFollowUpLabel(status: string): string {
  return FOLLOWUP_LABELS[status] ?? status
}

export function getMeetupClass(status: string): string {
  const key = normalizeMeetupStatus(status)
  return MEETUP_CLASS[key] ?? 'status-tag'
}

export function getContactClass(status: string): string {
  const key = normalizeContactStatus(status)
  return CONTACT_CLASS[key] ?? 'status-tag'
}

export function canAcceptMeetup(status: string): boolean {
  return normalizeMeetupStatus(status) === MEETUP_STATUS.PENDING
}

export function canRejectMeetup(status: string): boolean {
  return normalizeMeetupStatus(status) === MEETUP_STATUS.PENDING
}

export function canRescheduleMeetup(status: string): boolean {
  const s = normalizeMeetupStatus(status)
  return s === MEETUP_STATUS.PENDING || s === MEETUP_STATUS.ACCEPTED
}

export function canEnterFinding(status: string): boolean {
  const s = normalizeMeetupStatus(status)
  return (
    s === MEETUP_STATUS.ACCEPTED ||
    s === MEETUP_STATUS.RESCHEDULED ||
    s === MEETUP_STATUS.FINDING
  )
}

export function isMeetupBlocked(status: string): boolean {
  const s = normalizeMeetupStatus(status)
  return (
    [
      MEETUP_STATUS.REJECTED,
      MEETUP_STATUS.CANCELLED,
      MEETUP_STATUS.EXPIRED,
      MEETUP_STATUS.MISSED,
    ] as string[]
  ).includes(s)
}

export function canMarkMet(status: string): boolean {
  const s = normalizeMeetupStatus(status)
  return s === MEETUP_STATUS.FINDING || s === MEETUP_STATUS.ACCEPTED
}

export const FOLLOWUP_CLASS: Record<string, string> = {
  todo: 'status-tag--pending',
  done: 'status-tag--met',
  postponed: 'status-tag--rescheduled',
  progressing: 'status-tag--finding',
  closed: 'status-tag--met',
}

export function getFollowUpClass(status: string): string {
  return FOLLOWUP_CLASS[status] ?? 'status-tag'
}

const MEETUP_TRANSITIONS: Record<string, string[]> = {
  pending: ['accepted', 'rejected', 'rescheduled', 'cancelled', 'expired'],
  accepted: ['rescheduled', 'finding', 'met', 'missed', 'cancelled'],
  rescheduled: ['accepted', 'finding', 'cancelled'],
  finding: ['met', 'missed'],
  rejected: [],
  met: [],
  missed: ['pending'],
  cancelled: [],
  expired: [],
}

const CONTACT_TRANSITIONS: Record<string, string[]> = {
  unknown: ['favorited', 'meetup_sent', 'no_need'],
  favorited: ['meetup_sent', 'unknown', 'no_need'],
  meetup_sent: ['meetup_confirmed', 'unknown', 'no_need'],
  meetup_confirmed: ['finding', 'met', 'no_need'],
  finding: ['met', 'meetup_confirmed'],
  met: ['follow_pending', 'progressing', 'no_need'],
  follow_pending: ['progressing', 'deal_closed', 'no_need'],
  progressing: ['deal_closed', 'follow_pending', 'no_need'],
  deal_closed: [],
  no_need: ['favorited', 'unknown'],
}

const FOLLOWUP_TRANSITIONS: Record<string, string[]> = {
  todo: ['done', 'postponed', 'progressing', 'closed'],
  done: ['todo', 'progressing'],
  postponed: ['todo', 'progressing'],
  progressing: ['done', 'closed'],
  closed: [],
}

export function canTransitionMeetup(from: string, to: string): boolean {
  const f = normalizeMeetupStatus(from)
  const t = normalizeMeetupStatus(to)
  return (MEETUP_TRANSITIONS[f] ?? []).includes(t)
}

export function canTransitionContact(from: string, to: string): boolean {
  const f = normalizeContactStatus(from)
  const t = normalizeContactStatus(to)
  return (CONTACT_TRANSITIONS[f] ?? []).includes(t)
}

export function canTransitionFollowUp(from: string, to: string): boolean {
  return (FOLLOWUP_TRANSITIONS[from] ?? []).includes(to)
}

export function validateMeetupTransition(from: string, to: string): void {
  if (!canTransitionMeetup(from, to)) {
    throw new Error(`无法从「${getMeetupLabel(from)}」变更为「${getMeetupLabel(to)}」`)
  }
}

export function validateContactTransition(from: string, to: string): void {
  if (!canTransitionContact(from, to)) {
    throw new Error(`无法从「${getContactLabel(from)}」变更为「${getContactLabel(to)}」`)
  }
}

export function validateFollowUpTransition(from: string, to: string): void {
  if (!canTransitionFollowUp(from, to)) {
    throw new Error(`无法从「${getFollowUpLabel(from)}」变更为「${getFollowUpLabel(to)}」`)
  }
}

export interface QuotaInfo {
  used: number
  total: number
}

export function canSendMeetupCard(quota: QuotaInfo): boolean {
  return quota.used < quota.total
}

export function canFavorite(_status: string): boolean {
  return true
}

export function canSaveMemo(meetupStatus: string): boolean {
  const s = normalizeMeetupStatus(meetupStatus)
  return s === MEETUP_STATUS.FINDING || s === MEETUP_STATUS.ACCEPTED || s === MEETUP_STATUS.MET
}

export function canMarkProgressing(status: string): boolean {
  const s = normalizeContactStatus(status)
  return s === CONTACT_STATUS.FOLLOW_PENDING || s === CONTACT_STATUS.MET
}

export function canMarkDealClosed(status: string): boolean {
  const s = normalizeContactStatus(status)
  return s === CONTACT_STATUS.PROGRESSING || s === CONTACT_STATUS.FOLLOW_PENDING || s === CONTACT_STATUS.MET
}

export function canMarkNoNeed(status: string): boolean {
  const s = normalizeContactStatus(status)
  return s !== CONTACT_STATUS.DEAL_CLOSED
}
