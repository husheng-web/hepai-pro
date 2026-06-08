import {
  CONTACT_STATUS,
  FOLLOWUP_STATUS,
  MEETUP_STATUS,
  canSendMeetupCard,
  normalizeContactStatus,
  normalizeMeetupStatus,
} from '../constants/status'
import { applySyncFromServer } from '../services/serverSync'
import type { AppAction, AppState } from './appTypes'
import { buildInitialState } from './initialState'
import {
  applyContactPatch,
  applyMeetupPatch,
  findContactByUserId,
  hasOutgoingMeetupWithUser,
  normalizeMeetupId,
  upsertContactForUser,
} from './selectors'

let meetupSeq = 100

function nextMeetupId(): string {
  meetupSeq += 1
  return `m${meetupSeq}`
}

function nextFollowUpId(): string {
  return `fu_${Date.now()}`
}

function nextMemoId(): string {
  return `memo_${Date.now()}`
}

function meetupPeerId(meetup: { fromUserId: string; toUserId: string }, meId: string): string {
  return meetup.fromUserId === meId ? meetup.toUserId : meetup.fromUserId
}

const ACTIVE_MEETUP_STATUSES = new Set<string>([
  MEETUP_STATUS.PENDING,
  MEETUP_STATUS.ACCEPTED,
  MEETUP_STATUS.RESCHEDULED,
  MEETUP_STATUS.FINDING,
])

/** 标记约见已完成，并归档同一对方的其他进行中约见 */
function markMeetupMet(state: AppState, meetupId: string): AppState {
  const id = normalizeMeetupId(meetupId)
  const target = state.meetups.find((m) => m.id === id)
  if (!target) return state

  const meId = state.currentUser.id
  const peerId = meetupPeerId(target, meId)

  const meetups = state.meetups.map((m) => {
    const status = normalizeMeetupStatus(m.status)
    const mPeer = meetupPeerId(m, meId)
    if (m.id === id) {
      return { ...m, status: MEETUP_STATUS.MET }
    }
    if (mPeer === peerId && ACTIVE_MEETUP_STATUSES.has(status)) {
      return { ...m, status: MEETUP_STATUS.CANCELLED }
    }
    return m
  })

  let next: AppState = { ...state, meetups }
  next = updateContactByUserId(next, peerId, {
    status: CONTACT_STATUS.MET,
    lastMeetAt: new Date().toISOString().slice(0, 10),
  })
  return next
}

