const {
  db,
  _,
  ok,
  fail,
  AppError,
  requireUser,
  getProfile,
  mapUser,
  CONTACT_STATUS,
  ICEBREAKER_TEMPLATES,
  OUTGOING_ACTIVE_MEETUP,
  hasOutgoingMeetup,
  getMatches,
  buildUserFromMatch,
  upsertContact,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'getRecommendations':
        return await getRecommendations()
      case 'getUserDetail':
        return await getUserDetail(payload)
      case 'favoriteUser':
        return await favoriteUser(payload)
      case 'unfavoriteUser':
        return await unfavoriteUser(payload)
      case 'exchangeCard':
        return await exchangeCard(payload)
      case 'getQuota':
        return await getQuota()
      case 'getIcebreakers':
        return await getIcebreakers(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[match]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function getRecommendations() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const matches = await getMatches(user.id, activityId)
  const users = []
  for (const m of matches) {
    const hasOutgoing = await hasOutgoingMeetup(user.id, m.userId, activityId)
    if (hasOutgoing) continue
    users.push(await buildUserFromMatch(user.id, activityId, m))
  }
  return ok(users)
}

async function getUserDetail(payload) {
  const { userId } = payload
  if (!userId) throw new AppError('userId 不能为空', 'VALIDATION_ERROR')
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const profile = await getProfile(userId, activityId)
  const userDoc = await db.collection('users').doc(userId).get().catch(() => null)
  if (!userDoc || !userDoc.data) throw new AppError('用户不存在', 'NOT_FOUND')
  const matchRes = await db
    .collection('matches')
    .where({ viewerId: user.id, userId, activityId })
    .limit(1)
    .get()
  const reason = matchRes.data[0] && matchRes.data[0].reason
  const u = mapUser(
    { _id: userId, ...userDoc.data },
    profile ? { ...profile, reason: reason || profile.reason } : { reason },
  )
  return ok(u)
}

async function favoriteUser(payload) {
  const { userId } = payload
  if (!userId) throw new AppError('userId 不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  await upsertContact(user.id, openid, activityId, userId, { status: CONTACT_STATUS.FAVORITED })
  return ok({ favorited: true })
}

async function unfavoriteUser(payload) {
  const { userId } = payload
  if (!userId) throw new AppError('userId 不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const res = await db
    .collection('contacts')
    .where({ ownerUserId: user.id, peerUserId: userId, activityId })
    .limit(1)
    .get()
  if (res.data[0] && res.data[0].status === CONTACT_STATUS.FAVORITED) {
    await db.collection('contacts').doc(res.data[0]._id).update({
      data: { status: CONTACT_STATUS.UNKNOWN, updatedAt: db.serverDate() },
    })
  }
  return ok({ favorited: false })
}

async function exchangeCard(payload) {
  const { userId } = payload
  if (!userId) throw new AppError('userId 不能为空', 'VALIDATION_ERROR')
  const { user } = await requireUser()
  if (user.quotaUsed >= user.quotaTotal) {
    throw new AppError('约见配额已用尽', 'QUOTA_EXCEEDED')
  }
  await db.collection('users').doc(user.id).update({
    data: { quotaUsed: _.inc(1), updatedAt: db.serverDate() },
  })
  return ok({ exchanged: true })
}

async function getQuota() {
  const { user } = await requireUser()
  const used = user.quotaUsed ?? 0
  const total = user.quotaTotal ?? 5
  return ok({
    used,
    total,
    resetAt: user.quotaResetAt || '次日 00:00',
    canSend: used < total,
  })
}

async function getIcebreakers(payload) {
  const { userId } = payload || {}
  return ok({
    userId: userId || '',
    topics: [...ICEBREAKER_TEMPLATES],
  })
}
