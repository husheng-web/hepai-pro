/**
 * 小程序运行时配置（勿使用 process.env — 微信环境无 Node process）。
 * 编译期覆盖：config/index.ts、config/dev.ts、config/prod.ts 的 defineConstants。
 */
import { buildConstants } from './buildConstants'

export const apiConfig = {
  mockMode: buildConstants.mockMode,
  cloudbaseEnabled: buildConstants.cloudbaseEnabled,
  cloudbaseEnvId: buildConstants.cloudbaseEnvId,
  mockFallback: buildConstants.mockFallback,
  apiBaseUrl: 'http://localhost:3000/api/v1',
} as const

/** cloudbaseEnabled=true 且 mockMode=false：必须走真实 CloudBase，禁止本地伪成功 */
export function isStrictCloudMode(): boolean {
  return apiConfig.cloudbaseEnabled && !apiConfig.mockMode
}

/** 仅非严格云模式且编译期允许时，写操作可回退本地 reducer */
export function canUseDemoFallback(): boolean {
  return !isStrictCloudMode() && apiConfig.mockFallback
}

export const aiConfig = {
  aiApiBaseUrl: '',
} as const
