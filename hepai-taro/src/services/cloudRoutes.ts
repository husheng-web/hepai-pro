import type { HttpRequestOptions } from './types'

export type CloudCall = {
  name: string
  action: string
  payload?: unknown
}

type RouteMatcher = {
  method: string
  pattern: RegExp
  resolve: (match: RegExpMatchArray, http: HttpRequestOptions) => CloudCall
}

function pathOnly(path: string): string {
  return path.split('?')[0]
}

function queryTab(path: string): string | undefined {
  const q = path.includes('?') ? path.split('?')[1] : ''
  const params = new URLSearchParams(q)
  return params.get('tab') ?? undefined
}

const ROUTES: RouteMatcher[] = [
  {
    method: 'POST',
    pattern: /^\/auth\/wechat-login$/,
    resolve: (_m, http) => ({ name: 'auth', action: 'login', payload: http.body }),
  },
  {
    method: 'GET',
    pattern: /^\/auth\/me$/,
    resolve: () => ({ name: 'auth', action: 'getCurrentUser' }),
  },
  {
    method: 'PATCH',
    pattern: /^\/auth\/profile$/,
    resolve: (_m, http) => ({ name: 'auth', action: 'updateProfile', payload: http.body }),
  },
  {
    method: 'POST',
    pattern: /^\/auth\/join-activity$/,
    resolve: (_m, http) => ({ name: 'auth', action: 'joinActivity', payload: http.body }),
  },
  {
    method: 'POST',
    pattern: /^\/auth\/onboarding$/,
    resolve: (_m, http) => ({ name: 'auth', action: 'completeOnboarding', payload: http.body }),
  },
  {
    method: 'POST',
    pattern: /^\/auth\/profile\/confirm$/,
    resolve: (_m, http) => ({ name: 'auth', action: 'confirmProfile', payload: http.body }),
  },
  {
    method: 'GET',
    pattern: /^\/activities$/,
    resolve: () => ({ name: 'activity', action: 'getActivities' }),
  },
  {
    method: 'GET',
    pattern: /^\/activities\/current$/,
    resolve: () => ({ name: 'activity', action: 'getCurrentActivity' }),
  },
  {
    method: 'POST',
    pattern: /^\/activities\/switch$/,
    resolve: (_m, http) => ({
      name: 'activity',
      action: 'switchCurrentActivity',
      payload: http.body,
    }),
  },
  {
    method: 'GET',
    pattern: /^\/activities\/([^/]+)$/,
    resolve: (m) => ({ name: 'activity', action: 'getActivityDetail', payload: { activityId: m[1] } }),
  },
  {
    method: 'GET',
    pattern: /^\/matches\/recommendations$/,
    resolve: () => ({ name: 'match', action: 'getRecommendations' }),
  },
  {
    method: 'GET',
    pattern: /^\/matches\/users\/([^/]+)$/,
    resolve: (m) => ({ name: 'match', action: 'getUserDetail', payload: { userId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/matches\/users\/([^/]+)\/favorite$/,
    resolve: (m) => ({ name: 'match', action: 'favoriteUser', payload: { userId: m[1] } }),
  },
  {
    method: 'DELETE',
    pattern: /^\/matches\/users\/([^/]+)\/favorite$/,
    resolve: (m) => ({ name: 'match', action: 'unfavoriteUser', payload: { userId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/matches\/users\/([^/]+)\/exchange-card$/,
    resolve: (m) => ({ name: 'match', action: 'exchangeCard', payload: { userId: m[1] } }),
  },
  {
    method: 'GET',
    pattern: /^\/matches\/quota$/,
    resolve: () => ({ name: 'match', action: 'getQuota' }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups$/,
    resolve: (_m, http) => ({ name: 'meetup', action: 'createMeetupCard', payload: http.body }),
  },
  {
    method: 'GET',
    pattern: /^\/meetups\/inbox$/,
    resolve: () => ({ name: 'meetup', action: 'getMeetupInbox' }),
  },
  {
    method: 'GET',
    pattern: /^\/meetups\/meeting-points$/,
    resolve: () => ({ name: 'meetup', action: 'getMeetingPoints' }),
  },
  {
    method: 'GET',
    pattern: /^\/meetups\/([^/]+)\/recognition-code$/,
    resolve: (m) => ({
      name: 'meetup',
      action: 'getRecognitionCode',
      payload: { meetupId: m[1] },
    }),
  },
  {
    method: 'GET',
    pattern: /^\/meetups\/([^/]+)$/,
    resolve: (m) => ({ name: 'meetup', action: 'getMeetupDetail', payload: { meetupId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups\/([^/]+)\/respond$/,
    resolve: (m, http) => ({
      name: 'meetup',
      action: 'respondMeetup',
      payload: { meetupId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups\/([^/]+)\/reschedule$/,
    resolve: (m, http) => ({
      name: 'meetup',
      action: 'rescheduleMeetup',
      payload: { meetupId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups\/([^/]+)\/finding\/start$/,
    resolve: (m) => ({ name: 'meetup', action: 'startFinding', payload: { meetupId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups\/([^/]+)\/met$/,
    resolve: (m) => ({ name: 'meetup', action: 'confirmMet', payload: { meetupId: m[1] } }),
  },
  {
    method: 'PATCH',
    pattern: /^\/meetups\/([^/]+)\/status$/,
    resolve: (m, http) => {
      const body = http.body as { status?: string; reason?: string }
      if (body?.status === 'missed') {
        return { name: 'meetup', action: 'markMissed', payload: { meetupId: m[1] } }
      }
      if (body?.status === 'cancelled') {
        return {
          name: 'meetup',
          action: 'cancelMeetup',
          payload: { meetupId: m[1], reason: body.reason },
        }
      }
      return { name: 'meetup', action: 'confirmMet', payload: { meetupId: m[1] } }
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/meetups\/([^/]+)\/opening-topic$/,
    resolve: (m, http) => ({
      name: 'meetup',
      action: 'setOpeningTopic',
      payload: { meetupId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/meetups\/([^/]+)\/memo$/,
    resolve: (m, http) => ({
      name: 'crm',
      action: 'saveMemo',
      payload: { meetupId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'GET',
    pattern: /^\/crm\/contacts$/,
    resolve: (_m, http) => ({
      name: 'crm',
      action: 'getContacts',
      payload: { tab: queryTab(http.path) ?? 'all' },
    }),
  },
  {
    method: 'GET',
    pattern: /^\/crm\/contacts\/([^/]+)$/,
    resolve: (m) => ({ name: 'crm', action: 'getContactDetail', payload: { contactId: m[1] } }),
  },
  {
    method: 'GET',
    pattern: /^\/crm\/follow-ups$/,
    resolve: () => ({ name: 'crm', action: 'getFollowUps' }),
  },
  {
    method: 'PATCH',
    pattern: /^\/crm\/follow-ups\/([^/]+)$/,
    resolve: (m, http) => ({
      name: 'crm',
      action: 'updateFollowUp',
      payload: { followUpId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/crm\/follow-ups\/([^/]+)\/done$/,
    resolve: (m) => ({ name: 'crm', action: 'markFollowUpDone', payload: { followUpId: m[1] } }),
  },
  {
    method: 'PATCH',
    pattern: /^\/crm\/contacts\/([^/]+)\/status$/,
    resolve: (m, http) => ({
      name: 'crm',
      action: 'updateContactStatus',
      payload: { contactId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/crm\/contacts\/([^/]+)\/mark-progressing$/,
    resolve: (m) => ({ name: 'crm', action: 'markProgressing', payload: { contactId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/crm\/contacts\/([^/]+)\/mark-deal-closed$/,
    resolve: (m) => ({ name: 'crm', action: 'markDealClosed', payload: { contactId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/crm\/contacts\/([^/]+)\/mark-no-need$/,
    resolve: (m) => ({ name: 'crm', action: 'markNoNeed', payload: { contactId: m[1] } }),
  },
  {
    method: 'POST',
    pattern: /^\/crm\/contacts\/([^/]+)\/follow-ups$/,
    resolve: (m, http) => ({
      name: 'crm',
      action: 'createFollowUp',
      payload: { contactId: m[1], ...(http.body as object) },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/scan\/resolve$/,
    resolve: (_m, http) => ({
      name: 'scan',
      action: 'resolveScanResult',
      payload: http.body,
    }),
  },
  {
    method: 'POST',
    pattern: /^\/scan\/decode$/,
    resolve: (_m, http) => ({
      name: 'scan',
      action: 'resolveScanResult',
      payload: http.body,
    }),
  },
  {
    method: 'GET',
    pattern: /^\/notifications\/subscribe-status$/,
    resolve: () => ({ name: 'notification', action: 'getSubscribeStatus' }),
  },
  {
    method: 'POST',
    pattern: /^\/notifications\/subscribe$/,
    resolve: (_m, http) => ({
      name: 'notification',
      action: 'updateSubscribeStatus',
      payload: { subscribed: true, ...(http.body as object) },
    }),
  },
  {
    method: 'DELETE',
    pattern: /^\/notifications\/subscribe$/,
    resolve: () => ({
      name: 'notification',
      action: 'updateSubscribeStatus',
      payload: { subscribed: false },
    }),
  },
  {
    method: 'POST',
    pattern: /^\/notifications\/send$/,
    resolve: (_m, http) => ({
      name: 'notification',
      action: 'createNotification',
      payload: http.body,
    }),
  },
  {
    method: 'POST',
    pattern: /^\/ai\/profile\/parse$/,
    resolve: (_m, http) => ({ name: 'ai', action: 'parseProfile', payload: http.body }),
  },
  {
    method: 'POST',
    pattern: /^\/ai\/match-reason$/,
    resolve: (_m, http) => ({ name: 'ai', action: 'enhanceMatchReason', payload: http.body }),
  },
  {
    method: 'POST',
    pattern: /^\/ai\/icebreakers$/,
    resolve: (_m, http) => ({
      name: 'ai',
      action: 'generateIcebreakers',
      payload: http.body,
    }),
  },
]

/** Resolve HTTP contract path to CloudBase callFunction(name, { action, payload }). */
export function resolveCloudRoute(http: HttpRequestOptions): CloudCall | null {
  const p = pathOnly(http.path)
  for (const route of ROUTES) {
    if (route.method !== http.method) continue
    const match = p.match(route.pattern)
    if (match) return route.resolve(match, http)
  }
  return null
}
