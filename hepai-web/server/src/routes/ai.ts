import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import {
  enhanceMatchReason,
  getIcebreakers,
  getState,
  parseProfile,
} from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.post('/profile/parse', (req, res) => {
  return sendOk(res, parseProfile(req.body ?? {}))
})

router.post('/icebreakers', (req, res) => {
  const userId = (req.body?.userId as string) ?? ''
  return sendOk(res, getIcebreakers(userId))
})

router.post('/match-reason', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const body = (req.body ?? {}) as {
      userId?: string
      currentUser?: Record<string, unknown>
      targetUser?: Record<string, unknown>
      activityContext?: { name?: string; scene?: string }
    }
    return sendOk(res, enhanceMatchReason(state, body))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
