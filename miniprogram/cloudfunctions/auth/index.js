/**
 * auth 云函数 — Phase 5A 最小稳定版
 * 所有分支必须 return 可 JSON 序列化的普通对象，禁止 return undefined
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

// ---------------------------------------------------------------------------
// 响应与工具（不依赖 hepai-common，避免加载/序列化问题）
// ---------------------------------------------------------------------------

function okRes(data, message) {
  const res = { success: true, data: data == null ? {} : data }
  if (message) res.message = String(message)
  return res
}

function failRes(message, code) {
  return {
    success: false,
    code: code || 'INTERNAL_ERROR',
    message: message ? String(message) : '请求失败',
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isDbSpecialValue(value) {
  if (!isPlainObject(value)) return false
  const name = value.constructor && value.constructor.name
  return name === 'ServerDate' || Object.prototype.hasOwnProperty.call(value, '$date')
}

function cleanForDb(obj) {
  if (obj === undefined) return undefined
  if (obj === null) return null
  if (Array.isArray(obj)) {
    return obj.map((item) => (item === undefined ? null : cleanForDb(item)))
  }
  if (!isPlainObject(obj)) return obj
  if (isDbSpecialValue(obj)) return obj

  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      out[key] = cleanForDb(value)
    } else if (isPlainObject(value)) {
      out[key] = isDbSpecialValue(value) ? value : cleanForDb(value)
    } else {
      out[key] = value
    }
  }
  return out
}

function toPublicUser(doc, profile) {
  if (!doc) return null
  const id = doc._id != null ? String(doc._id) : doc.id != null ? String(doc.id) : ''
  const p = profile || {}
  const name = p.name || doc.nickName || '新用户'
  return {
    id,
    openid: doc.openid != null ? String(doc.openid) : '',
    nickName: doc.nickName != null ? String(doc.nickName) : '',
    avatarUrl: p.avatarUrl || doc.avatarUrl || '',
    name,
    company: p.company != null ? String(p.company) : doc.company != null ? String(doc.company) : '',
    title: p.title != null ? String(p.title) : doc.title != null ? String(doc.title) : '',
    industry: p.industry != null ? String(p.industry) : '',
    supply: Array.isArray(p.supply) ? p.supply : [],
    demand: Array.isArray(p.demand) ? p.demand : [],
    summary: p.summary != null ? String(p.summary) : '',
    matchScore: typeof p.matchScore === 'number' ? p.matchScore : 0,
    onboardingDone: !!doc.onboardingDone,
    profileConfirmed: !!doc.profileConfirmed,
    quotaUsed: typeof doc.quotaUsed === 'number' ? doc.quotaUsed : 0,
    quotaTotal: typeof doc.quotaTotal === 'number' ? doc.quotaTotal : 5,
    currentActivityId: doc.currentActivityId != null ? String(doc.currentActivityId) : 'act1',
  }
}

async function getProfileByUser(userId, activityId) {
  const res = await db
    .collection('user_profiles')
    .where({ userId, activityId })
    .limit(1)
    .get()
  return res.data && res.data[0] ? res.data[0] : null
}

async function upsertUserProfile(userId, openid, activityId, patch) {
  const res = await db
    .collection('user_profiles')
    .where({ userId, activityId })
    .limit(1)
    .get()
  const data = cleanForDb({
    userId,
    openid,
    activityId,
    ...patch,
    supply: patch.supply || [],
    demand: patch.demand || [],
    updatedAt: db.serverDate(),
  })
  if (res.data && res.data.length) {
    const docId = res.data[0]._id
    await db.collection('user_profiles').doc(docId).update({ data })
    return { ...res.data[0], ...data, _id: docId }
  }
  data.createdAt = db.serverDate()
  const addRes = await db.collection('user_profiles').add({ data })
  return { _id: addRes._id, ...data }
}

async function ensureActivityMember(activityId, userId, openid) {
  const res = await db
    .collection('activity_members')
    .where({ activityId, userId })
    .limit(1)
    .get()
  if (res.data && res.data.length) return
  await db.collection('activity_members').add({
    data: cleanForDb({
      activityId,
      userId,
      openid,
      role: 'guest',
      joinedAt: db.serverDate(),
    }),
  })
}

function authPayload(event) {
  return event && event.payload && typeof event.payload === 'object' ? event.payload : {}
}

async function findUserByOpenid(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get()
  const row = res.data && res.data[0]
  return row || null
}

async function createUserByOpenid(openid) {
  const now = db.serverDate()
  const userData = cleanForDb({
    openid,
    nickName: '',
    avatarUrl: '',
    onboardingDone: false,
    profileConfirmed: false,
    quotaUsed: 0,
    quotaTotal: 5,
    currentActivityId: 'act1',
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
  })
  console.log('[auth login] userId/docId:', '(add)')
  console.log('[auth login] user data before write (add):', JSON.stringify({
    ...userData,
    createdAt: '<serverDate>',
    updatedAt: '<serverDate>',
    lastLoginAt: '<serverDate>',
  }))
  const addRes = await db.collection('users').add({ data: userData })
  const userId = addRes && addRes._id != null ? String(addRes._id) : ''
  if (!userId) {
    throw new Error('创建用户失败，add 未返回 _id')
  }
  console.log('[auth login] userId/docId after add:', userId)
  return { _id: userId, ...userData }
}

async function touchUserLogin(doc) {
  const userId = doc._id != null ? String(doc._id) : ''
  if (!userId) {
    throw new Error('用户记录缺少 _id')
  }
  const updateData = cleanForDb({
    updatedAt: db.serverDate(),
    lastLoginAt: db.serverDate(),
  })
  console.log('[auth login] userId/docId:', userId)
  console.log('[auth login] user data before write (update):', JSON.stringify({
    updatedAt: '<serverDate>',
    lastLoginAt: '<serverDate>',
  }))
  await db.collection('users').doc(userId).update({ data: updateData })
  return { ...doc, _id: userId, ...updateData }
}

// ---------------------------------------------------------------------------
// actions
// ---------------------------------------------------------------------------

async function login(event, context) {
  console.log('[auth login] action:', event && event.action ? event.action : 'login')
  const wxContext = cloud.getWXContext()
  console.log('[auth login] wxContext:', wxContext)
  const openid = wxContext && wxContext.OPENID ? String(wxContext.OPENID) : ''
  console.log('[auth login] openid:', openid)

  if (!openid) {
    return failRes('OPENID missing', 'OPENID_MISSING')
  }

  try {
    let user = await findUserByOpenid(openid)

    if (!user) {
      user = await createUserByOpenid(openid)
    } else {
      user = await touchUserLogin(user)
    }

    const activityId = user.currentActivityId || 'act1'
    await ensureActivityMember(activityId, user._id, openid)

    const publicUser = toPublicUser(user, await getProfileByUser(user._id, activityId))
    if (!publicUser || !publicUser.id) {
      return failRes('用户数据异常', 'INTERNAL_ERROR')
    }

    return okRes({
      user: publicUser,
      auth: {
        loggedIn: true,
        openid,
        onboardingDone: publicUser.onboardingDone,
        profileConfirmed: publicUser.profileConfirmed,
      },
    })
  } catch (err) {
    console.error('[auth login] error', err)
    return failRes(err && err.message ? err.message : String(err), 'AUTH_LOGIN_ERROR')
  }
}

async function getCurrentUser(event, context) {
  const wxContext = cloud.getWXContext()
  const openid = wxContext && wxContext.OPENID ? String(wxContext.OPENID) : ''

  if (!openid) {
    return failRes('OPENID missing', 'OPENID_MISSING')
  }

  try {
    const user = await findUserByOpenid(openid)
    if (!user) {
      return failRes('用户不存在，请先调用 login', 'AUTH_UNAUTHORIZED')
    }

    const activityId = user.currentActivityId || 'act1'
    const publicUser = toPublicUser(user, await getProfileByUser(user._id, activityId))
    return okRes({
      user: publicUser,
      auth: {
        loggedIn: true,
        openid,
        onboardingDone: publicUser.onboardingDone,
        profileConfirmed: publicUser.profileConfirmed,
      },
    })
  } catch (err) {
    console.error('[auth getCurrentUser] error', err)
    return failRes(err && err.message ? err.message : String(err), 'AUTH_GET_USER_ERROR')
  }
}

async function completeOnboarding(event, context) {
  const payload = authPayload(event)
  const wxContext = cloud.getWXContext()
  const openid = wxContext && wxContext.OPENID ? String(wxContext.OPENID) : ''
  if (!openid) return failRes('OPENID missing', 'OPENID_MISSING')

  try {
    const user = await findUserByOpenid(openid)
    if (!user) return failRes('用户不存在，请先调用 login', 'AUTH_UNAUTHORIZED')

    const activityId = user.currentActivityId || 'act1'
    const profile = await upsertUserProfile(user._id, openid, activityId, {
      industry: payload.industry || '',
      title: payload.title || '',
      supply: payload.supply || [],
      demand: payload.demand || [],
      name: payload.name || user.nickName || '新用户',
      company: payload.company || '',
    })

    await db.collection('users').doc(String(user._id)).update({
      data: cleanForDb({
        onboardingDone: true,
        profileConfirmed: false,
        nickName: payload.name || user.nickName || '',
        updatedAt: db.serverDate(),
      }),
    })

    const updated = await findUserByOpenid(openid)
    const publicUser = toPublicUser(updated, profile)
    return okRes({
      user: publicUser,
      auth: {
        loggedIn: true,
        openid,
        onboardingDone: true,
        profileConfirmed: false,
      },
    })
  } catch (err) {
    console.error('[auth completeOnboarding] error', err)
    return failRes(err && err.message ? err.message : String(err), 'AUTH_ONBOARDING_ERROR')
  }
}

async function confirmProfile(event, context) {
  const payload = authPayload(event)
  const wxContext = cloud.getWXContext()
  const openid = wxContext && wxContext.OPENID ? String(wxContext.OPENID) : ''
  if (!openid) return failRes('OPENID missing', 'OPENID_MISSING')

  try {
    const user = await findUserByOpenid(openid)
    if (!user) return failRes('用户不存在，请先调用 login', 'AUTH_UNAUTHORIZED')

    const activityId = user.currentActivityId || 'act1'
    const profile = await upsertUserProfile(user._id, openid, activityId, {
      name: payload.name || user.nickName || '新用户',
      company: payload.company || '',
      title: payload.title || '',
      industry: payload.industry || '',
      summary: payload.summary || '',
      supply: payload.supply || [],
      demand: payload.demand || [],
    })

    await db.collection('users').doc(String(user._id)).update({
      data: cleanForDb({
        profileConfirmed: true,
        onboardingDone: true,
        nickName: payload.name || user.nickName || '',
        avatarUrl: payload.avatar || payload.avatarUrl || user.avatarUrl || '',
        updatedAt: db.serverDate(),
      }),
    })

    const updated = await findUserByOpenid(openid)
    const publicUser = toPublicUser(updated, profile)
    return okRes({
      user: publicUser,
      auth: {
        loggedIn: true,
        openid,
        onboardingDone: true,
        profileConfirmed: true,
      },
    })
  } catch (err) {
    console.error('[auth confirmProfile] error', err)
    return failRes(err && err.message ? err.message : String(err), 'AUTH_CONFIRM_ERROR')
  }
}

// ---------------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------------

exports.main = async (event = {}, context = {}) => {
  const action = event && event.action != null ? String(event.action) : ''
  console.log('[auth main] action:', action)

  try {
    if (action === 'login') {
      const result = await login(event, context)
      return result != null ? result : failRes('login returned empty', 'AUTH_FUNCTION_ERROR')
    }

    if (action === 'getCurrentUser') {
      const result = await getCurrentUser(event, context)
      return result != null ? result : failRes('getCurrentUser returned empty', 'AUTH_FUNCTION_ERROR')
    }

    if (action === 'completeOnboarding') {
      const result = await completeOnboarding(event, context)
      return result != null ? result : failRes('completeOnboarding returned empty', 'AUTH_FUNCTION_ERROR')
    }

    if (action === 'confirmProfile') {
      const result = await confirmProfile(event, context)
      return result != null ? result : failRes('confirmProfile returned empty', 'AUTH_FUNCTION_ERROR')
    }

    return failRes(`Unknown action: ${action}`, 'UNKNOWN_ACTION')
  } catch (error) {
    console.error('[auth main] error', error)
    return failRes(
      error && error.message ? error.message : String(error),
      'AUTH_FUNCTION_ERROR',
    )
  }
}
