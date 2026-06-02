const {
  db,
  ok,
  fail,
  AppError,
  requireUser,
  getProfile,
  mapUser,
  ICEBREAKER_TEMPLATES,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'parseProfile':
        return await parseProfile(payload)
      case 'generateIcebreakers':
        return await generateIcebreakers(payload)
      case 'enhanceMatchReason':
        return await enhanceMatchReason(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[ai]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function createAiJob(userId, openid, activityId, jobType, input, output, isFallback) {
  const id = `aj_${Date.now()}`
  await db.collection('ai_jobs').doc(id).set({
    data: {
      _id: id,
      openid,
      userId,
      activityId: activityId || null,
      jobType,
      input,
      output,
      status: 'done',
      isFallback: !!isFallback,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    },
  })
  return id
}

async function parseProfile(payload) {
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const result = {
    confidence: 0.86,
    parsed: {
      industry: payload.industry || '科技互联网',
      title: payload.title || '产品总监',
      supply: ['产品设计', '团队管理'],
      demand: ['A轮融资', '渠道合作'],
    },
    source: payload.fileName || payload.text?.slice(0, 32) || 'upload.pdf',
    fallback: true,
  }
  await createAiJob(user.id, openid, activityId, 'parse_profile', payload, result, true)
  return ok(result)
}

async function generateIcebreakers(payload) {
  const { userId: targetUserId } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const result = {
    userId: targetUserId || '',
    topics: [...ICEBREAKER_TEMPLATES],
    fallback: true,
  }
  await createAiJob(user.id, openid, activityId, 'icebreakers', payload, result, true)
  return ok(result)
}

async function enhanceMatchReason(payload) {
  const { userId, currentUser, targetUser, activityContext } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'

  let matchScore = 88
  let reason = '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。'

  if (userId) {
    const matchRes = await db
      .collection('matches')
      .where({ viewerId: user.id, userId, activityId })
      .limit(1)
      .get()
    if (matchRes.data[0]) {
      matchScore = matchRes.data[0].matchScore
      reason = matchRes.data[0].reason || reason
    }
    const profile = await getProfile(userId, activityId)
    if (profile && profile.reason) reason = profile.reason
  }

  const supplyTags = targetUser?.supplyTags || currentUser?.supplyTags || []
  const demandTags = targetUser?.demandTags || currentUser?.demandTags || []
  const commonTopics = [...supplyTags.slice(0, 2), ...demandTags.slice(0, 1)]
    .filter(Boolean)
    .slice(0, 4)

  const result = {
    matchScore,
    reason,
    commonTopics: commonTopics.length >= 2 ? commonTopics : ['业务合作', '资源对接', '产品交流'],
    suggestedAction: '建议发送约见卡，进行一次简短交流。',
    fallback: true,
    activityContext: activityContext || null,
  }

  await createAiJob(user.id, openid, activityId, 'match_reason', payload, result, true)
  return ok(result)
}
