import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { appReducer } from './appReducer'
import type { AppAction, AppState } from './appTypes'
import { buildInitialState } from './initialState'
import { loadState, saveState, resetToSeed } from './persistence'
import { HydrateOnBoot } from '../hooks/useHydrateApp'

interface AppStoreContextValue {
  state: AppState
  dispatch: Dispatch<AppAction>
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, () => loadState() ?? buildInitialState())

  useEffect(() => {
    saveState(state)
  }, [state])

  return (
    <AppStoreContext.Provider value={{ state, dispatch }}>
      <HydrateOnBoot />
      {children}
    </AppStoreContext.Provider>
  )
}

export function useAppStore(): AppState {
  const ctx = useContext(AppStoreContext)
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider')
  return ctx.state
}

export function useAppDispatch(): Dispatch<AppAction> {
  const ctx = useContext(AppStoreContext)
  if (!ctx) throw new Error('useAppDispatch must be used within AppStoreProvider')
  return ctx.dispatch
}

export function useAppStoreApi() {
  const ctx = useContext(AppStoreContext)
  if (!ctx) throw new Error('useAppStoreApi must be used within AppStoreProvider')
  return ctx
}

export function resetMockData(): AppState {
  const seed = resetToSeed()
  return seed
}

export function useResetMockData() {
  const dispatch = useAppDispatch()
  return useCallback(() => {
    const seed = resetToSeed()
    dispatch({ type: 'HYDRATE', payload: seed })
    return seed
  }, [dispatch])
}
