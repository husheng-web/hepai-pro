import type {
  Activity,
  Contact,
  FollowUp,
  Meetup,
  MeetingPoint,
  Memo,
  Quota,
  ScanResult,
  User,
} from '../types/domain'
import type { ContactStatus, FollowUpStatus, MeetupStatus } from '../constants/status'

export type {
  Activity,
  Contact,
  FollowUp,
  Meetup,
  MeetingPoint,
  Memo,
  Quota,
  ScanResult,
  User,
  ContactStatus,
  FollowUpStatus,
  MeetupStatus,
}

export interface AuthState {
  loggedIn: boolean
  onboardingDone: boolean
  profileConfirmed: boolean
}

export interface ScanResultConfig extends ScanResult {}

export interface AppState {
  version: number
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
  scanResults: ScanResult[]
  favorites: string[]
  starredContactIds: string[]
  profileDraft: ProfileDraft | null
  aiMatchReasons: Record<string, AiMatchReasonEntry>
}

export interface OnboardingPayload {
  name?: string
  company?: string
  title?: string
  industry?: string
  supply?: string[]
  demand?: string[]
}

export interface ProfileDraft {
  name: string
  title: string
  company: string
  industry: string
  supply: string[]
  demand: string[]
  summary: string
  confidence: number
  needManualReview: boolean
  isFallback: boolean
}

export interface AiMatchReasonEntry {
  matchScore: number
  reason: string
  commonTopics: string[]
  suggestedAction: string
  fallback: boolean
  updatedAt: string
}

export interface SetAiMatchReasonPayload {
  userId: string
  matchScore: number
  reason: string
  commonTopics: string[]
  suggestedAction: string
  fallback: boolean
}

export interface ProfileConfirmPayload {
  name?: string
  company?: string
  title?: string
  industry?: string
  summary?: string
  supply?: string[]
  demand?: string[]
}

export interface ProfileUpdatePayload {
  name?: string
  company?: string
  title?: string
  industry?: string
  summary?: string
  supply?: string[]
  demand?: string[]
  outfitDesc?: string
  avatar?: string
  wechatPublic?: boolean
  phonePublic?: boolean
}

export interface CreateMeetupPayload {
  time: string
  pointId: string
  point: string
}

export interface ReschedulePayload {
  time: string
  point?: string
  pointId?: string
  reason?: string
}

export interface SaveMemoPayload {
  intent: string
  actions: string[]
  followUpAt: string
  note: string
}

export interface FollowUpPayload {
  action: string
  dueAt: string
}

export type SyncOptions = {
  syncToStore?: boolean
  replaceMeetups?: boolean
  replaceContacts?: boolean
  replaceFollowUps?: boolean
  replaceRecommendations?: boolean
}

export interface SyncPayload {
  currentUser?: User
  activities?: Activity[]
  currentActivityId?: string
  recommendations?: string[]
  users?: User[]
  meetups?: Meetup[]
  contacts?: Contact[]
  followUps?: FollowUp[]
  quota?: Quota
  favorites?: string[]
  auth?: Partial<AuthState>
  replaceMeetups?: boolean
  replaceContacts?: boolean
  replaceFollowUps?: boolean
  replaceRecommendations?: boolean
  meetingPoints?: MeetingPoint[]
}

export type AppAction =
  | { type: 'RESET' }
  | { type: 'HYDRATE'; payload: AppState }
  | { type: 'LOGIN' }
  | { type: 'COMPLETE_ONBOARDING'; payload?: OnboardingPayload }
  | { type: 'SET_PROFILE_DRAFT'; payload: ProfileDraft }
  | { type: 'CLEAR_PROFILE_DRAFT' }
  | { type: 'CONFIRM_PROFILE'; payload?: ProfileConfirmPayload }
  | { type: 'SET_AI_MATCH_REASON'; payload: SetAiMatchReasonPayload }
  | { type: 'UPDATE_PROFILE'; payload: ProfileUpdatePayload }
  | { type: 'SWITCH_ACTIVITY'; activityId: string }
  | { type: 'FAVORITE_USER'; userId: string }
  | { type: 'UNFAVORITE_USER'; userId: string }
  | { type: 'CREATE_MEETUP_CARD'; userId: string; payload: CreateMeetupPayload }
  | { type: 'ACCEPT_MEETUP'; meetupId: string }
  | { type: 'REJECT_MEETUP'; meetupId: string }
  | { type: 'RESCHEDULE_MEETUP'; meetupId: string; payload: ReschedulePayload }
  | { type: 'START_FINDING'; meetupId: string }
  | { type: 'CONFIRM_ARRIVED'; meetupId: string }
  | { type: 'CONFIRM_MET'; meetupId: string }
  | { type: 'MARK_MISSED'; meetupId: string }
  | { type: 'CANCEL_MEETUP'; meetupId: string; reason?: string }
  | { type: 'SET_MEETUP_OPENING_TOPIC'; meetupId: string; topic: string }
  | { type: 'SAVE_MEMO'; meetupId: string; payload: SaveMemoPayload }
  | { type: 'UPDATE_CONTACT_STATUS'; contactId: string; status: ContactStatus }
  | { type: 'CREATE_FOLLOWUP'; contactId: string; payload: FollowUpPayload }
  | { type: 'UPDATE_FOLLOWUP'; followUpId: string; payload: Partial<FollowUpPayload & { status: FollowUpStatus }> }
  | { type: 'MARK_FOLLOWUP_DONE'; followUpId: string }
  | { type: 'MARK_DEAL_CLOSED'; contactId: string }
  | { type: 'RESET_QUOTA' }
  | { type: 'CONSUME_QUOTA' }
  | { type: 'SYNC_FROM_SERVER'; payload: SyncPayload }
