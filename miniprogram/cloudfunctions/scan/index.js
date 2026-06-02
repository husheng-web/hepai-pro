const {
  db,
  ok,
  fail,
  AppError,
  requireUser,
  assertMeetupParticipant,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'resolveScanResult':
        return await resolveScanResult(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[scan]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function resolveScanResult(payload) {
  const { type, rawCode } = payload
  if (!type) throw new AppError('type 不能为空', 'VALIDATION_ERROR')

  if (type === 'invalid') {
    return ok({ type: 'invalid', route: '/packageExtra/scan-result/scan-result?type=invalid', label: '无效二维码' })
  }
  if (type === 'expired') {
    return ok({ type: 'expired', route: '/packageExtra/scan-result/scan-result?type=expired', label: '二维码已过期' })
  }

  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'

  if (rawCode) {
    const codeRes = await db.collection('scan_codes').where({ code: rawCode }).limit(1).get()
    const row = codeRes.data[0]
    if (!row) {
      return ok({ type: 'invalid', route: '/packageExtra/scan-result/scan-result?type=invalid', label: '无效二维码' })
    }
    if (row.status === 'expired' || row.status === 'revoked') {
      return ok({ type: 'expired', route: row.route || '/packageExtra/scan-result/scan-result?type=expired', label: '二维码已过期' })
    }
    if (row.expiresAt && new Date(row.expiresAt).getTime() < Date.now()) {
      return ok({ type: 'expired', route: row.route, label: '二维码已过期' })
    }
    if (row.activityId && row.activityId !== activityId) {
      throw new AppError('该码不属于当前活动', 'AUTH_FORBIDDEN')
    }
    if (row.meetupId) {
      const meetupRes = await db.collection('meetups').doc(row.meetupId).get()
      if (!meetupRes.data) throw new AppError('约见不存在', 'NOT_FOUND')
      assertMeetupParticipant(meetupRes.data, user.id)
    }
    return ok({
      type: row.type,
      route: row.route,
      label: row.label || row.type,
    })
  }

  const typeRes = await db.collection('scan_codes').where({ type, activityId }).limit(1).get()
  if (typeRes.data[0]) {
    const row = typeRes.data[0]
    return ok({ type: row.type, route: row.route, label: row.label || row.type })
  }

  const fallbackRoutes = {
    card: `/pages/card-detail/card-detail?id=u1`,
    activity: '/pages/home/home',
    meetup: '/pages/inbox/inbox',
  }
  return ok({
    type,
    route: fallbackRoutes[type] || '/pages/home/home',
    label: type,
  })
}
