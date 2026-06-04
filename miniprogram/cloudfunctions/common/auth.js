const { cloud, db } = require('./db')
const { AppError } = require('./response')
const { mapDoc } = require('./mappers')
const { cleanForDb, logSafe } = require('./util')

function getOpenId() {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) throw new AppError('未授权，请先登录', 'AUTH_UNAUTHORIZED')
  return OPENID
}

async function getUserByOpenid(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get()
  return res.data[0] || null
}

async function getUserById(userId) {
  try {
    const res = await db.collection('users').doc(userId).get()
    return res.data || null
  } catch (e) {
    return null
  }
}

async function requireUser() {
  const openid = getOpenId()
  let user = await getUserByOpenid(openid)
  if (!user) {
    try {
      const seed = await db.collection('users').doc('u0').get()
      if (seed.data && !seed.data.openid) {
        await db.collection('users').doc('u0').update({
          data: cleanForDb({
            openid,
            updatedAt: db.serverDate(),
            lastLoginAt: db.serverDate(),
          }),
        })
        user = { ...seed.data, openid }
      }
    } catch (e) {
      /* u0 not seeded */
    }
  }
  if (!user) {
    throw new AppError('用户不存在，请先调用 login', 'AUTH_UNAUTHORIZED')
  }
  return { openid, user: mapDoc(user) }
}

async function getProfile(userId, activityId) {
  if (!activityId) return null
  const res = await db
    .collection('user_profiles')
    .where({ userId, activityId })
    .limit(1)
    .get()
  return res.data[0] ? mapDoc(res.data[0]) : null
}

async function upsertProfile(userId, openid, activityId, patch) {
  const res = await db
    .collection('user_profiles')
    .where({ userId, activityId })
    .limit(1)
    .get()
  const data = {
    userId,
    openid,
    activityId,
    ...patch,
    updatedAt: db.serverDate(),
  }
  if (res.data.length) {
    await db.collection('user_profiles').doc(res.data[0]._id).update({ data })
    return { ...res.data[0], ...data, _id: res.data[0]._id }
  }
  data.createdAt = db.serverDate()
  data.supply = data.supply || []
  data.demand = data.demand || []
  const id = `${userId}_${activityId}`
  await db.collection('user_profiles').doc(id).set({ data: { _id: id, ...data } })
  return { _id: id, ...data }
}

function isMeetupParticipant(meetup, userId) {
  return meetup.fromUserId === userId || meetup.toUserId === userId
}

function assertMeetupParticipant(meetup, userId) {
  if (!isMeetupParticipant(meetup, userId)) {
    throw new AppError('无权访问该约见', 'AUTH_FORBIDDEN')
  }
}

function assertContactOwner(contact, ownerUserId) {
  if (contact.ownerUserId !== ownerUserId) {
    throw new AppError('无权访问该联系人', 'AUTH_FORBIDDEN')
  }
}

module.exports = {
  getOpenId,
  getUserByOpenid,
  upsertUserByOpenid,
  getUserById,
  requireUser,
  getProfile,
  upsertProfile,
  isMeetupParticipant,
  assertMeetupParticipant,
  assertContactOwner,
  cleanForDb,
}
