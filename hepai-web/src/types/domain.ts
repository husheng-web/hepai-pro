import type { ContactStatus, FollowUpStatus, MeetupStatus } from '../constants/status'

export type { ContactStatus, FollowUpStatus, MeetupStatus }

/** 用户 ID 格式：u0, u1, … */
export interface User {
  id: string
  name: string
  nameEn?: string
  company: string
  title: string
  matchScore: number
  creditScore?: number
  avatar?: string
  supply: string[]
  demand: string[]
  industry?: string
  summary?: string
  reason?: string
  outfitDesc?: string
  quotaUsed?: number
  quotaTotal?: number
}

/** 活动 ID 格式：act1, act2, … */
export interface Activity {
  id: string
  name: string
  inviteCode: string
  meta?: string
}

/** 约见 ID 格式：m1, m2, …（路由别名 `1` 由 normalizeMeetupId 映射为 m1） */
export interface Meetup {
  id: string
  fromUserId: string
  toUserId: string
  status: MeetupStatus
  time: string
  point: string
  pointId: string
  code: string
  createdAt: number
  openingTopic?: string
}

/** 联系人 ID 格式：c_*, fig_c* */
export interface Contact {
  id: string
  userId: string
  name: string
  company: string
  title: string
  status: ContactStatus
  intent: string
  memo: string
  lastMeetAt: string
  activityName: string
  demand: string
  supply: string
  nextAction: string
  followUpAt: string
  avatar?: string
}

/** 商业备忘 */
export interface Memo {
  id: string
  meetupId: string
  contactId: string
  userId: string
  intent: string
  actions: string[]
  followUpAt: string
  note: string
  createdAt: number
}

/** 跟进任务 ID 格式：fu* */
export interface FollowUp {
  id: string
  contactId: string
  userId: string
  action: string
  dueAt: string
  status: string
}

export interface MeetingPoint {
  id: string
  name: string
  walkMinutes?: number
}

export interface Quota {
  used: number
  total: number
  resetAt: string
}

export interface ScanResult {
  type: string
  route: string
  label: string
}
