import { request } from './request'
import type { ApiResponse, RequestOptions } from './types'

const MIN_DELAY_MS = 200
const MAX_DELAY_MS = 500

function randomDelay(): number {
  return MIN_DELAY_MS + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * Simulates async API latency. All Phase 4 services default to this path.
 * Future: replace body with real request() HTTP when mockMode is false.
 */
export async function mockAdapter<T>(
  fn: () => T | Promise<T>,
  delayMs?: number,
  options?: RequestOptions,
): Promise<ApiResponse<T>> {
  const delay = delayMs ?? randomDelay()
  await sleep(delay)
  return request(fn, options)
}
