import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import {
  getNotificationSubscribed,
  setNotificationSubscribed,
} from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.post('/subscribe', async (_req, res) => {
  try {
    await setNotificationSubscribed(true)
    return sendOk(res, { subscribed: true })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/subscribe-status', async (_req, res) => {
  try {
    const subscribed = await getNotificationSubscribed()
    return sendOk(res, { subscribed })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/send', (req, res) => {
  return sendOk(res, {
    sent: true,
    payload: req.body,
    at: Date.now(),
  })
})

router.delete('/subscribe', async (_req, res) => {
  try {
    await setNotificationSubscribed(false)
    return sendOk(res, { subscribed: false })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
