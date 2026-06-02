import { resolveScanResult } from '../store/selectors'
import { mockAdapter } from './mockAdapter'
import type { ServiceDeps } from './types'

const SCAN_ROUTES = {
  card: '/card/u5',
  activity: '/activity/switch',
  meetup: '/meetup/m1/find',
  invalid: '/scan?type=invalid',
  expired: '/scan?type=expired',
} as const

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
      return mockAdapter(() => ({ type: 'invalid', route: SCAN_ROUTES.invalid }))
    },

    async handleExpiredScan() {
      return mockAdapter(() => ({ type: 'expired', route: SCAN_ROUTES.expired }))
    },
  }
}

export type ScanService = ReturnType<typeof createScanService>
