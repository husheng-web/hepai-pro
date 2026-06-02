import { Router } from 'express'
import {
  completeOnboarding,
  confirmProfile,
  createSession,
  getState,
  joinActivity,
  loginState,
  logoutSession,
  patchSessionAuthAfterLogin,
  updateProfile,
} from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'
import { authMiddleware } from '../utils/auth.js'

const router = Router()

router.post('/wechat-login', async (_req, res) => {
  try {
    const { token, state } = await createSession()
    const next = loginState(state)
    patchSessionAuthAfterLogin(token, next.auth)
    return sendOk(res, {
      token,
      expiresIn: 7200,
      auth: next.auth,
      user: next.currentUser,
      loggedIn: true,
    })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '登录失败')
  }
})

router.use(authMiddleware)

router.post('/join-activity', async (req, res) => {
  try {
    const inviteCode = req.body?.inviteCode as string
    if (!inviteCode) return sendFail(res, '邀请码不能为空', 'VALIDATION_ERROR')
    const activity = await joinActivity(req.token!, inviteCode)
    return sendOk(res, activity)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/onboarding', async (req, res) => {
  try {
    const user = await completeOnboarding(req.token!, req.body)
    return sendOk(res, user)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/profile/confirm', async (req, res) => {
  try {
    const auth = await confirmProfile(req.token!)
    return sendOk(res, auth)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/me', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, {
      user: state.currentUser,
      auth: {
        loggedIn: state.auth.loggedIn,
        onboardingDone: state.auth.onboardingDone,
        profileConfirmed: state.auth.profileConfirmed,
      },
    })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.patch('/profile', async (req, res) => {
  try {
    const user = await updateProfile(req.token!, req.body)
    return sendOk(res, user)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/logout', (req, res) => {
  logoutSession(req.token!)
  return sendOk(res, { loggedIn: false })
})

export default router
