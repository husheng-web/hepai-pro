import { Router } from 'express'
import { authMiddleware } from '../utils/auth.js'
import {
  createMeetupCard,
  enrichMeetup,
  getMeetup,
  getMeetupInbox,
  getState,
  respondMeetup,
  rescheduleMeetup,
  saveMemo,
  updateMeetupStatus,
} from '../utils/state.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.post('/', async (req, res) => {
  try {
    const { peerUserId, time, pointId, point } = req.body as {
      peerUserId: string
      time: string
      pointId: string
      point: string
    }
    if (!peerUserId || !time || !pointId) {
      return sendFail(res, '参数不完整', 'VALIDATION_ERROR')
    }
    const meetup = await createMeetupCard(req.token!, peerUserId, { time, pointId, point })
    return sendOk(res, meetup)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/inbox', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, getMeetupInbox(state))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/meeting-points', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, state.meetingPoints)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/:meetupId/memo', async (req, res) => {
  try {
    const result = await saveMemo(req.token!, req.params.meetupId, req.body)
    const state = await getState(req.token!)
    const meetup = enrichMeetup(state, result.meetup)
    return sendOk(res, { meetup, contactId: result.contactId })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/:id/recognition-code', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const meetup = getMeetup(state, req.params.id)
    if (!meetup) return sendFail(res, '约见不存在', 'NOT_FOUND', 404)
    return sendOk(res, { meetupId: meetup.id, code: meetup.code })
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/:id/respond', async (req, res) => {
  try {
    const action = req.body?.action as 'accept' | 'reject'
    if (action !== 'accept' && action !== 'reject') {
      return sendFail(res, 'action 无效', 'VALIDATION_ERROR')
    }
    const meetup = await respondMeetup(req.token!, req.params.id, action)
    const state = await getState(req.token!)
    return sendOk(res, enrichMeetup(state, meetup))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/:id/reschedule', async (req, res) => {
  try {
    const meetup = await rescheduleMeetup(req.token!, req.params.id, req.body)
    const state = await getState(req.token!)
    return sendOk(res, enrichMeetup(state, meetup))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.patch('/:id/status', async (req, res) => {
  try {
    const { status, reason } = req.body as { status: string; reason?: string }
    const meetup = await updateMeetupStatus(req.token!, req.params.id, status, reason)
    const state = await getState(req.token!)
    return sendOk(res, enrichMeetup(state, meetup))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/:id', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const meetup = getMeetup(state, req.params.id)
    if (!meetup) return sendFail(res, '约见不存在', 'NOT_FOUND', 404)
    return sendOk(res, enrichMeetup(state, meetup))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
