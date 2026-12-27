console.log('[meetup] function loaded')

const {
  db,
  _,
  ok,
  fail,
  AppError,
  requireUser,
  getProfile,
  mapMeetup,
  mapUser,
  mapMeetingPoint,
  MEETUP_STATUS,
  CONTACT_STATUS,
  OUTGOING_ACTIVE_MEETUP,
  validateMeetupTransition,
  validateContactTransition,
  assertMeetupParticipant,
  normalizeMeetupId,
  hasOutgoingMeetup,
  nextMeetupId,
  upsertContact,
  cleanForDb,
  createMain,
  getActivityById,
} = require('./common')

const meetupHandler = createMain(
  {
    createMeetupCard: (p) => createMeetupCard(p),
    getMeetupInbox: () => getMeetupInbox(),
    getMeetupDetail: (p) => getMeetupDetail(p),
    respondMeetup: (p) => respondMeetup(p),
    rescheduleMeetup: (p) => rescheduleMeetup(p),
    startFinding: (p) => startFinding(p),
    confirmMet: (p) => confirmMet(p),
    markMissed: (p) => markMissed(p),
    cancelMeetup: (p) => cancelMeetup(p),
    setOpeningTopic: (p) => setOpeningTopic(p),
    getRecognitionCode: (p) => getRecognitionCode(p),
    getMeetingPoints: () => getMeetingPoints(),
  },
  'meetup',
  'MEETUP_ERROR',
)

exports.main = async (event = {}, context = {}) => {
  console.log('[meetup] main called', event?.action)
  try {
    const result = await meetupHandler(event, context)
    return result != null
      ? result
      : {
          success: false,
          ok: false,
          data: {},
          code: 'MEETUP_ERROR',
          message: '约见服务暂时不可用',
        }
  } catch (err) {
    console.error('[meetup] fatal', err)
    return {
      success: false,
      ok: false,
      data: {},
      code: 'MEETUP_ERROR',
      message: '约见服务暂时不可用',
    }
  }
}

async function getMeetupDoc(meetupId) {
  const id = normalizeMeetupId(meetupId)
  const res = await db.collection('meetups').doc(id).get()
  if (!res.data) throw new AppError('约见不存在', 'NOT_FOUND')
  return res.data
}

async function updateMeetupStatus(meetup, nextStatus, userId, openid, activityId) {
  console.log('[meetup] target status', nextStatus)
  validateMeetupTransition(meetup.status, nextStatus)
  await db.collection('meetups').doc(meetup._id).update({
    data: { status: nextStatus, updatedAt: db.serverDate() },
  })
  const peerId = meetup.fromUserId === userId ? meetup.toUserId : meetup.fromUserId
  if (nextStatus === MEETUP_STATUS.ACCEPTED) {
    await safeUpsertContact(userId, openid, activityId, peerId, {
      status: CONTACT_STATUS.MEETUP_CONFIRMED,
    })
    await safeUpsertContact(peerId, meetup.fromOpenid || '', activityId, userId, {
      status: CONTACT_STATUS.MEETUP_CONFIRMED,
    }).catch(() => {})
  }
  if (nextStatus === MEETUP_STATUS.FINDING) {
    await safeUpsertContact(userId, openid, activityId, peerId, { status: CONTACT_STATUS.FINDING })
  }
  if (nextStatus === MEETUP_STATUS.MET) {
    await safeUpsertContact(userId, openid, activityId, peerId, {
      status: CONTACT_STATUS.MET,
      lastMeetAt: new Date().toISOString().slice(0, 10),
    })
    await cancelOtherActiveMeetups(userId, peerId, meetup._id, activityId)
  }
  const updated = await db.collection('meetups').doc(meetup._id).get()
  return mapMeetup(updated.data)
}

/**
 * Like upsertContact but skips state downgrade instead of throwing.
 * If the contact's current status is already at or beyond the target,
 * the update is logged and treated as success.
 */
