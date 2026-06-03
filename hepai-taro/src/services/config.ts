function envBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === '') return defaultValue
  return value !== 'false'
}

export const apiConfig = {
  mockMode: envBool(process.env.TARO_APP_MOCK_MODE, true),
  cloudbaseEnabled: envBool(process.env.TARO_APP_CLOUDBASE_ENABLED, false),
  apiBaseUrl: 'http://localhost:3000/api/v1',
  mockFallback: true,
} as const

export const aiConfig = {
  aiApiBaseUrl: '',
} as const
