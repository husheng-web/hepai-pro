import { useCallback, useMemo, useRef } from 'react'
import type { ProfileConfirmPayload, ProfileDraft } from '../store/appTypes'
import {
  createActivityService,
  createAiService,
  createAuthService,
  createCrmService,
  createMatchService,
  createMeetupService,
  createNotificationService,
  createScanService,
} from '../services'
import { apiConfig } from '../services/config'
import { clearAuthToken } from '../services/httpClient'
import { createRefreshService } from '../services/serverSync'
import { useAppStoreApi } from '../store/appStore'

export function useAppActions() {
  const { state, dispatch } = useAppStoreApi()
  const stateRef = useRef(state)
  stateRef.current = state

  const refreshRef = useRef<ReturnType<typeof createRefreshService> | null>(null)

  const depsWithRefresh = useMemo(
    () => ({
      getState: () => stateRef.current,
      dispatch,
      triggerRefresh: async (
        kind: Parameters<ReturnType<typeof createRefreshService>['trigger']>[0],
        ctx?: { meetupId?: string },
      ) => {
        await refreshRef.current?.trigger(kind, ctx)
      },
    }),
    [dispatch],
  )

  const auth = useMemo(() => createAuthService(depsWithRefresh), [depsWithRefresh])
  const match = useMemo(() => createMatchService(depsWithRefresh), [depsWithRefresh])
  const meetup = useMemo(() => createMeetupService(depsWithRefresh), [depsWithRefresh])
  const crm = useMemo(() => createCrmService(depsWithRefresh), [depsWithRefresh])
  const activity = useMemo(() => createActivityService(depsWithRefresh), [depsWithRefresh])
  const scan = useMemo(() => createScanService(depsWithRefresh), [depsWithRefresh])
  const ai = useMemo(() => createAiService(depsWithRefresh), [depsWithRefresh])
  const notification = useMemo(() => createNotificationService(depsWithRefresh), [depsWithRefresh])

  refreshRef.current = createRefreshService(depsWithRefresh, {
    getCurrentUser: (o) => auth.getCurrentUser(o),
    getActivities: (o) => activity.getActivities(o),
    getCurrentActivity: (o) => activity.getCurrentActivity(o),
    getRecommendations: (o) => match.getRecommendations(o),
    getMeetupInbox: (o) => meetup.getMeetupInbox(o),
    getMeetupDetail: (id, o) => meetup.getMeetupDetail(id, o),
    getContacts: (tab, o) => crm.getContacts(tab, o),
    getFollowUps: (o) => crm.getFollowUps(o),
    getQuota: (o) => match.getQuota(o),
    getMeetingPoints: (o) => meetup.getMeetingPoints(o),
  })

  const setProfileDraft = useCallback(
    (draft: ProfileDraft) => {
      dispatch({ type: 'SET_PROFILE_DRAFT', payload: draft })
    },
    [dispatch],
  )

  const parseProfile = useCallback(
    (payload: { text: string; activityContext: { name: string; scene: string } }) =>
      ai.parseProfile(payload),
    [ai],
  )

  const hydrateApp = useCallback(async () => {
    if (apiConfig.mockMode) return
    try {
      console.log('[hydrate] start')
      console.log('[hydrate] currentUserId', stateRef.current.currentUser?.id || '')
      await refreshRef.current?.hydrateApp()
      console.log('[hydrate] recommendations count', stateRef.current.recommendations?.length || 0)
      console.log('[hydrate] done')
    } catch (e) {
      const msg = e instanceof Error ? e.message : '同步失败'
      if (msg.includes('401') || msg.includes('AUTH') || msg.includes('未登录')) {
        clearAuthToken()
      }
      throw e
    }
  }, [])

  return {
    hydrateApp,
    login: auth.login,
    joinActivity: auth.joinActivity,
    completeOnboarding: auth.completeOnboarding,
    confirmProfile: (payload?: ProfileConfirmPayload) => auth.confirmProfile(payload),
    parseProfile,
    setProfileDraft,
    getCurrentUser: auth.getCurrentUser,
    updateProfile: auth.updateProfile,
    logout: auth.logout,
    resetMockSession: auth.resetMockSession,
    getRecommendations: match.getRecommendations,
    getUserDetail: match.getUserDetail,
    favoriteUser: match.favoriteUser,
    unfavoriteUser: match.unfavoriteUser,
    exchangeCard: match.exchangeCard,
    getIcebreakers: match.getIcebreakers,
    generateIcebreakers: ai.generateIcebreakers,
    getQuota: match.getQuota,
    canCreateMeetup: match.canCreateMeetup,
    createMeetupCard: meetup.createMeetupCard,
    getMeetupInbox: meetup.getMeetupInbox,
    getMeetupDetail: meetup.getMeetupDetail,
    acceptMeetup: meetup.acceptMeetup,
    rejectMeetup: meetup.rejectMeetup,
    rescheduleMeetup: meetup.rescheduleMeetup,
    startFinding: meetup.startFinding,
    confirmArrived: meetup.confirmArrived,
    confirmMet: meetup.confirmMet,
    markMissed: meetup.markMissed,
    cancelMeetup: meetup.cancelMeetup,
    setOpeningTopic: meetup.setOpeningTopic,
    getRecognitionCode: meetup.getRecognitionCode,
    getMeetingPoints: meetup.getMeetingPoints,
    getContacts: crm.getContacts,
    getContactDetail: crm.getContactDetail,
    saveMemo: crm.saveMemo,
    getFollowUps: crm.getFollowUps,
    updateFollowUp: crm.updateFollowUp,
    markFollowUpDone: crm.markFollowUpDone,
    updateContactStatus: crm.updateContactStatus,
    markProgressing: crm.markProgressing,
    markDealClosed: crm.markDealClosed,
    markNoNeed: crm.markNoNeed,
    createFollowUp: crm.createFollowUp,
    getActivities: activity.getActivities,
    getCurrentActivity: activity.getCurrentActivity,
    switchActivity: activity.switchActivity,
    getActivityDetail: activity.getActivityDetail,
    resolveScanResult: scan.resolveScanResult,
    handleCardScan: scan.handleCardScan,
    handleActivityScan: scan.handleActivityScan,
    handleMeetupScan: scan.handleMeetupScan,
    handleInvalidScan: scan.handleInvalidScan,
    handleExpiredScan: scan.handleExpiredScan,
    mockParseProfile: ai.mockParseProfile,
    enhanceMatchReason: ai.enhanceMatchReason,
    mockSubscribe: notification.mockSubscribe,
    getSubscribeStatus: notification.getSubscribeStatus,
    mockSendNotification: notification.mockSendNotification,
    mockRejectSubscribe: notification.mockRejectSubscribe,
  }
}

export type AppActions = ReturnType<typeof useAppActions>
