import type {
  Activity,
  Contact,
  FollowUp,
  Meetup,
  Memo,
  User,
} from '../data/types.js'
import type {
  Activity as ActivityRow,
  Contact as ContactRow,
  FollowUp as FollowUpRow,
  Meetup as MeetupRow,
  Memo as MemoRow,
  User as UserRow,
} from '@prisma/client'

function jsonArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String)
  return []
}

export function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    ...(row.nameEn ? { nameEn: row.nameEn } : {}),
    company: row.company,
    title: row.title,
    matchScore: row.matchScore,
    ...(row.creditScore != null ? { creditScore: row.creditScore } : {}),
    ...(row.avatar ? { avatar: row.avatar } : {}),
    supply: jsonArray(row.supply),
    demand: jsonArray(row.demand),
    ...(row.reason ? { reason: row.reason } : {}),
    ...(row.outfitDesc ? { outfitDesc: row.outfitDesc } : {}),
  }
}

export function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.inviteCode,
    ...(row.meta ? { meta: row.meta } : {}),
  }
}

export function toMeetup(row: MeetupRow): Meetup {
  return {
    id: row.id,
    fromUserId: row.fromUserId,
    toUserId: row.toUserId,
    status: row.status as Meetup['status'],
    time: row.time,
    point: row.point,
    pointId: row.pointId,
    code: row.code,
    createdAt: Number(row.createdAt),
  }
}

export function toContact(row: ContactRow): Contact {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    company: row.company,
    title: row.title,
    status: row.status as Contact['status'],
    intent: row.intent,
    memo: row.memo,
    lastMeetAt: row.lastMeetAt,
    activityName: row.activityName,
    demand: row.demand,
    supply: row.supply,
    nextAction: row.nextAction,
    followUpAt: row.followUpAt,
    ...(row.avatar ? { avatar: row.avatar } : {}),
  }
}

export function toMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    meetupId: row.meetupId,
    contactId: row.contactId,
    userId: row.userId,
    intent: row.intent,
    actions: jsonArray(row.actions),
    followUpAt: row.followUpAt,
    note: row.note,
    createdAt: Number(row.createdAt),
  }
}

export function toFollowUp(row: FollowUpRow): FollowUp {
  return {
    id: row.id,
    contactId: row.contactId,
    userId: row.userId,
    action: row.action,
    dueAt: row.dueAt,
    status: row.status,
  }
}
