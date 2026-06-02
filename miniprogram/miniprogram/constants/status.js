const MEETUP_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  RESCHEDULED: 'rescheduled',
  FINDING: 'finding',
  MET: 'met',
  MISSED: 'missed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired'
}

const CONTACT_STATUS = {
  UNKNOWN: 'unknown',
  FAVORITED: 'favorited',
  MEETUP_SENT: 'meetup_sent',
  MEETUP_CONFIRMED: 'meetup_confirmed',
  FINDING: 'finding',
  MET: 'met',
  FOLLOW_PENDING: 'follow_pending',
  PROGRESSING: 'progressing',
  DEAL_CLOSED: 'deal_closed',
  NO_NEED: 'no_need'
}

const FOLLOWUP_STATUS = {
  TODO: 'todo',
  DONE: 'done',
  POSTPONED: 'postponed',
  PROGRESSING: 'progressing',
  CLOSED: 'closed'
}

const MEETUP_LABELS = {
  pending: '待确认',
  accepted: '已同意',
  rejected: '已拒绝',
  rescheduled: '已改期',
  finding: '找人中',
  met: '已碰面',
  missed: '未碰面',
  cancelled: '已取消',
  expired: '已过期',
  confirmed: '已同意'
}

const CONTACT_LABELS = {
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
  none: '暂无需求'
}

const FOLLOWUP_LABELS = {
  todo: '待跟进',
  done: '已跟进',
  postponed: '已改期',
  progressing: '推进中',
  closed: '已成交'
}

const MEETUP_CLASS = {
  pending: 'status-tag--pending',
  accepted: 'status-tag--accepted',
  rejected: 'status-tag--rejected',
  rescheduled: 'status-tag--rescheduled',
  finding: 'status-tag--finding',
  met: 'status-tag--met',
  missed: 'status-tag--missed',
  cancelled: 'status-tag--cancelled',
  expired: 'status-tag--expired',
  confirmed: 'status-tag--accepted'
}

const CONTACT_CLASS = {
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
  none: 'status-tag--cancelled'
}

function normalizeMeetupStatus(status) {
  if (status === 'confirmed') return MEETUP_STATUS.ACCEPTED
  return status
}

function normalizeContactStatus(status) {
  const map = {
    pending: CONTACT_STATUS.UNKNOWN,
    progress: CONTACT_STATUS.PROGRESSING,
    closed: CONTACT_STATUS.DEAL_CLOSED,
    none: CONTACT_STATUS.NO_NEED
  }
  return map[status] || status
}

function getMeetupLabel(status) {
  const key = normalizeMeetupStatus(status)
  return MEETUP_LABELS[key] || status
}

function getContactLabel(status) {
  const key = normalizeContactStatus(status)
  return CONTACT_LABELS[key] || status
}

function getFollowUpLabel(status) {
  return FOLLOWUP_LABELS[status] || status
}

function getMeetupClass(status) {
  const key = normalizeMeetupStatus(status)
  return MEETUP_CLASS[key] || 'status-tag'
}

function getContactClass(status) {
  const key = normalizeContactStatus(status)
  return CONTACT_CLASS[key] || 'status-tag'
}

function canAcceptMeetup(status) {
  return normalizeMeetupStatus(status) === MEETUP_STATUS.PENDING
}

function canRejectMeetup(status) {
  return normalizeMeetupStatus(status) === MEETUP_STATUS.PENDING
}

function canRescheduleMeetup(status) {
  const s = normalizeMeetupStatus(status)
  return s === MEETUP_STATUS.PENDING || s === MEETUP_STATUS.ACCEPTED
}

function canEnterFinding(status) {
  const s = normalizeMeetupStatus(status)
  return s === MEETUP_STATUS.ACCEPTED || s === MEETUP_STATUS.FINDING
}

function isMeetupBlocked(status) {
  const s = normalizeMeetupStatus(status)
  return [MEETUP_STATUS.REJECTED, MEETUP_STATUS.CANCELLED, MEETUP_STATUS.EXPIRED, MEETUP_STATUS.MISSED].indexOf(s) >= 0
}

function canMarkMet(status) {
  const s = normalizeMeetupStatus(status)
  return s === MEETUP_STATUS.FINDING || s === MEETUP_STATUS.ACCEPTED
}

module.exports = {
  MEETUP_STATUS,
  CONTACT_STATUS,
  FOLLOWUP_STATUS,
  MEETUP_LABELS,
  CONTACT_LABELS,
  FOLLOWUP_LABELS,
  normalizeMeetupStatus,
  normalizeContactStatus,
  getMeetupLabel,
  getContactLabel,
  getFollowUpLabel,
  getMeetupClass,
  getContactClass,
  canAcceptMeetup,
  canRejectMeetup,
  canRescheduleMeetup,
  canEnterFinding,
  isMeetupBlocked,
  canMarkMet
}
