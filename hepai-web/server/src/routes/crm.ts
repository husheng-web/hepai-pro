import { Router } from 'express'
import type { ContactStatus } from '../data/types.js'
import { authMiddleware } from '../utils/auth.js'
import {
  getContactsByTab,
  getState,
  updateContactStatus,
} from '../utils/state.js'
import * as crmRepo from '../repositories/crmRepo.js'
import { sendFail, sendOk } from '../utils/response.js'

const router = Router()
router.use(authMiddleware)

router.get('/contacts', async (req, res) => {
  try {
    const tab = (req.query.tab as string) || 'all'
    const state = await getState(req.token!)
    return sendOk(res, getContactsByTab(state, tab))
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/contacts/:id', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const contact = state.contacts.find(
      (c) => c.id === req.params.id || c.userId === req.params.id,
    )
    if (!contact) return sendFail(res, '联系人不存在', 'NOT_FOUND', 404)
    return sendOk(res, contact)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.patch('/contacts/:id/status', async (req, res) => {
  try {
    const status = req.body?.status as ContactStatus
    const contact = await updateContactStatus(req.token!, req.params.id, status)
    return sendOk(res, contact)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/contacts/:id/mark-progressing', async (req, res) => {
  try {
    const contact = await updateContactStatus(req.token!, req.params.id, 'progressing')
    return sendOk(res, contact)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败', 'NOT_FOUND', 404)
  }
})

router.post('/contacts/:id/mark-deal-closed', async (req, res) => {
  try {
    const contact = await updateContactStatus(req.token!, req.params.id, 'deal_closed')
    return sendOk(res, contact)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败', 'NOT_FOUND', 404)
  }
})

router.post('/contacts/:id/mark-no-need', async (req, res) => {
  try {
    const contact = await updateContactStatus(req.token!, req.params.id, 'no_need')
    return sendOk(res, contact)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败', 'NOT_FOUND', 404)
  }
})

router.post('/contacts/:id/follow-ups', async (req, res) => {
  try {
    const state = await getState(req.token!)
    const followUp = await crmRepo.createFollowUp(state.currentUser.id, req.params.id, {
      action: req.body?.action ?? '',
      dueAt: req.body?.dueAt ?? '',
    })
    return sendOk(res, followUp)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.get('/follow-ups', async (req, res) => {
  try {
    const state = await getState(req.token!)
    return sendOk(res, state.followUps)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.patch('/follow-ups/:id', async (req, res) => {
  try {
    const fu = await crmRepo.updateFollowUp(req.params.id, req.body)
    if (!fu) return sendFail(res, '跟进不存在', 'NOT_FOUND', 404)
    return sendOk(res, fu)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

router.post('/follow-ups/:id/done', async (req, res) => {
  try {
    const fu = await crmRepo.markFollowUpDone(req.params.id)
    if (!fu) return sendFail(res, '跟进不存在', 'NOT_FOUND', 404)
    return sendOk(res, fu)
  } catch (e) {
    return sendFail(res, e instanceof Error ? e.message : '操作失败')
  }
})

export default router
