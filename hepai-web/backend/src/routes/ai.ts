import { Router } from 'express'
import {
  FALLBACK_ICEBREAKERS,
  FALLBACK_MATCH_REASON,
  FALLBACK_PROFILE,
  icebreakerRequestSchema,
  matchReasonRequestSchema,
  parseProfileRequestSchema,
} from '../schemas/aiSchemas.js'
import {
  generateIcebreakers,
  generateMatchReason,
  generateProfileParse,
} from '../services/llmService.js'

const router = Router()

router.post('/icebreakers', async (req, res) => {
  try {
    const parsed = icebreakerRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.json({ success: true, data: { ...FALLBACK_ICEBREAKERS }, fallback: true })
    }

    const { data, fallback } = await generateIcebreakers(parsed.data)
    return res.json({ success: true, data, fallback })
  } catch {
    return res.json({ success: true, data: { ...FALLBACK_ICEBREAKERS }, fallback: true })
  }
})

router.post('/parse-profile', async (req, res) => {
  try {
    const parsed = parseProfileRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: 'text 不能为空' })
    }

    const { data, fallback } = await generateProfileParse(parsed.data)
    return res.json({ success: true, data, fallback })
  } catch {
    return res.json({ success: true, data: { ...FALLBACK_PROFILE }, fallback: true })
  }
})

router.post('/match-reason', async (req, res) => {
  try {
    const parsed = matchReasonRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.json({ success: true, data: { ...FALLBACK_MATCH_REASON }, fallback: true })
    }

    const { data, fallback } = await generateMatchReason(parsed.data)
    return res.json({ success: true, data, fallback })
  } catch {
    return res.json({ success: true, data: { ...FALLBACK_MATCH_REASON }, fallback: true })
  }
})

export default router
