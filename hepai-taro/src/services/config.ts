/**
 * 小程序运行时配置（勿使用 process.env — 微信环境无 Node process）。
 * 编译期覆盖：在 config/dev.ts、config/prod.ts 的 defineConstants 中扩展。
 */
export const apiConfig = {
  mockMode: true,
  cloudbaseEnabled: false,
  apiBaseUrl: 'http://localhost:3000/api/v1',
  mockFallback: true,
} as const

export const aiConfig = {
  aiApiBaseUrl: '',
} as const
