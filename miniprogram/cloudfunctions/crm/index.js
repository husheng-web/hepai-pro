console.log('[crm] function loaded')

const {
  db,
  ok,
  fail,
  AppError,
  requireUser,
  getProfile,
  mapMeetup,
  mapFollowUp,
  mapUser,
  CONTACT_STATUS,
  FOLLOWUP_STATUS,
  MEETUP_STATUS,
  validateContactTransition,
  validateFollowUpTransition,
  assertContactOwner,
  normalizeMeetupId,
  upsertContact,
  enrichContact,
  filterContactsByTab,
  nextFollowUpId,
  cleanForDb,
  createMain,
} = require('./common')

const crmHandler = createMain(
  {
    getContacts: (p) => getContacts(p),
    getContactDetail: (p) => getContactDetail(p),
    saveMemo: (p) => saveMemo(p),
    createMemo: (p) => saveMemo(p),
    getFollowUps: () => getFollowUps(),
    updateFollowUp: (p) => updateFollowUp(p),
    markFollowUpDone: (p) => markFollowUpDone(p),
    updateContactStatus: (p) => updateContactStatus(p),
    markProgressing: (p) => markProgressing(p),
    markDealClosed: (p) => markDealClosed(p),
    markNoNeed: (p) => markNoNeed(p),
    createFollowUp: (p) => createFollowUp(p),
  },
  'crm',
  'CRM_ERROR',
)

exports.main = async (event = {}, context = {}) => {
  console.log('[crm] main called', event?.action)
  try {
    const result = await crmHandler(event, context)
    return result != null
      ? result
      : {
          success: false,
          ok: false,
          data: {},
          code: 'CRM_ERROR',
          message: 'CRM 服务暂时不可用',
        }
  } catch (err) {
    console.error('[crm] fatal', err)
    return {
      success: false,
      ok: false,
      data: {},
      code: 'CRM_ERROR',
      message: 'CRM 服务暂时不可用',
    }
  }
}

async function getContacts(payload) {
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const res = await db
    .collection('contacts')
    .where({ ownerUserId: user.id, activityId })
    .get()
  const enriched = []
  for (const c of res.data) {
    enriched.push(await enrichContact(c, activityId))
  }
  return ok(filterContactsByTab(enriched, payload.tab))
}

