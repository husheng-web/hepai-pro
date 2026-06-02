import { useCallback, useEffect, useRef, useState } from 'react'
import { apiConfig } from '../services/config'
import { getAuthToken } from '../services/httpClient'
import { useAppActions } from './useAppActions'

export function useHydrateApp() {
  const { hydrateApp } = useAppActions()
  const [isHydrating, setIsHydrating] = useState(false)
  const [hydrateError, setHydrateError] = useState<string | null>(null)

  const runHydrate = useCallback(async () => {
    setIsHydrating(true)
    setHydrateError(null)
    try {
      await hydrateApp()
    } catch (e) {
      setHydrateError(e instanceof Error ? e.message : '同步失败')
      throw e
    } finally {
      setIsHydrating(false)
    }
  }, [hydrateApp])

  return { hydrateApp: runHydrate, isHydrating, hydrateError }
}

export function HydrateOnBoot() {
  const { hydrateApp } = useHydrateApp()
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current || apiConfig.mockMode || !getAuthToken()) return
    ran.current = true
    void hydrateApp().catch(() => {})
  }, [hydrateApp])

  return null
}
