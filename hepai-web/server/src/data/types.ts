export type MeetupStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'rescheduled'
  | 'finding'
  | 'met'
  | 'missed'
  | 'cancelled'
  | 'expired'

export type ContactStatus =
  | 'unknown'
  | 'favorited'
  | 'meetup_sent'
  | 'meetup_confirmed'
  | 'finding'
  | 'met'
  | 'follow_pending'
  | 'progressing'
  | 'deal_closed'
  | 'no_need'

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
  reason?: string
  outfitDesc?: string
}

export interface Activity {
  id: string
  name: string
  inviteCode: string
  meta?: string
}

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
}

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

export interface AuthState {
  loggedIn: boolean
  onboardingDone: boolean
  profileConfirmed: boolean
}

export interface Quota {
  used: number
  total: number
  resetAt: string
}

export interface ScanResultConfig {
  type: string
  route: string
  label: string
}

export interface AppState {
  auth: AuthState
  currentUser: User
  currentActivityId: string
  activities: Activity[]
  users: User[]
  recommendations: string[]
  meetups: Meetup[]
  contacts: Contact[]
  memos: Memo[]
  followUps: FollowUp[]
  quota: Quota
  meetingPoints: MeetingPoint[]
  scanResults: ScanResultConfig[]
  favorites: string[]
}
