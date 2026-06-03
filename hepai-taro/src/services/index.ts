export type {
  ApiResponse,
  ApiErrorCode,
  HttpMethod,
  HttpRequestOptions,
  ServiceDeps,
  RequestOptions,
} from './types'
export { apiConfig } from './config'
export { mockMode, baseURL, request, ok, fail, fallbackResponse, ApiError } from './request'
export { mockAdapter } from './mockAdapter'
export {
  httpRequest,
  HttpClientError,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
} from './httpClient'

export { createAuthService } from './authService'
export type { AuthService } from './authService'

export { createMatchService } from './matchService'
export type { MatchService } from './matchService'

export { createMeetupService } from './meetupService'
export type { MeetupService } from './meetupService'

export { createCrmService } from './crmService'
export type { CrmService } from './crmService'

export { createActivityService } from './activityService'
export type { ActivityService } from './activityService'

export { createScanService } from './scanService'
export type { ScanService } from './scanService'

export { createAiService } from './aiService'
export type { AiService } from './aiService'

export { createNotificationService } from './notificationService'
export type { NotificationService } from './notificationService'

export { createRefreshService, type RefreshService } from './serverSync'
export type { SyncPayload } from '../store/appTypes'
