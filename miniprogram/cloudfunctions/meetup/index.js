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
  assertMeetupParticipant,
  normalizeMeetupId,
  hasOutgoingMeetup,
  nextMeetupId,
  upsertContact,
} = require('hepai-common')

exports.main = async (event) => {
  const { action, payload = {} } = event
  try {
    switch (action) {
      case 'createMeetupCard':
        return await createMeetupCard(payload)
      case 'getMeetupInbox':
        return await getMeetupInbox()
      case 'getMeetupDetail':
        return await getMeetupDetail(payload)
      case 'respondMeetup':
        return await respondMeetup(payload)
      case 'rescheduleMeetup':
        return await rescheduleMeetup(payload)
      case 'startFinding':
        return await startFinding(payload)
      case 'confirmMet':
        return await confirmMet(payload)
      case 'markMissed':
        return await markMissed(payload)
      case 'cancelMeetup':
        return await cancelMeetup(payload)
      case 'setOpeningTopic':
        return await setOpeningTopic(payload)
      case 'getRecognitionCode':
        return await getRecognitionCode(payload)
      case 'getMeetingPoints':
        return await getMeetingPoints()
      default:
        return fail(`Unknown action: ${action}`, 'VALIDATION_ERROR')
    }
  } catch (err) {
    if (err instanceof AppError) return fail(err.message, err.code)
    console.error('[meetup]', action, err)
    return fail(err.message || '服务器错误', 'INTERNAL_ERROR')
  }
}

async function getMeetupDoc(meetupId) {
  const id = normalizeMeetupId(meetupId)
  const res = await db.collection('meetups').doc(id).get()
  if (!res.data) throw new AppError('约见不存在', 'NOT_FOUND')
  return res.data
}

async function updateMeetupStatus(meetup, nextStatus, userId, openid, activityId) {
  validateMeetupTransition(meetup.status, nextStatus)
  await db.collection('meetups').doc(meetup._id).update({
    data: { status: nextStatus, updatedAt: db.serverDate() },
  })
  const peerId = meetup.fromUserId === userId ? meetup.toUserId : meetup.fromUserId
  if (nextStatus === MEETUP_STATUS.ACCEPTED) {
    await upsertContact(userId, openid, activityId, peerId, {
      status: CONTACT_STATUS.MEETUP_CONFIRMED,
    })
    await upsertContact(peerId, meetup.fromOpenid || '', activityId, userId, {
      status: CONTACT_STATUS.MEETUP_CONFIRMED,
    }).catch(() => {})
  }
  if (nextStatus === MEETUP_STATUS.FINDING) {
    await upsertContact(userId, openid, activityId, peerId, { status: CONTACT_STATUS.FINDING })
  }
  if (nextStatus === MEETUP_STATUS.MET) {
    await upsertContact(userId, openid, activityId, peerId, {
      status: CONTACT_STATUS.MET,
      lastMeetAt: new Date().toISOString().slice(0, 10),
    })
    await cancelOtherActiveMeetups(userId, peerId, meetup._id, activityId)
  }
  const updated = await db.collection('meetups').doc(meetup._id).get()
  return mapMeetup(updated.data)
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

async function createMeetupCard(payload) {
  const { peerUserId, time, pointId, point } = payload
  if (!peerUserId || !time || !pointId) {
    throw new AppError('缺少必填参数', 'VALIDATION_ERROR')
  }
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  if ((user.quotaUsed ?? 0) >= (user.quotaTotal ?? 5)) {
    throw new AppError('约见配额已用尽', 'QUOTA_EXCEEDED')
  }
  if (await hasOutgoingMeetup(user.id, peerUserId, activityId)) {
    throw new AppError('已向该用户发送约见卡', 'STATE_INVALID')
  }
  const peerUser = await db.collection('users').doc(peerUserId).get().catch(() => null)
  if (!peerUser || !peerUser.data) throw new AppError('对方用户不存在', 'NOT_FOUND')

  const points = await db.collection('meeting_points').where({ activityId }).get()
  const mp = points.data.find((p) => p._id === pointId)
  const id = await nextMeetupId()
  const seq = Number(String(id).replace(/\D/g, '')) || 1
  const codePrefix = pointId.replace(/^p/i, '').toUpperCase()
  const data = {
    _id: id,
    activityId,
    fromUserId: user.id,
    toUserId: peerUserId,
    fromOpenid: openid,
    toOpenid: peerUser.data.openid || '',
    status: MEETUP_STATUS.PENDING,
    time,
    pointId,
    point: point || (mp && mp.name) || '会合点',
    code: `${codePrefix}-${String(seq).padStart(2, '0')}`,
    createdAt: Date.now(),
    updatedAt: db.serverDate(),
  }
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
  return ok(mapMeetup(data))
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
  if (meetup.toUserId !== user.id && respondAction === 'accept') {
    /* either party may accept in rescheduled flow */
  }
  const next =
    respondAction === 'accept' ? MEETUP_STATUS.ACCEPTED : MEETUP_STATUS.REJECTED
  if (respondAction === 'accept' && meetup.status === MEETUP_STATUS.RESCHEDULED) {
    return ok(await updateMeetupStatus(meetup, MEETUP_STATUS.ACCEPTED, user.id, openid, activityId))
  }
  return ok(await updateMeetupStatus(meetup, next, user.id, openid, activityId))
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
