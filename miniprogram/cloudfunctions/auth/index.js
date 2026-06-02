const {
  db,
  ok,
  fail,
  AppError,
  getOpenId,
  getUserByOpenid,
  requireUser,
  getProfile,
  upsertProfile,
  mapUser,
  mapActivity,
  getActivityByInviteCode,
  ensureActivityMember,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'login':
        return await login(payload)
      case 'getCurrentUser':
        return await getCurrentUser()
      case 'updateProfile':
        return await updateProfile(payload)
      case 'joinActivity':
        return await joinActivity(payload)
      case 'completeOnboarding':
        return await completeOnboarding(payload)
      case 'confirmProfile':
        return await confirmProfile(payload)
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[auth]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function login() {
  const openid = getOpenId()
  let user = await getUserByOpenid(openid)

  if (!user) {
    try {
      const seedRes = await db.collection('users').doc('u0').get()
      if (seedRes.data && !seedRes.data.openid) {
        await db.collection('users').doc('u0').update({
          data: { openid, updatedAt: db.serverDate() },
        })
        user = { ...seedRes.data, openid, _id: 'u0' }
      }
    } catch (e) {
      /* no seed */
    }
  }

  if (!user) {
    const id = `u_${Date.now()}`
    const data = {
      openid,
      nickName: '',
      avatarUrl: '',
      creditScore: 80,
      quotaUsed: 0,
      quotaTotal: 5,
      quotaResetAt: '次日 00:00',
      currentActivityId: 'act1',
      onboardingDone: false,
      profileConfirmed: false,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    }
    await db.collection('users').doc(id).set({ data: { _id: id, ...data } })
    user = { _id: id, ...data }
  }

  const activityId = user.currentActivityId || 'act1'
  let profile = await getProfile(user._id, activityId)
  if (!profile) {
    profile = await upsertProfile(user._id, openid, activityId, {
      name: user.nickName || '新用户',
      company: '',
      title: '',
      supply: [],
      demand: [],
      matchScore: 0,
    })
  }

  await ensureActivityMember(activityId, user._id, openid)

  return ok({
    user: mapUser(user, profile),
    auth: {
      loggedIn: true,
      onboardingDone: !!user.onboardingDone,
      profileConfirmed: !!user.profileConfirmed,
    },
  })
}

async function getCurrentUser() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const profile = await getProfile(user.id, activityId)
  return ok({
    ...mapUser(user, profile),
    auth: {
      loggedIn: true,
      onboardingDone: !!user.onboardingDone,
      profileConfirmed: !!user.profileConfirmed,
    },
  })
}

async function updateProfile(payload) {
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const profilePatch = {}
  if (payload.name) profilePatch.name = payload.name
  if (payload.nameEn !== undefined) profilePatch.nameEn = payload.nameEn
  if (payload.company) profilePatch.company = payload.company
  if (payload.title) profilePatch.title = payload.title
  if (payload.industry !== undefined) profilePatch.industry = payload.industry
  if (payload.supply) profilePatch.supply = payload.supply
  if (payload.demand) profilePatch.demand = payload.demand
  if (payload.outfitDesc !== undefined) profilePatch.outfitDesc = payload.outfitDesc
  if (payload.summary !== undefined) profilePatch.summary = payload.summary
  if (payload.avatar) profilePatch.avatarUrl = payload.avatar

  const profile = await upsertProfile(user.id, openid, activityId, profilePatch)
  if (payload.avatar) {
    await db.collection('users').doc(user.id).update({
      data: { avatarUrl: payload.avatar, updatedAt: db.serverDate() },
    })
  }
  return ok(mapUser(user, profile))
}

async function joinActivity(payload) {
  const { inviteCode } = payload
  if (!inviteCode) throw new AppError('邀请码不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activity = await getActivityByInviteCode(inviteCode)
  if (!activity) throw new AppError('邀请码无效', 'NOT_FOUND')
  await db.collection('users').doc(user.id).update({
    data: { currentActivityId: activity.id, updatedAt: db.serverDate() },
  })
  await ensureActivityMember(activity.id, user.id, openid)
  return ok(mapActivity(activity))
}

async function completeOnboarding(payload) {
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  await upsertProfile(user.id, openid, activityId, {
    name: payload.name || user.nickName,
    company: payload.company || '',
    title: payload.title || '',
    supply: payload.supply || [],
    demand: payload.demand || [],
    outfitDesc: payload.outfitDesc,
    matchScore: payload.matchScore ?? user.matchScore ?? 85,
  })
  await db.collection('users').doc(user.id).update({
    data: {
      onboardingDone: true,
      profileConfirmed: false,
      updatedAt: db.serverDate(),
    },
  })
  const profile = await getProfile(user.id, activityId)
  const updatedUser = { ...user, onboardingDone: true, profileConfirmed: false }
  return ok(mapUser(updatedUser, profile))
}

async function confirmProfile(payload) {
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  if (payload && (payload.name || payload.supply || payload.demand)) {
    await upsertProfile(user.id, openid, activityId, {
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.company ? { company: payload.company } : {}),
      ...(payload.title ? { title: payload.title } : {}),
      ...(payload.supply ? { supply: payload.supply } : {}),
      ...(payload.demand ? { demand: payload.demand } : {}),
      ...(payload.outfitDesc ? { outfitDesc: payload.outfitDesc } : {}),
    })
  }
  await db.collection('users').doc(user.id).update({
    data: { profileConfirmed: true, updatedAt: db.serverDate() },
  })
  return ok({
    loggedIn: true,
    onboardingDone: !!user.onboardingDone,
    profileConfirmed: true,
  })
}