async function safeUpsertContact(ownerUserId, ownerOpenid, activityId, peerUserId, patch) {
  try {
    let contact = await db
      .collection('contacts')
      .where({ ownerUserId, peerUserId, activityId })
      .limit(1)
      .get()
    contact = contact.data[0]

    if (contact && patch.status) {
      const contactStatus = contact.status
      console.log('[meetup] current contactStatus', contactStatus)

      if (contactStatus !== patch.status) {
        try {
          validateContactTransition(contactStatus, patch.status)
        } catch (_e) {
          console.log('[meetup] skip contact downgrade', contactStatus, '->', patch.status)
          return contact
        }
      }
    }

    const result = await upsertContact(ownerUserId, ownerOpenid, activityId, peerUserId, patch)
    console.log('[meetup] respond success')
    return result
  } catch (e) {
    console.warn('[meetup] upsert contact non-fatal error', e.message)
    return null
  }
}

async function cancelOtherActiveMeetups(userId, peerId, exceptId, activityId) {
  const res = await db
    .collection('meetups')
    .where({
      activityId,
      status: _.in(OUTGOING_ACTIVE_MEETUP),
      _id: _.neq(exceptId),
    })
    .get()
  for (const m of res.data) {
    const involves =
      (m.fromUserId === userId && m.toUserId === peerId) ||
      (m.fromUserId === peerId && m.toUserId === userId)
    if (involves) {
      await db.collection('meetups').doc(m._id).update({
        data: { status: MEETUP_STATUS.CANCELLED, updatedAt: db.serverDate() },
      })
    }
  }
}

async function enrichMeetup(meetup, userId, activityId) {
  const peerId = meetup.fromUserId === userId ? meetup.toUserId : meetup.fromUserId
  const profile = await getProfile(peerId, activityId)
  const userDoc = await db.collection('users').doc(peerId).get().catch(() => null)
  const peer = userDoc && userDoc.data ? mapUser({ _id: peerId, ...userDoc.data }, profile) : null
  const mapped = mapMeetup(meetup)
  return {
    ...mapped,
    peerId,
    peer,
    direction: meetup.fromUserId === userId ? 'sent' : 'received',
    targetName: peer ? peer.name : '',
  }
}

async function assertPeerUser(peerUserId, activityId) {
  const profileRes = await db
    .collection('user_profiles')
    .where({ userId: peerUserId, activityId })
    .limit(1)
    .get()
  if (!profileRes.data.length) {
    throw new AppError('对方用户不存在', 'TARGET_USER_NOT_FOUND')
  }
  const profile = profileRes.data[0]
  let userDoc = await db.collection('users').doc(peerUserId).get().catch(() => null)
  if (!userDoc || !userDoc.data) {
    await db
      .collection('users')
      .doc(peerUserId)
      .set({
        data: cleanForDb({
          openid: profile.openid || `seed_${peerUserId}`,
          nickName: profile.name || '',
          currentActivityId: activityId,
          onboardingDone: true,
          profileConfirmed: true,
          quotaUsed: 0,
          quotaTotal: 5,
          createdAt: db.serverDate(),
          updatedAt: db.serverDate(),
        }),
      })
      .catch(() => {})
    userDoc = await db.collection('users').doc(peerUserId).get().catch(() => null)
  }
  return { profile, user: userDoc && userDoc.data ? userDoc.data : null }
}

