import { apiConfig, isStrictCloudMode } from '../services/config'
import type { AppState } from './appTypes'
import { STATE_VERSION, buildCloudShellState, buildInitialState } from './initialState'
import { clearCloudLoginSession } from '../utils/cloudAuthSession'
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
  clearCloudLoginSession()
  try {
    removeStorageItem(ACCESS_TOKEN_KEY)
    removeStorageItem(INBOX_UI_SESSION_KEY)
  } catch {
    // ignore
  }
}

/** Cloud 模式不信任 mock 时期持久化的 loggedIn / onboarding 标记 */
export function prepareLoadedState(raw: AppState | null): AppState {
  if (isStrictCloudMode()) {
    const shell = buildCloudShellState()
    if (!raw) return shell
    return {
      ...shell,
      profileDraft: raw.profileDraft ?? null,
      aiMatchReasons: raw.aiMatchReasons ?? {},
    }
  }
  const seed = buildInitialState()
  if (!raw) return seed
  if (apiConfig.mockMode) return raw
  return {
    ...raw,
    auth: {
      loggedIn: false,
      onboardingDone: false,
      profileConfirmed: false,
    },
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
