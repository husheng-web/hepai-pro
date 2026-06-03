import { mockAdapter } from './mockAdapter'
import type { ServiceDeps } from './types'

let subscribed = false

export function createNotificationService(_deps: ServiceDeps) {
  return {
    async mockSubscribe() {
      return mockAdapter(
        () => {
          subscribed = true
          return { subscribed: true }
        },
        undefined,
        {
          http: {
            method: 'POST',
            path: '/notifications/subscribe',
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async getSubscribeStatus() {
      return mockAdapter(
        () => ({ subscribed }),
        undefined,
        {
          fallback: { subscribed: false },
          http: {
            method: 'GET',
            path: '/notifications/subscribe-status',
            token: true,
          },
        },
      )
    },

    async mockSendNotification(payload: { title: string; body?: string }) {
      return mockAdapter(
        () => ({
          sent: true,
          payload,
          at: Date.now(),
        }),
        undefined,
        {
          http: {
            method: 'POST',
            path: '/notifications/send',
            body: payload,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async mockRejectSubscribe() {
      return mockAdapter(
        () => {
          subscribed = false
          return { subscribed: false }
        },
        undefined,
        {
          http: {
            method: 'DELETE',
            path: '/notifications/subscribe',
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },
  }
}

export type NotificationService = ReturnType<typeof createNotificationService>
