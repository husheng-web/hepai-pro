/**
 * 编译期常量（由 config/index.ts defineConstants 注入，勿用 process.env）。
 */

declare const TARO_APP_MOCK_MODE: boolean
declare const TARO_APP_CLOUDBASE_ENABLED: boolean
declare const TARO_APP_CLOUDBASE_ENV_ID: string
declare const TARO_APP_MOCK_FALLBACK: boolean

export const buildConstants = {
  mockMode: TARO_APP_MOCK_MODE,
  cloudbaseEnabled: TARO_APP_CLOUDBASE_ENABLED,
  cloudbaseEnvId: TARO_APP_CLOUDBASE_ENV_ID,
  mockFallback: TARO_APP_MOCK_FALLBACK,
} as const