async function createMeetupCard(payload) {
  const peerUserId = payload.peerUserId || payload.targetUserId
  const time = payload.time || payload.timeSlot
  const pointId = payload.pointId || payload.meetingPointId
  const point =
    payload.point ||
    (payload.meetingPoint && typeof payload.meetingPoint === 'object'
      ? payload.meetingPoint.name
      : undefined)
  if (!peerUserId || !time) {
    throw new AppError('缺少必填参数', 'VALIDATION_ERROR')
  }
  if (!pointId && !point) {
    throw new AppError('缺少会合点', 'VALIDATION_ERROR')
  }
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || payload.activityId || 'act1'
  const activity = await getActivityById(activityId)
  if (!activity) throw new AppError('活动不存在', 'NOT_FOUND')
  if ((user.quotaUsed ?? 0) >= (user.quotaTotal ?? 5)) {
    throw new AppError('约见配额已用尽', 'QUOTA_EXCEEDED')
  }
  if (await hasOutgoingMeetup(user.id, peerUserId, activityId)) {
    throw new AppError('已向该用户发送约见卡', 'STATE_INVALID')
  }
  const peer = await assertPeerUser(peerUserId, activityId)

  const points = await db.collection('meeting_points').where({ activityId }).get()
  const mp = pointId ? points.data.find((p) => p._id === pointId) : null
  if (pointId && !mp && !point) {
    throw new AppError('会合点不存在', 'NOT_FOUND')
  }
  const resolvedPointId = pointId || mp?._id || `custom_${Date.now()}`
  const id = await nextMeetupId()
  const seq = Number(String(id).replace(/\D/g, '')) || 1
  const codePrefix = String(resolvedPointId).replace(/^p/i, '').toUpperCase() || 'P'
  const data = cleanForDb({
    activityId,
    fromUserId: user.id,
    toUserId: peerUserId,
    fromOpenid: openid,
    toOpenid: (peer.user && peer.user.openid) || peer.profile.openid || '',
    status: MEETUP_STATUS.PENDING,
    time,
    pointId: resolvedPointId,
    point: point || (mp && mp.name) || '会合点',
    code: `${codePrefix}-${String(seq).padStart(2, '0')}`,
    createdAt: Date.now(),
    updatedAt: db.serverDate(),
  })
  await db.collection('meetups').doc(id).set({ data })
  await db.collection('users').doc(user.id).update({
    data: { quotaUsed: _.inc(1), updatedAt: db.serverDate() },
  })
  await upsertContact(user.id, openid, activityId, peerUserId, {
    status: CONTACT_STATUS.MEETUP_SENT,
    nextAction: '等待对方确认约见',
    followUpAt: time,
  })
  await db
    .collection('matches')
    .where({ viewerId: user.id, userId: peerUserId, activityId })
    .remove()
    .catch(() => {})
  const created = await db.collection('meetups').doc(id).get()
  return ok(mapMeetup(created.data))
}

async function getMeetupInbox() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const res = await db
    .collection('meetups')
    .where(
      _.or([{ fromUserId: user.id }, { toUserId: user.id }]),
    )
    .get()
  const filtered = res.data.filter((m) => m.activityId === activityId || !m.activityId)
  const sorted = filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  const enriched = []
  const seenActiveSentPeer = new Set()
  for (const m of sorted) {
    const e = await enrichMeetup(m, user.id, activityId)
    const isActiveSent =
      e.direction === 'sent' && OUTGOING_ACTIVE_MEETUP.includes(e.status)
    if (isActiveSent) {
      if (seenActiveSentPeer.has(e.peerId)) continue
      seenActiveSentPeer.add(e.peerId)
    }
    enriched.push(e)
  }
  return ok(enriched)
}

async function getMeetupDetail(payload) {
  const { meetupId } = payload
  if (!meetupId) throw new AppError('meetupId 不能为空', 'VALIDATION_ERROR')
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  return ok(await enrichMeetup(meetup, user.id, activityId))
}

