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

export const aiConfig = {
  aiApiBaseUrl: '',
} as const
