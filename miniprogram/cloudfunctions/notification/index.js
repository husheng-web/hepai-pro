const {
  db,
  ok,
  fail,
  AppError,
  requireUser,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'getSubscribeStatus':
        return await getSubscribeStatus()
      case 'updateSubscribeStatus':
        return await updateSubscribeStatus(payload)
      case 'createNotification':
        return await createNotification(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[notification]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function getSubscribeStatus() {
  const { user } = await requireUser()
  const prefs = await db
    .collection('notification_prefs')
    .where({ userId: user.id })
    .limit(1)
    .get()
  const subscribed = prefs.data[0] ? !!prefs.data[0].subscribed : !!user.subscribeEnabled
  return ok({ subscribed })
}

async function updateSubscribeStatus(payload) {
  const { subscribed } = payload
  if (typeof subscribed !== 'boolean') {
    throw new AppError('subscribed 必须为布尔值', 'VALIDATION_ERROR')
  }
  const { openid, user } = await requireUser()
  const id = `np_${user.id}`
  await db.collection('notification_prefs').doc(id).set({
    data: {
      _id: id,
      userId: user.id,
      openid,
      subscribed,
      updatedAt: db.serverDate(),
    },
  })
  await db.collection('users').doc(user.id).update({
    data: { subscribeEnabled: subscribed, updatedAt: db.serverDate() },
  })
  return ok({ subscribed })
}

async function createNotification(payload) {
  const { type, title, body, payload: extra } = payload
  if (!type || !title) throw new AppError('type 和 title 必填', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const id = `n_${Date.now()}`
  await db.collection('notifications').doc(id).set({
    data: {
      _id: id,
      openid,
      userId: user.id,
      type,
      title,
      body: body || '',
      payload: extra || {},
      status: 'pending',
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    },
  })
  return ok({ id })
}
