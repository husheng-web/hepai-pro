import type { AppState } from './appTypes'
import { STATE_VERSION, buildInitialState } from './initialState'
import {
  getStorageJson,
  removeStorageItem,
  setStorageJson,
} from '../utils/storage'

export const STORAGE_KEY = 'hepai-app-state-v1'
export const ACCESS_TOKEN_KEY = 'hepai-access-token'
export const INBOX_UI_SESSION_KEY = 'hepai-inbox-ui'

export function clearAllDemoStorage(): void {
  clearPersistedState()
  try {
    removeStorageItem(ACCESS_TOKEN_KEY)
    removeStorageItem(INBOX_UI_SESSION_KEY)
  } catch {
    // ignore
  }
}

export function loadState(): AppState | null {
  try {
    const parsed = getStorageJson<AppState>(STORAGE_KEY)
    if (!parsed) return null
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
    setStorageJson(STORAGE_KEY, state)
  } catch {
    // ignore quota errors
  }
}

export function clearPersistedState(): void {
  removeStorageItem(STORAGE_KEY)
}

export function resetToSeed(): AppState {
  clearAllDemoStorage()
  return buildInitialState()
}