async function getContactDetail(payload) {
  const { contactId } = payload
  if (!contactId) throw new AppError('contactId 不能为空', 'VALIDATION_ERROR')
  const { user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const res = await db
    .collection('contacts')
    .where({
      ownerUserId: user.id,
      _id: contactId,
    })
    .limit(1)
    .get()
  let contact = res.data[0]
  if (!contact) {
    const byPeer = await db
      .collection('contacts')
      .where({ ownerUserId: user.id, peerUserId: contactId })
      .limit(1)
      .get()
    contact = byPeer.data[0]
  }
  if (!contact) throw new AppError('联系人不存在', 'NOT_FOUND')
  const detail = await enrichContact(contact, activityId)
  const profile = await getProfile(contact.peerUserId, activityId)
  const userDoc = await db.collection('users').doc(contact.peerUserId).get().catch(() => null)
  const peer = userDoc && userDoc.data ? mapUser({ _id: contact.peerUserId, ...userDoc.data }, profile) : null
  return ok({ ...detail, peer })
}

async function saveMemo(payload) {
  const { meetupId, intent, actions, followUpAt, note } = payload
  if (!meetupId) throw new AppError('meetupId 不能为空', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const id = normalizeMeetupId(meetupId)
  const meetupRes = await db.collection('meetups').doc(id).get()
  if (!meetupRes.data) throw new AppError('约见不存在', 'NOT_FOUND')
  const meetup = meetupRes.data
  const peerId = meetup.fromUserId === user.id ? meetup.toUserId : meetup.fromUserId
  const actionList = Array.isArray(actions) ? actions : []
  const contact = await upsertContact(user.id, openid, activityId, peerId, {
    status: CONTACT_STATUS.FOLLOW_PENDING,
    memo: note || '',
    intent: intent || '',
    nextAction: actionList[0] || (note && note.slice(0, 20)) || '',
    followUpAt: followUpAt || '',
  })
  const fuId = await nextFollowUpId()
  await db.collection('follow_ups').doc(fuId).set({
    data: cleanForDb({
      contactId: contact.id || contact._id,
      userId: user.id,
      openid,
      activityId,
      peerUserId: peerId,
      action: actionList[0] || (note && note.slice(0, 20)) || '跟进',
      dueAt: followUpAt || '',
      status: FOLLOWUP_STATUS.TODO,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    }),
  })
  const memoId = `memo_${Date.now()}`
  await db.collection('memos').doc(memoId).set({
    data: cleanForDb({
      meetupId: id,
      contactId: contact.id || contact._id,
      userId: user.id,
      openid,
      activityId,
      intent: intent || '',
      actions: actionList,
      followUpAt: followUpAt || '',
      note: note || '',
      createdAt: Date.now(),
      updatedAt: db.serverDate(),
    }),
  })
  if (meetup.status !== MEETUP_STATUS.MET) {
    await db.collection('meetups').doc(id).update({
      data: { status: MEETUP_STATUS.MET, updatedAt: db.serverDate() },
    })
  }
  const updatedMeetup = await db.collection('meetups').doc(id).get()
  return ok({
    meetup: mapMeetup(updatedMeetup.data),
    contactId: contact.id || contact._id,
  })
}

async function getFollowUps() {
  const { user } = await requireUser()
  const res = await db.collection('follow_ups').where({ userId: user.id }).get()
  const list = []
  for (const f of res.data) {
    const contactRes = await db.collection('contacts').doc(f.contactId).get().catch(() => null)
    const targetName =
      contactRes && contactRes.data
        ? (await getProfile(contactRes.data.peerUserId, user.currentActivityId))?.name || ''
        : ''
    list.push({ ...mapFollowUp(f), targetName })
  }
  return ok(list)
}

async function updateFollowUp(payload) {
  const { followUpId, action, dueAt, status } = payload
  if (!followUpId) throw new AppError('followUpId 不能为空', 'VALIDATION_ERROR')
  const { user } = await requireUser()
  const res = await db.collection('follow_ups').doc(followUpId).get()
  if (!res.data || res.data.userId !== user.id) {
    throw new AppError('跟进任务不存在', 'NOT_FOUND')
  }
  if (status) validateFollowUpTransition(res.data.status, status)
  const data = { updatedAt: db.serverDate() }
  if (action) data.action = action
  if (dueAt) data.dueAt = dueAt
  if (status) data.status = status
  await db.collection('follow_ups').doc(followUpId).update({ data })
  const updated = await db.collection('follow_ups').doc(followUpId).get()
  if (status === FOLLOWUP_STATUS.PROGRESSING) {
    await db.collection('contacts').doc(res.data.contactId).update({
      data: { status: CONTACT_STATUS.PROGRESSING, updatedAt: db.serverDate() },
    })
  }
  return ok(mapFollowUp(updated.data))
}

async function markFollowUpDone(payload) {
  return updateFollowUp({ ...payload, status: FOLLOWUP_STATUS.DONE })
}

async function updateContactStatus(payload) {
  const { contactId, status } = payload
  if (!contactId || !status) throw new AppError('参数不完整', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const contact = await getContactDoc(user.id, contactId)
  assertContactOwner(contact, user.id)
  validateContactTransition(contact.status, status)
  await db.collection('contacts').doc(contact._id).update({
    data: { status, updatedAt: db.serverDate() },
  })
  if (status === CONTACT_STATUS.DEAL_CLOSED) {
    await db
      .collection('follow_ups')
      .where({ contactId: contact._id })
      .update({ data: { status: FOLLOWUP_STATUS.CLOSED, updatedAt: db.serverDate() } })
      .catch(() => {})
  }
  const updated = await db.collection('contacts').doc(contact._id).get()
  return ok(await enrichContact(updated.data, activityId))
}

async function markProgressing(payload) {
  return updateContactStatus({ contactId: payload.contactId, status: CONTACT_STATUS.PROGRESSING })
}

async function markDealClosed(payload) {
  return updateContactStatus({ contactId: payload.contactId, status: CONTACT_STATUS.DEAL_CLOSED })
}

async function markNoNeed(payload) {
  return updateContactStatus({ contactId: payload.contactId, status: CONTACT_STATUS.NO_NEED })
}

async function createFollowUp(payload) {
  const { contactId, action, dueAt } = payload
  if (!contactId || !action) throw new AppError('参数不完整', 'VALIDATION_ERROR')
  const { openid, user } = await requireUser()
  const activityId = user.currentActivityId || 'act1'
  const contact = await getContactDoc(user.id, contactId)
  assertContactOwner(contact, user.id)
  const fuId = await nextFollowUpId()
  await db.collection('follow_ups').doc(fuId).set({
    data: cleanForDb({
      contactId: contact._id,
      userId: user.id,
      openid,
      activityId,
      peerUserId: contact.peerUserId,
      action,
      dueAt: dueAt || '',
      status: FOLLOWUP_STATUS.TODO,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    }),
  })
  await db.collection('contacts').doc(contact._id).update({
    data: { nextAction: action, followUpAt: dueAt || '', updatedAt: db.serverDate() },
  })
  const fu = await db.collection('follow_ups').doc(fuId).get()
  return ok(mapFollowUp(fu.data))
}

async function getContactDoc(ownerUserId, contactId) {
  const byId = await db.collection('contacts').doc(contactId).get().catch(() => null)
  if (byId && byId.data && byId.data.ownerUserId === ownerUserId) return byId.data
  const res = await db
    .collection('contacts')
    .where({ ownerUserId, peerUserId: contactId })
    .limit(1)
    .get()
  if (!res.data[0]) throw new AppError('联系人不存在', 'NOT_FOUND')
  return res.data[0]
}
