import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import { getState, resolveScan } from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.post('/resolve', async (req, res) => {
  try {
    const type = (req.body?.type as string) ?? ''
    const state = await getState(req.token!)
    return sendOk(res, resolveScan(state, type))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/decode', async (req, res) => {
  try {
    const type = (req.body?.type as string) ?? ''
    const state = await getState(req.token!)
    return sendOk(res, resolveScan(state, type))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