async function respondMeetup(payload) {
  const { meetupId, action: respondAction } = payload
  if (!meetupId || !respondAction) throw new AppError('参数不完整', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)

  console.log('[meetup] respondMeetup action', respondAction)
  console.log('[meetup] current status', meetup.status)

  // === Idempotent accept — already accepted ===
  if (respondAction === 'accept' && meetup.status === MEETUP_STATUS.ACCEPTED) {
    console.log('[meetup] idempotent accepted')
    return ok({ ...mapMeetup(meetup), message: '已同意见面' })
  }

  // === Idempotent accept — already finding ===
  if (respondAction === 'accept' && meetup.status === MEETUP_STATUS.FINDING) {
    console.log('[meetup] idempotent finding')
    return ok({ ...mapMeetup(meetup), message: '已在找人中' })
  }

  // === Idempotent accept — already met ===
  if (respondAction === 'accept' && meetup.status === MEETUP_STATUS.MET) {
    console.log('[meetup] idempotent met')
    return ok({ ...mapMeetup(meetup), message: '已碰面' })
  }

  if (respondAction === 'accept' && meetup.status === MEETUP_STATUS.RESCHEDULED) {
    return ok(await updateMeetupStatus(meetup, MEETUP_STATUS.ACCEPTED, user.id, openid, activityId))
  }

  if (meetup.status === MEETUP_STATUS.PENDING) {
    const next = respondAction === 'accept' ? MEETUP_STATUS.ACCEPTED : MEETUP_STATUS.REJECTED
    return ok(await updateMeetupStatus(meetup, next, user.id, openid, activityId))
  }

  // === Rejected / cancelled / expired → truly invalid ===
  const terminalStates = [MEETUP_STATUS.REJECTED, MEETUP_STATUS.CANCELLED, MEETUP_STATUS.EXPIRED]
  if (terminalStates.includes(meetup.status)) {
    throw new AppError('当前状态不可重复操作', 'STATE_INVALID')
  }

  // Fallback: any other state that isn't covered (shouldn't happen)
  throw new AppError('当前状态不可重复操作', 'STATE_INVALID')
}

async function rescheduleMeetup(payload) {
  const { meetupId, time, point, pointId, reason } = payload
  if (!meetupId || !time) throw new AppError('参数不完整', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  validateMeetupTransition(meetup.status, MEETUP_STATUS.RESCHEDULED)
  const data = {
    status: MEETUP_STATUS.RESCHEDULED,
    time,
    updatedAt: db.serverDate(),
  }
  if (point) data.point = point
  if (pointId) data.pointId = pointId
  if (reason) data.rescheduleReason = reason
  await db.collection('meetups').doc(meetup._id).update({ data })
  const updated = await db.collection('meetups').doc(meetup._id).get()
  return ok(mapMeetup(updated.data))
}

async function startFinding(payload) {
  const { meetupId } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  return ok(
    await updateMeetupStatus(meetup, MEETUP_STATUS.FINDING, user.id, openid, activityId),
  )
}

async function confirmMet(payload) {
  const { meetupId } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  return ok(await updateMeetupStatus(meetup, MEETUP_STATUS.MET, user.id, openid, activityId))
}

async function markMissed(payload) {
  const { meetupId } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  return ok(await updateMeetupStatus(meetup, MEETUP_STATUS.MISSED, user.id, openid, activityId))
}

async function cancelMeetup(payload) {
  const { meetupId, reason } = payload
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  validateMeetupTransition(meetup.status, MEETUP_STATUS.CANCELLED)
  await db.collection('meetups').doc(meetup._id).update({
    data: {
      status: MEETUP_STATUS.CANCELLED,
      cancelReason: reason || '',
      updatedAt: db.serverDate(),
    },
  })
  const updated = await db.collection('meetups').doc(meetup._id).get()
  return ok(mapMeetup(updated.data))
}

async function setOpeningTopic(payload) {
  const { meetupId, topic } = payload
  if (!topic || !String(topic).trim()) {
    throw new AppError('开场话题不能为空', 'VALIDATION_ERROR')
  }
  const { user } = await requireUser()
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  await db.collection('meetups').doc(meetup._id).update({
    data: { openingTopic: topic, updatedAt: db.serverDate() },
  })
  const updated = await db.collection('meetups').doc(meetup._id).get()
  return ok(mapMeetup(updated.data))
}

async function getRecognitionCode(payload) {
  const { meetupId } = payload
  const { user } = await requireUser()
  const meetup = await getMeetupDoc(meetupId)
  assertMeetupParticipant(meetup, user.id)
  return ok({ meetupId: meetup._id, code: meetup.code })
}

async function getMeetingPoints() {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const res = await db
    .collection('meeting_points')
    .where({ activityId })
    .orderBy('sortOrder', 'asc')
    .get()
  return ok(res.data.map(mapMeetingPoint))
}
