const {
  db,
  ok,
  fail,
  AppError,
  requireUser,
  mapActivity,
  listActivitiesForUser,
  getActivityById,
  ensureActivityMember,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'getActivities':
        return await getActivities()
      case 'switchCurrentActivity':
        return await switchCurrentActivity(payload)
      case 'getActivityDetail':
        return await getActivityDetail(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[activity]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function getActivities() {
  const { user } = await requireUser()
  const list = await listActivitiesForUser(user.id)
  if (!list.length) {
    const all = await db.collection('activities').get()
    return ok(all.data.map(mapActivity))
  }
  return ok(list.map(mapActivity))
}

async function switchCurrentActivity(payload) {
  const { activityId } = payload
  if (!activityId) throw new AppError('activityId 不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activity = await getActivityById(activityId)
  if (!activity) throw new AppError('活动不存在', 'NOT_FOUND')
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
  if (!activity) throw new AppError('活动不存在', 'NOT_FOUND')
  return ok(mapActivity(activity))
}
