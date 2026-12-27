const { db, _ } = require('./db')
const { AppError } = require('./response')
const { cleanForDb } = require('./util')
const { mapDoc, mapUser, mapContact } = require('./mappers')
const { getProfile } = require('./auth')
const { CONTACT_STATUS, OUTGOING_ACTIVE_MEETUP } = require('./constants')
const { validateContactTransition } = require('./state')

function normalizeMeetupId(id) {
  if (id === '1') return 'm1'
  if (/^\d+$/.test(String(id))) return `m${id}`
  return String(id).replace(/^meetup-/, 'm')
}

async function getActivityById(activityId) {
  try {
    const res = await db.collection('activities').doc(activityId).get()
    return res.data ? mapDoc(res.data) : null
  } catch (e) {
    return null
  }
}

async function getActivityByInviteCode(inviteCode) {
  const res = await db.collection('activities').where({ inviteCode }).limit(1).get()
  return res.data[0] ? mapDoc(res.data[0]) : null
}

async function listActivitiesForUser(userId) {
  const members = await db.collection('activity_members').where({ userId }).get()
  const ids = members.data.map((m) => m.activityId)
  if (!ids.length) {
    const all = await db.collection('activities').where({ status: 'active' }).get()
    return all.data.map(mapDoc)
  }
  const activities = []
  for (const id of ids) {
    const a = await getActivityById(id)
    if (a) activities.push(a)
  }
  return activities
}

async function ensureActivityMember(activityId, userId, openid) {
  const res = await db
    .collection('activity_members')
    .where({ activityId, userId })
    .limit(1)
    .get()
  if (res.data.length) return mapDoc(res.data[0])
  const data = {
    activityId,
    userId,
    openid,
    role: 'guest',
    joinedAt: db.serverDate(),
  }
  const addRes = await db.collection('activity_members').add({
    data: cleanForDb(data),
  })
  return { _id: addRes._id, ...data }
}

async function getPeerProfile(peerUserId, activityId) {
  return getProfile(peerUserId, activityId)
}

async function getContact(ownerUserId, contactIdOrPeer) {
  const byId = await db
    .collection('contacts')
    .where({ ownerUserId, _id: contactIdOrPeer })
    .limit(1)
    .get()
  if (byId.data.length) return mapDoc(byId.data[0])
  const byPeer = await db
    .collection('contacts')
    .where({ ownerUserId, peerUserId: contactIdOrPeer })
    .limit(1)
    .get()
  return byPeer.data[0] ? mapDoc(byPeer.data[0]) : null
}

async function upsertContact(ownerUserId, ownerOpenid, activityId, peerUserId, patch) {
  let contact = await db
    .collection('contacts')
    .where({ ownerUserId, peerUserId, activityId })
    .limit(1)
    .get()
  contact = contact.data[0]

  const activity = await getActivityById(activityId)
  const profile = await getPeerProfile(peerUserId, activityId)
  const userRow = await db.collection('users').doc(peerUserId).get().catch(() => null)

  if (contact) {
    const nextStatus = patch.status
    if (nextStatus && nextStatus !== contact.status) {
      try {
        validateContactTransition(contact.status, nextStatus)
      } catch (_e) {
        console.log('[state] skip downgrade contactStatus', contact.status, '->', nextStatus)
        const data = cleanForDb({ ...patch, updatedAt: db.serverDate() })
        delete data.status
        if (Object.keys(data).length > 1) {
          await db.collection('contacts').doc(contact._id).update({ data })
        }
        return mapDoc(contact)
      }
    }
    const data = cleanForDb({ ...patch, updatedAt: db.serverDate() })
    if (nextStatus) data.status = nextStatus
    await db.collection('contacts').doc(contact._id).update({ data })
    const updated = await db.collection('contacts').doc(contact._id).get()
    return mapDoc(updated.data)
  }

  const id = `c_${peerUserId}`
  const p = profile || {}
  const u = userRow && userRow.data ? userRow.data : {}
  const data = cleanForDb({
    ownerUserId,
    ownerOpenid,
    peerUserId,
    activityId,
    status: patch.status || CONTACT_STATUS.UNKNOWN,
    intent: patch.intent || '',
    memo: patch.memo || '',
    lastMeetAt: patch.lastMeetAt || '',
    nextAction: patch.nextAction || '',
    followUpAt: patch.followUpAt || '',
    lastMeetupId: patch.lastMeetupId || '',
    createdAt: db.serverDate(),
    updatedAt: db.serverDate(),
  })
  await db.collection('contacts').doc(id).set({ data })
  const created = { _id: id, ...data }
  return mapDoc(created)
}

async function enrichContact(contact, activityId) {
  const raw = contact._id ? contact : { _id: contact.id, ...contact }
  const profile = await getPeerProfile(raw.peerUserId || raw.userId, activityId)
  const activity = await getActivityById(activityId)
  return mapContact(raw, profile, activity && activity.name)
}

function filterContactsByTab(contacts, tab) {
  const pending = ['unknown', 'favorited', 'meetup_sent', 'meetup_confirmed', 'finding']
  if (!tab || tab === 'all') return contacts
  if (tab === 'pending') return contacts.filter((c) => pending.includes(c.status))
  if (tab === 'progress') return contacts.filter((c) => c.status === 'progressing')
  if (tab === 'closed') return contacts.filter((c) => c.status === 'deal_closed')
  if (tab === 'none') return contacts.filter((c) => c.status === 'no_need')
  return contacts.filter((c) => c.status === tab)
}

async function hasOutgoingMeetup(fromUserId, peerUserId, activityId) {
  const res = await db
    .collection('meetups')
    .where({
      fromUserId,
      toUserId: peerUserId,
      activityId,
      status: _.in(OUTGOING_ACTIVE_MEETUP),
    })
    .limit(1)
    .get()
  return res.data.length > 0
}

async function nextMeetupId() {
  const res = await db.collection('meetups').field({ _id: true }).get()
  let max = 0
  for (const row of res.data) {
    const m = String(row._id).match(/^m(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `m${max + 1}`
}

async function nextFollowUpId() {
  return `fu_${Date.now()}`
}

async function getMatches(viewerId, activityId) {
  const res = await db
    .collection('matches')
    .where({ viewerId, activityId })
    .orderBy('rank', 'asc')
    .get()
  return res.data.map(mapDoc)
}

async function buildUserFromMatch(viewerId, activityId, matchRow) {
  const profile = await getProfile(matchRow.userId, activityId)
  if (!profile) return null
  const userDoc = await db.collection('users').doc(matchRow.userId).get().catch(() => null)
  const base = userDoc && userDoc.data ? mapDoc(userDoc.data) : { _id: matchRow.userId }
  return mapUser(
    base,
    profile
      ? { ...profile, matchScore: matchRow.matchScore, reason: matchRow.reason || profile.reason }
      : {
          matchScore: matchRow.matchScore,
          reason: matchRow.reason,
          name: '',
          company: '',
          title: '',
          supply: [],
          demand: [],
        },
  )
}

module.exports = {
  normalizeMeetupId,
  getActivityById,
  getActivityByInviteCode,
  listActivitiesForUser,
  ensureActivityMember,
  getContact,
  upsertContact,
  enrichContact,
  filterContactsByTab,
  hasOutgoingMeetup,
  nextMeetupId,
  nextFollowUpId,
  getMatches,
  buildUserFromMatch,
}
