import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import { getState, switchActivity } from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.get('/', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, state.activities)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/current', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const activity = state.activities.find((a) => a.id === state.currentActivityId)
    if (!activity) return sendFail(res, '活动不存在', 'NOT_FOUND', 404)
    return sendOk(res, activity)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/switch', async (req, res) => {
  try {
    const activityId = req.body?.activityId as string
    if (!activityId) return sendFail(res, 'activityId 必填', 'VALIDATION_ERROR')
    const activity = await switchActivity(req.token!, activityId)
    return sendOk(res, activity)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/:id', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const activity = state.activities.find((a) => a.id === req.params.id)
    if (!activity) return sendFail(res, '活动不存在', 'NOT_FOUND', 404)
    return sendOk(res, activity)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
