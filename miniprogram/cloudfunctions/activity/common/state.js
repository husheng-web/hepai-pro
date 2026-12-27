/**
 * State machines for meetup / contact / follow-up transitions.
 * Aligned with hepai-web/src/constants/status.ts
 */

const { AppError } = require('./response')

const MEETUP_TRANSITIONS = {
  pending: ['accepted', 'rejected', 'rescheduled', 'cancelled', 'expired'],
  accepted: ['rescheduled', 'finding', 'met', 'missed', 'cancelled'],
  rescheduled: ['accepted', 'finding', 'cancelled', 'rejected', 'expired'],
  finding: ['met', 'missed', 'cancelled'],
  rejected: [],
  met: [],
  missed: ['pending'],
  cancelled: [],
  expired: [],
}

const CONTACT_TRANSITIONS = {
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

const FOLLOWUP_TRANSITIONS = {
  todo: ['done', 'postponed', 'progressing', 'closed'],
  done: ['todo', 'progressing'],
  postponed: ['todo', 'progressing'],
  progressing: ['done', 'closed'],
  closed: [],
}

function normalizeMeetupStatus(status) {
  if (status === 'confirmed') return 'accepted'
  return status
}

function normalizeContactStatus(status) {
  const map = {
    pending: 'unknown',
    progress: 'progressing',
    closed: 'deal_closed',
    none: 'no_need',
  }
  return map[status] || status
}

function canTransitionMeetup(from, to) {
  const f = normalizeMeetupStatus(from)
  const t = normalizeMeetupStatus(to)
  return (MEETUP_TRANSITIONS[f] || []).includes(t)
}

function canTransitionContact(from, to) {
  const f = normalizeContactStatus(from)
  const t = normalizeContactStatus(to)
  return (CONTACT_TRANSITIONS[f] || []).includes(t)
}

function canTransitionFollowUp(from, to) {
  return (FOLLOWUP_TRANSITIONS[from] || []).includes(to)
}

function validateMeetupTransition(from, to) {
  if (!canTransitionMeetup(from, to)) {
    throw new AppError(`无法从「${from}」变更为「${to}」`, 'STATE_INVALID')
  }
}

function validateContactTransition(from, to) {
  if (!canTransitionContact(from, to)) {
    throw new AppError(`无法从「${from}」变更为「${to}」`, 'STATE_INVALID')
  }
}

function validateFollowUpTransition(from, to) {
  if (!canTransitionFollowUp(from, to)) {
    throw new AppError(`无法从「${from}」变更为「${to}」`, 'STATE_INVALID')
  }
}

module.exports = {
  normalizeMeetupStatus,
  normalizeContactStatus,
  canTransitionMeetup,
  canTransitionContact,
  canTransitionFollowUp,
  validateMeetupTransition,
  validateContactTransition,
  validateFollowUpTransition,
}
