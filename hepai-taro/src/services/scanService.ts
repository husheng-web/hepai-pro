import Taro from '@tarojs/taro'
import { resolveScanResult } from '../store/selectors'
import { mockAdapter } from './mockAdapter'
import type { ServiceDeps } from './types'

export interface ParsedScanResult {
  ok: boolean
  type: 'user_card' | 'activity_invite' | 'meetup_recognition' | 'invalid'
  targetId?: string
  title?: string
  message?: string
  route?: string
  error?: string
}

const SCAN_ROUTES = {
  userCard: '/packageCrm/pages/card-detail/index',
  activity: '/pages/activity-switch/index',
  meetupDetail: '/packageMeetup/pages/meetup-detail/index',
  findMode: '/packageMeetup/pages/find-mode/index',
} as const

/**
 * Parse a raw QR code string into a structured scan result.
 * Supports hepai:// URI scheme and JSON payloads.
 */
export function parseScanResult(raw: string): ParsedScanResult {
  const text = (raw ?? '').trim()
  if (!text) {
    return { ok: false, type: 'invalid', error: '未识别到二维码内容' }
  }

  // hepai:// URI scheme
  const uriMatch = text.match(/^hepai:\/\/(user|activity|meetup)\/([a-zA-Z0-9_-]+)\/?/)
  if (uriMatch) {
    const [, kind, id] = uriMatch
    if (kind === 'user') {
      return { ok: true, type: 'user_card', targetId: id, title: '用户名片码' }
    }
    if (kind === 'activity') {
      return { ok: true, type: 'activity_invite', targetId: id, title: '活动邀请码' }
    }
    if (kind === 'meetup') {
      return { ok: true, type: 'meetup_recognition', targetId: id, title: '约见相认码' }
    }
  }

  // JSON payload
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object') {
      if (parsed.type === 'user_card' && parsed.userId) {
        return { ok: true, type: 'user_card', targetId: parsed.userId, title: '用户名片码' }
      }
      if (parsed.type === 'activity_invite' && parsed.activityId) {
        return {
          ok: true,
          type: 'activity_invite',
          targetId: parsed.activityId,
          title: '活动邀请码',
          message: parsed.inviteCode,
        }
      }
      if (parsed.type === 'meetup_recognition' && parsed.meetupId) {
        return {
          ok: true,
          type: 'meetup_recognition',
          targetId: parsed.meetupId,
          title: '约见相认码',
          message: parsed.code,
        }
      }
    }
  } catch {
    // not JSON, fall through
  }

  return { ok: false, type: 'invalid', error: '无法识别该二维码' }
}

/** Mock scan results for dev testing */
export function mockScanResult(type: ParsedScanResult['type']): ParsedScanResult {
  switch (type) {
    case 'user_card':
      return { ok: true, type: 'user_card', targetId: 'u1', title: '用户名片码' }
    case 'activity_invite':
      return { ok: true, type: 'activity_invite', targetId: 'act1', title: '活动邀请码', message: 'IXDC2026' }
    case 'meetup_recognition':
      return { ok: true, type: 'meetup_recognition', targetId: 'm1', title: '约见相认码', message: 'A-27' }
    case 'invalid':
    default:
      return { ok: false, type: 'invalid', error: '无法识别该二维码（模拟）' }
  }
}

/** Resolve the navigation route for a parsed scan result */
export function getScanRoute(parsed: ParsedScanResult): string {
  switch (parsed.type) {
    case 'user_card':
      return `${SCAN_ROUTES.userCard}?id=${parsed.targetId}`
    case 'activity_invite': {
      const code = parsed.message ?? ''
      return `${SCAN_ROUTES.activity}?activityId=${parsed.targetId}${code ? `&inviteCode=${code}` : ''}`
    }
    case 'meetup_recognition':
      return `${SCAN_ROUTES.meetupDetail}?id=${parsed.targetId}`
    case 'invalid':
    default:
      return '/pages/scan-result/index?type=invalid'
  }
}

/** Navigate based on scan result. Returns true if navigation happened. */
export async function navigateScanResult(parsed: ParsedScanResult): Promise<boolean> {
  if (parsed.ok) {
    const url = getScanRoute(parsed)
    try {
      await Taro.navigateTo({ url })
      return true
    } catch {
      try {
        await Taro.redirectTo({ url })
        return true
      } catch {
        return false
      }
    }
  }
  try {
    const query = parsed.error ? `?type=invalid&message=${encodeURIComponent(parsed.error)}` : '?type=invalid'
    await Taro.navigateTo({ url: `/pages/scan-result/index${query}` })
    return true
  } catch {
    return false
  }
}

export function createScanService(deps: ServiceDeps) {
  const { getState } = deps

  const resolve = (type: string) =>
    mockAdapter(
      () => {
        const result = resolveScanResult(getState(), type)
        return { type, route: result.route }
      },
      undefined,
      {
        fallback: { type, route: '/home' },
        http: {
          method: 'POST',
          path: '/scan/resolve',
          body: { type },
          token: true,
        },
        allowMockFallback: false,
      },
    )

  const decode = (type: string) =>
    mockAdapter(
      () => {
        const result = resolveScanResult(getState(), type)
        return { type, route: result.route }
      },
      undefined,
      {
        fallback: { type, route: '/home' },
        http: {
          method: 'POST',
          path: '/scan/decode',
          body: { type },
          token: true,
        },
        allowMockFallback: false,
      },
    )

  const scanQrCode = async (): Promise<ParsedScanResult | null> => {
    try {
      const res = await Taro.scanCode({})
      if (!res.result) {
        return { ok: false, type: 'invalid', error: '未识别到二维码' }
      }
      const result = res.result.trim()
      console.log('[scan] raw result:', result)
      const parsed = parseScanResult(result)
      return parsed
    } catch (e: any) {
      const msg = e?.errMsg ?? String(e)
      if (msg && /cancel/.test(msg)) {
        return null
      }
      console.error('[scan] scan error:', msg)
      return { ok: false, type: 'invalid', error: msg ?? '扫码失败' }
    }
  }

  return {
    async resolveScanResult(type: string) {
      return resolve(type)
    },

    async handleCardScan() {
      return decode('card')
    },

    async handleActivityScan() {
      return decode('activity')
    },

    async handleMeetupScan() {
      return decode('meetup')
    },

    async handleInvalidScan() {
      return mockAdapter(() => ({ type: 'invalid', route: '/pages/scan-result/index?type=invalid' }))
    },

    async handleExpiredScan() {
      return mockAdapter(() => ({ type: 'expired', route: '/pages/scan-result/index?type=expired' }))
    },

    /** Open the camera scanner and return parsed result, or null if cancelled. */
    async scanCode(): Promise<ParsedScanResult | null> {
      return scanQrCode()
    },
  }
}

export type ScanService = ReturnType<typeof createScanService>
