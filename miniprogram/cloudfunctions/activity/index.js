const {
  db,
  ok,
  fail,
  requireUser,
  mapActivity,
  listActivitiesForUser,
  getActivityById,
  ensureActivityMember,
  createMain,
} = require('hepai-common')

const SEED_ACTIVITY = {
  id: 'act1',
  name: 'IXDC 2026 国际体验设计大会',
  inviteCode: 'IXDC2026',
  meta: '2026-05-26 · 深圳',
  _seedFallback: true,
}

async function getActivities() {
  const { user } = await requireUser()
  const list = await listActivitiesForUser(user.id)
  if (list.length) {
    return ok(list.map(mapActivity).filter(Boolean))
  }
  const all = await db.collection('activities').get()
  if (all.data && all.data.length) {
    return ok(all.data.map(mapActivity).filter(Boolean))
  }
  return ok([SEED_ACTIVITY], '使用 seed 活动数据（数据库 activities 为空）')
}

async function getCurrentActivity() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const activity = await getActivityById(activityId)
  if (activity) return ok(mapActivity(activity))
  const res = await db.collection('activities').doc(activityId).get().catch(() => null)
  if (res && res.data) return ok(mapActivity(res.data))
  return ok(SEED_ACTIVITY, '使用 seed 当前活动（数据库无记录）')
}

async function switchCurrentActivity(payload) {
  const { activityId } = payload
  if (!activityId) return fail('activityId 不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activity = await getActivityById(activityId)
  if (!activity) return fail('活动不存在', 'NOT_FOUND')
  await db.collection('users').doc(user.id).update({
    data: { currentActivityId: activityId, updatedAt: db.serverDate() },
  })
  await ensureActivityMember(activityId, user.id, openid)
  return ok(mapActivity(activity))
}

async function getActivityDetail(payload) {
  const { user } = await requireUser()
  const activityId = payload.activityId || user.currentActivityId || 'act1'
  const activity = await getActivityById(activityId)
  if (activity) return ok(mapActivity(activity))
  return ok(SEED_ACTIVITY, '使用 seed 活动详情')
}

exports.main = createMain(
  {
    getActivities: () => getActivities(),
    getCurrentActivity: () => getCurrentActivity(),
    switchCurrentActivity: (p) => switchCurrentActivity(p),
    getActivityDetail: (p) => getActivityDetail(p),
  },
  'activity',
)
