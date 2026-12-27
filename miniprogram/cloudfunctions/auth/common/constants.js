/** Status enums — aligned with hepai-web/src/constants/status.ts */

const MEETUP_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  RESCHEDULED: 'rescheduled',
  FINDING: 'finding',
  MET: 'met',
  MISSED: 'missed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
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
  NO_NEED: 'no_need',
}

const FOLLOWUP_STATUS = {
  TODO: 'todo',
  DONE: 'done',
  POSTPONED: 'postponed',
  PROGRESSING: 'progressing',
  CLOSED: 'closed',
}

const OUTGOING_ACTIVE_MEETUP = ['pending', 'accepted', 'rescheduled', 'finding']

const ICEBREAKER_TEMPLATES = [
  '听说您也在关注 AI 产品化，想请教一下您的看法',
  '我们都在做 B 端 SaaS，很想交流一下获客经验',
  '您对这次 IXDC 哪个议题最感兴趣？',
  '看到您也在关注出海渠道，我们最近正好在做相关探索',
]

module.exports = {
  MEETUP_STATUS,
  CONTACT_STATUS,
  FOLLOWUP_STATUS,
  OUTGOING_ACTIVE_MEETUP,
  ICEBREAKER_TEMPLATES,
}
