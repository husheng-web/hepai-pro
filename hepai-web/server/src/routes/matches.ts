import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import {
  favoriteUser,
  getRecommendations,
  getState,
  unfavoriteUser,
} from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.get('/recommendations', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, getRecommendations(state))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/users/:userId', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const user = state.users.find((u) => u.id === req.params.userId)
    if (!user) return sendFail(res, '用户不存在', 'NOT_FOUND', 404)
    return sendOk(res, user)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/users/:userId/favorite', async (req, res) => {
  try {
    await favoriteUser(req.token!, req.params.userId)
    return sendOk(res, { userId: req.params.userId, favorited: true })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.delete('/users/:userId/favorite', async (req, res) => {
  try {
    await unfavoriteUser(req.token!, req.params.userId)
    return sendOk(res, { userId: req.params.userId, favorited: false })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/users/:userId/exchange-card', async (req, res) => {
  try {
    await favoriteUser(req.token!, req.params.userId)
    return sendOk(res, { userId: req.params.userId, exchanged: true })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/quota', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const canSend = state.quota.used < state.quota.total
    return sendOk(res, { ...state.quota, canSend })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
