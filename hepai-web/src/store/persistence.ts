import type { AppState } from './appTypes'
import { STATE_VERSION, buildInitialState } from './initialState'

export const STORAGE_KEY = 'hepai-app-state-v1'
export const ACCESS_TOKEN_KEY = 'hepai-access-token'
export const INBOX_UI_SESSION_KEY = 'hepai-inbox-ui'

/** 清除演示相关的 localStorage / sessionStorage（不含业务代码） */
export function clearAllDemoStorage(): void {
  clearPersistedState()
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    sessionStorage.removeItem(INBOX_UI_SESSION_KEY)
  } catch {
    // ignore quota / private mode
  }
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AppState
    if (parsed.version !== STATE_VERSION) return null
    if (parsed.profileDraft === undefined) {
      parsed.profileDraft = null
    }
    if (parsed.aiMatchReasons === undefined) {
      parsed.aiMatchReasons = {}
    }
    return parsed
  } catch {
    return null
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore quota errors
  }
}

export function clearPersistedState(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function resetToSeed(): AppState {
  clearAllDemoStorage()
  return buildInitialState()
}
