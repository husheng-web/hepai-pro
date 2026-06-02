function envBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === '') return defaultValue
  return value !== 'false'
}

export const apiConfig = {
  mockMode: envBool(import.meta.env.VITE_MOCK_MODE, true),
  cloudbaseEnabled: envBool(import.meta.env.VITE_CLOUDBASE_ENABLED, false),
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1',
  mockFallback: envBool(import.meta.env.VITE_MOCK_FALLBACK, true),
} as const

export const aiConfig = {
  aiApiBaseUrl: import.meta.env.VITE_AI_API_BASE_URL ?? '',
} as const