function updateContactByUserId(
  state: AppState,
  userId: string,
  patch: Partial<AppState['contacts'][0]>,
): AppState {
  const existing = findContactByUserId(state, userId)
  if (existing) {
    const contacts = state.contacts.map((c) =>
      c.userId === userId ? { ...c, ...patch, status: patch.status ? normalizeContactStatus(patch.status) : c.status } : c,
    )
    return { ...state, contacts }
  }
  const contact = upsertContactForUser(state, userId, patch)
  return { ...state, contacts: [...state.contacts, contact] }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'RESET':
      return buildInitialState()

    case 'HYDRATE':
      return action.payload

    case 'SYNC_FROM_SERVER':
      return applySyncFromServer(state, action.payload)

    case 'LOGIN':
      return { ...state, auth: { ...state.auth, loggedIn: true } }

    case 'COMPLETE_ONBOARDING': {
      const p = action.payload
      const currentUser = {
        ...state.currentUser,
        ...(p?.name ? { name: p.name } : {}),
        ...(p?.company ? { company: p.company } : {}),
        ...(p?.title ? { title: p.title } : {}),
        ...(p?.industry ? { industry: p.industry } : {}),
        ...(p?.supply ? { supply: p.supply } : {}),
        ...(p?.demand ? { demand: p.demand } : {}),
      }
      const users = state.users.map((u) => (u.id === currentUser.id ? currentUser : u))
      return {
        ...state,
        currentUser,
        users,
        auth: { ...state.auth, loggedIn: true, onboardingDone: true },
      }
    }

    case 'SET_PROFILE_DRAFT':
      return { ...state, profileDraft: action.payload }

    case 'CLEAR_PROFILE_DRAFT':
      return { ...state, profileDraft: null }

    case 'CONFIRM_PROFILE': {
      const p = action.payload
      const currentUser = {
        ...state.currentUser,
        ...(p?.name !== undefined ? { name: p.name } : {}),
        ...(p?.company !== undefined ? { company: p.company } : {}),
        ...(p?.title !== undefined ? { title: p.title } : {}),
        ...(p?.industry !== undefined ? { industry: p.industry } : {}),
        ...(p?.summary !== undefined ? { summary: p.summary } : {}),
        ...(p?.supply !== undefined ? { supply: p.supply } : {}),
        ...(p?.demand !== undefined ? { demand: p.demand } : {}),
      }
      const users = state.users.map((u) => (u.id === currentUser.id ? currentUser : u))
      return {
        ...state,
        currentUser,
        users,
        profileDraft: null,
        auth: {
          ...state.auth,
          loggedIn: true,
          onboardingDone: true,
          profileConfirmed: true,
        },
      }
    }

    case 'SET_AI_MATCH_REASON': {
      const p = action.payload
      const entry = {
        matchScore: p.matchScore,
        reason: p.reason,
        commonTopics: p.commonTopics,
        suggestedAction: p.suggestedAction,
        fallback: p.fallback,
        updatedAt: new Date().toISOString(),
      }
      return {
        ...state,
        aiMatchReasons: {
          ...state.aiMatchReasons,
          [p.userId]: entry,
        },
      }
    }

    case 'UPDATE_PROFILE': {
      const p = action.payload
      const currentUser = {
        ...state.currentUser,
        ...(p.name !== undefined ? { name: p.name } : {}),
        ...(p.company !== undefined ? { company: p.company } : {}),
        ...(p.title !== undefined ? { title: p.title } : {}),
        ...(p.industry !== undefined ? { industry: p.industry } : {}),
        ...(p.summary !== undefined ? { summary: p.summary } : {}),
        ...(p.supply !== undefined ? { supply: p.supply } : {}),
        ...(p.demand !== undefined ? { demand: p.demand } : {}),
        ...(p.outfitDesc !== undefined ? { outfitDesc: p.outfitDesc } : {}),
        ...(p.avatar !== undefined ? { avatar: p.avatar } : {}),
      }
      const users = state.users.map((u) => (u.id === currentUser.id ? currentUser : u))
      return { ...state, currentUser, users }
    }

    case 'SWITCH_ACTIVITY':
      return { ...state, currentActivityId: action.activityId }

    case 'FAVORITE_USER': {
      const favorites = state.favorites.includes(action.userId)
        ? state.favorites
        : [...state.favorites, action.userId]
      return updateContactByUserId(
        { ...state, favorites },
        action.userId,
        { status: CONTACT_STATUS.FAVORITED },
      )
    }

    case 'UNFAVORITE_USER': {
      const favorites = state.favorites.filter((id) => id !== action.userId)
      const contact = findContactByUserId(state, action.userId)
      const patch =
        contact?.status === CONTACT_STATUS.FAVORITED
          ? { status: CONTACT_STATUS.UNKNOWN }
          : {}
      return updateContactByUserId({ ...state, favorites }, action.userId, patch)
    }

    case 'CREATE_MEETUP_CARD': {
      if (!canSendMeetupCard(state.quota)) {
        throw new Error('今日约见卡额度已用完')
      }
      if (hasOutgoingMeetupWithUser(state, action.userId)) {
        throw new Error('已向该用户发送约见卡，请勿重复发送')
      }

      const point = state.meetingPoints.find((p) => p.id === action.payload.pointId)
      const id = nextMeetupId()
      const code = `${action.payload.pointId.toUpperCase().replace('P', '')}-${String(meetupSeq).padStart(2, '0')}`
      const meetup = {
        id,
        fromUserId: state.currentUser.id,
        toUserId: action.userId,
        status: MEETUP_STATUS.PENDING,
        time: action.payload.time,
        point: action.payload.point || point?.name || 'A区 咖啡吧',
        pointId: action.payload.pointId,
        code,
        createdAt: Date.now(),
      }

      const withMeetup = {
        ...state,
        meetups: [meetup, ...state.meetups],
        quota: { ...state.quota, used: state.quota.used + 1 },
        recommendations: state.recommendations.filter((rid) => rid !== action.userId),
      }

      return updateContactByUserId(withMeetup, action.userId, {
        status: CONTACT_STATUS.MEETUP_SENT,
        nextAction: '等待对方确认约见',
        followUpAt: action.payload.time,
      })
    }

    case 'ACCEPT_MEETUP': {
      const id = normalizeMeetupId(action.meetupId)
      const meetup = state.meetups.find((m) => m.id === id)
      if (!meetup) return state
      const peerId =
        meetup.fromUserId === state.currentUser.id ? meetup.toUserId : meetup.fromUserId
      let next = applyMeetupPatch(state, id, MEETUP_STATUS.ACCEPTED)
      next = updateContactByUserId(next, peerId, { status: CONTACT_STATUS.MEETUP_CONFIRMED })
      return next
    }

    case 'REJECT_MEETUP': {
      const id = normalizeMeetupId(action.meetupId)
      return applyMeetupPatch(state, id, MEETUP_STATUS.REJECTED)
    }

    case 'RESCHEDULE_MEETUP': {
      const id = normalizeMeetupId(action.meetupId)
      const meetup = state.meetups.find((m) => m.id === id)
      if (!meetup) return state
      const point = action.payload.pointId
        ? state.meetingPoints.find((p) => p.id === action.payload.pointId)
        : null
      return applyMeetupPatch(state, id, MEETUP_STATUS.RESCHEDULED, {
        time: action.payload.time,
        point: action.payload.point ?? point?.name ?? meetup.point,
        pointId: action.payload.pointId ?? meetup.pointId,
      })
    }

    case 'START_FINDING': {
      const id = normalizeMeetupId(action.meetupId)
      const idx = state.meetups.findIndex((m) => m.id === id)
      if (idx < 0) return state
      const meetup = state.meetups[idx]
      if (meetup.status === MEETUP_STATUS.FINDING) return state
      const peerId = meetupPeerId(meetup, state.currentUser.id)
      const meetups = [...state.meetups]
      meetups[idx] = { ...meetup, status: MEETUP_STATUS.FINDING }
      let next: AppState = { ...state, meetups }
      next = updateContactByUserId(next, peerId, { status: CONTACT_STATUS.FINDING })
      return next
    }

    case 'CONFIRM_ARRIVED':
      return state

    case 'CONFIRM_MET': {
      return markMeetupMet(state, action.meetupId)
    }

    case 'MARK_MISSED': {
      const id = normalizeMeetupId(action.meetupId)
      return applyMeetupPatch(state, id, MEETUP_STATUS.MISSED)
    }

    case 'CANCEL_MEETUP': {
      const id = normalizeMeetupId(action.meetupId)
      return applyMeetupPatch(state, id, MEETUP_STATUS.CANCELLED)
    }

    case 'SET_MEETUP_OPENING_TOPIC': {
      const id = normalizeMeetupId(action.meetupId)
      const idx = state.meetups.findIndex((m) => m.id === id)
      if (idx < 0) return state
      const meetups = [...state.meetups]
      meetups[idx] = { ...meetups[idx], openingTopic: action.topic }
      return { ...state, meetups }
    }

    case 'SAVE_MEMO': {
      const id = normalizeMeetupId(action.meetupId)
      const meetup = state.meetups.find((m) => m.id === id)
      if (!meetup) return state
      const peerId = meetupPeerId(meetup, state.currentUser.id)

      let next = markMeetupMet(state, id)
      const contact = findContactByUserId(next, peerId)
      const contactId = contact?.id ?? `c_${peerId}`

      const memo = {
        id: nextMemoId(),
        meetupId: id,
        contactId,
        userId: peerId,
        intent: action.payload.intent,
        actions: action.payload.actions,
        followUpAt: action.payload.followUpAt,
        note: action.payload.note,
        createdAt: Date.now(),
      }

      const followUp = {
        id: nextFollowUpId(),
        contactId,
        userId: peerId,
        action: action.payload.actions[0] ?? action.payload.note.slice(0, 20),
        dueAt: action.payload.followUpAt,
        status: FOLLOWUP_STATUS.TODO,
      }

      let nextWithContact = updateContactByUserId(next, peerId, {
        status: CONTACT_STATUS.FOLLOW_PENDING,
        memo: action.payload.note,
        nextAction: followUp.action,
        followUpAt: action.payload.followUpAt,
        intent: action.payload.intent,
      })

      return {
        ...nextWithContact,
        memos: [...nextWithContact.memos, memo],
        followUps: [...nextWithContact.followUps, followUp],
      }
    }

    case 'UPDATE_CONTACT_STATUS': {
      const contact = state.contacts.find(
        (c) => c.id === action.contactId || c.userId === action.contactId,
      )
      if (!contact) return state
      return applyContactPatch(state, contact.id, action.status)
    }

    case 'CREATE_FOLLOWUP': {
      const contact = state.contacts.find(
        (c) => c.id === action.contactId || c.userId === action.contactId,
      )
      if (!contact) return state
      const followUp = {
        id: nextFollowUpId(),
        contactId: contact.id,
        userId: contact.userId,
        action: action.payload.action,
        dueAt: action.payload.dueAt,
        status: FOLLOWUP_STATUS.TODO,
      }
      return { ...state, followUps: [...state.followUps, followUp] }
    }

    case 'UPDATE_FOLLOWUP': {
      const followUps = state.followUps.map((f) =>
        f.id === action.followUpId
          ? {
              ...f,
              ...(action.payload.action ? { action: action.payload.action } : {}),
              ...(action.payload.dueAt ? { dueAt: action.payload.dueAt } : {}),
              ...(action.payload.status ? { status: action.payload.status } : {}),
            }
          : f,
      )
      return { ...state, followUps }
    }

    case 'MARK_FOLLOWUP_DONE': {
      const fu = state.followUps.find((f) => f.id === action.followUpId)
      if (!fu) return state
      const followUps = state.followUps.map((f) =>
        f.id === action.followUpId ? { ...f, status: FOLLOWUP_STATUS.DONE } : f,
      )
      return { ...state, followUps }
    }

    case 'MARK_DEAL_CLOSED': {
      const contact = state.contacts.find(
        (c) => c.id === action.contactId || c.userId === action.contactId,
      )
      if (!contact) return state
      let next = applyContactPatch(state, contact.id, CONTACT_STATUS.DEAL_CLOSED)
      next = {
        ...next,
        followUps: next.followUps.map((f) =>
          f.contactId === contact.id ? { ...f, status: FOLLOWUP_STATUS.CLOSED } : f,
        ),
      }
      return next
    }

    case 'RESET_QUOTA':
      return { ...state, quota: { ...state.quota, used: 0 } }

    case 'CONSUME_QUOTA':
      if (!canSendMeetupCard(state.quota)) return state
      return { ...state, quota: { ...state.quota, used: state.quota.used + 1 } }

    default:
      return state
  }
}

export function canCreateMeetup(state: AppState): boolean {
  return canSendMeetupCard(state.quota)
}

export function getQuota(state: AppState) {
  return state.quota
}
