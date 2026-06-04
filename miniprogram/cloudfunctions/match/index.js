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
  hasOutgoingMeetup,
  getMatches,
  buildUserFromMatch,
  upsertContact,
  createMain,
} = require('hepai-common')

exports.main = createMain(
  {
    getRecommendations: () => getRecommendations(),
    getUserDetail: (p) => getUserDetail(p),
    favoriteUser: (p) => favoriteUser(p),
    unfavoriteUser: (p) => unfavoriteUser(p),
    exchangeCard: (p) => exchangeCard(p),
    getQuota: () => getQuota(),
    getIcebreakers: (p) => getIcebreakers(p),
  },
  'match',
)

async function getRecommendations() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  let matches = await getMatches(user.id, activityId)

  if (!matches.length) {
    const profiles = await db.collection('user_profiles').where({ activityId }).get()
    matches = (profiles.data || [])
      .filter((p) => p.userId && p.userId !== user.id)
      .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
      .map((p, i) => ({
        userId: p.userId,
        matchScore: p.matchScore || 80,
        reason: p.reason || '',
        rank: i,
      }))
    if (matches.length) {
      console.log('[match] getRecommendations seed fallback from user_profiles:', matches.length)
    }
  }

  const users = []
  for (const m of matches) {
    const hasOutgoing = await hasOutgoingMeetup(user.id, m.userId, activityId)
    if (hasOutgoing) continue
    users.push(await buildUserFromMatch(user.id, activityId, m))
  }
  return ok(users.filter(Boolean))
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
