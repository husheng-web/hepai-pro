import {
  ACTIVITY,
  CONTACTS,
  CURRENT_USER,
  FOLLOWUPS,
  MEETING_POINTS,
  MEETUPS,
  USERS,
} from '../data/mock'
import type { AppState } from './appTypes'
import type { User } from '../types/domain'

export const STATE_VERSION = 2

const EMPTY_CURRENT_USER: User = {
  id: '',
  name: '',
  company: '',
  title: '',
  matchScore: 0,
  supply: [],
  demand: [],
}

/** 严格 CloudBase 模式启动壳：不含本地 mock 用户/推荐/约见数据 */
export function buildCloudShellState(): AppState {
  const seed = buildInitialState()
  return {
    ...seed,
    auth: {
      loggedIn: false,
      onboardingDone: false,
      profileConfirmed: false,
    },
    currentUser: { ...EMPTY_CURRENT_USER },
    currentActivityId: '',
    activities: [],
    users: [],
    recommendations: [],
    meetups: [],
    contacts: [],
    memos: [],
    followUps: [],
    quota: { used: 0, total: 5, resetAt: '' },
    meetingPoints: [],
    favorites: [],
    starredContactIds: [],
    profileDraft: null,
    aiMatchReasons: {},
  }
}

export function buildInitialState(): AppState {
  const recommendationIds = USERS.filter((u) => u.id !== CURRENT_USER.id)
    .sort((a, b) => b.matchScore - a.matchScore)
    .map((u) => u.id)

  return {
    version: STATE_VERSION,
    auth: {
      loggedIn: false,
      onboardingDone: false,
      profileConfirmed: false,
    },
    currentUser: { ...CURRENT_USER },
    currentActivityId: ACTIVITY.id,
    activities: [
      {
        id: ACTIVITY.id,
        name: ACTIVITY.name,
        inviteCode: ACTIVITY.inviteCode,
        meta: '2026.07.12 - 07.15 · 北京',
      },
      {
        id: 'act2',
        name: '2026 全球创业者大会',
        inviteCode: 'GLOBAL2026',
        meta: '2026.11.20 · 上海',
      },
      {
        id: 'act3',
        name: 'Tencent 2025 校友年会',
        inviteCode: 'TENCENT2025',
        meta: '2025.12.15 · 深圳',
      },
    ],
    users: USERS.map((u) => ({ ...u })),
    recommendations: recommendationIds,
    meetups: MEETUPS.map((m) => ({ ...m })),
    contacts: CONTACTS.map((c) => ({ ...c })),
    memos: [],
    followUps: FOLLOWUPS.map((f) => ({ ...f })),
    quota: {
      used: CURRENT_USER.quotaUsed ?? 2,
      total: CURRENT_USER.quotaTotal ?? 5,
      resetAt: '次日 00:00',
    },
    meetingPoints: MEETING_POINTS.map((p) => ({ ...p })),
    scanResults: [
      { type: 'card', route: '/card/u5', label: '名片扫码' },
      { type: 'activity', route: '/activity/switch', label: '活动码' },
      { type: 'meetup', route: '/meetup/m1/find', label: '相认码' },
      { type: 'invalid', route: '/scan?type=invalid', label: '无效码' },
      { type: 'expired', route: '/scan?type=expired', label: '过期码' },
    ],
    favorites: [],
    starredContactIds: ['fig_c4'],
    profileDraft: null,
    aiMatchReasons: {},
  }
}
