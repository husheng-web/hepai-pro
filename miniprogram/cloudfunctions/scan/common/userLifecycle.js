const crypto = require('crypto')
const { db } = require('./db')
const { cleanForDb } = require('./util')
const { isDemoPrimaryOpenid } = require('./demoSeed')

const DEFAULT_ACTIVITY_ID = 'act1'

/** seed 演示用户 u0-u7，不可作为孤儿用户删除 */
const PROTECTED_SEED_USER_IDS = new Set(['u0', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'])

function isEmptyOpenid(value) {
  return value == null || String(value).trim() === ''
}

function isProtectedSeedUserId(userId) {
  return PROTECTED_SEED_USER_IDS.has(String(userId))
}

function stableUserIdFromOpenid(openid) {
  const hash = crypto.createHash('md5').update(String(openid)).digest('hex').slice(0, 12)
  return `user_${hash}`
}

async function listUsersByOpenid(openid) {
  const res = await db.collection('users').where({ openid }).get()
  return res.data || []
}

async function warnDuplicateOpenids(openid) {
  const rows = await listUsersByOpenid(openid)
  if (rows.length > 1) {
    console.warn(
      '[userLifecycle] duplicate openid',
      openid,
      'user ids:',
      rows.map((r) => r._id),
    )
  }
  return rows
}

async function getUserByOpenid(openid) {
  const rows = await listUsersByOpenid(openid)
  if (rows.length > 1) {
    console.warn(
      '[userLifecycle] duplicate openid on lookup',
      openid,
      rows.map((r) => r._id),
    )
  }
  return rows[0] || null
}

async function getUserDocById(userId) {
  try {
    const res = await db.collection('users').doc(String(userId)).get()
    return res.data || null
  } catch (e) {
    return null
  }
}

async function tryGetU0() {
  return getUserDocById('u0')
}

async function touchUserLogin(doc, hints = {}) {
  const userId = doc._id != null ? String(doc._id) : ''
  if (!userId) throw new Error('用户记录缺少 _id')

  const patch = cleanForDb({
    updatedAt: db.serverDate(),
    lastLoginAt: db.serverDate(),
  })
  if (hints.nickName) patch.nickName = String(hints.nickName)
  if (hints.avatarUrl) patch.avatarUrl = String(hints.avatarUrl)

  await db.collection('users').doc(userId).update({ data: patch })
  return { ...doc, _id: userId, ...patch }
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

async function syncOpenidOnRelatedRecords(userId, openid, activityId) {
  const profiles = await db
    .collection('user_profiles')
    .where({ userId, activityId })
    .limit(1)
    .get()
  if (profiles.data[0]) {
    await db.collection('user_profiles').doc(profiles.data[0]._id).update({
      data: cleanForDb({ openid, updatedAt: db.serverDate() }),
    })
  }

  const members = await db
    .collection('activity_members')
    .where({ userId, activityId })
    .limit(1)
    .get()
  if (members.data[0]) {
    await db.collection('activity_members').doc(members.data[0]._id).update({
      data: cleanForDb({ openid, updatedAt: db.serverDate() }),
    })
  }
}

async function ensureActivityMember(activityId, userId, openid, opts = {}) {
  const res = await db
    .collection('activity_members')
    .where({ activityId, userId })
    .limit(1)
    .get()
  if (res.data && res.data.length) {
    await db.collection('activity_members').doc(res.data[0]._id).update({
      data: cleanForDb({ openid, updatedAt: db.serverDate() }),
    })
    return res.data[0]
  }
  const data = cleanForDb({
    activityId,
    userId,
    openid,
    role: opts.role || 'attendee',
    status: opts.status || 'active',
    joinedAt: db.serverDate(),
  })
  const addRes = await db.collection('activity_members').add({ data })
  return { _id: addRes._id, ...data }
}

async function bindOpenidToU0(openid, hints = {}) {
  const u0 = await tryGetU0()
  if (!u0) throw new Error('u0 不存在，无法绑定 openid')

  const activityId = u0.currentActivityId || DEFAULT_ACTIVITY_ID
  await db.collection('users').doc('u0').update({
    data: cleanForDb({
      openid,
      nickName: hints.nickName || u0.nickName || '',
      avatarUrl: hints.avatarUrl || u0.avatarUrl || '',
      updatedAt: db.serverDate(),
      lastLoginAt: db.serverDate(),
    }),
  })
  await syncOpenidOnRelatedRecords('u0', openid, activityId)
  await ensureActivityMember(activityId, 'u0', openid, { role: 'guest', status: 'active' })

  const updated = await getUserDocById('u0')
  return { ...updated, _id: 'u0' }
}

async function createSeedU0(openid, hints = {}) {
  const now = db.serverDate()
  const userData = cleanForDb({
    openid,
    nickName: hints.nickName || '新用户',
    avatarUrl: hints.avatarUrl || '',
    currentActivityId: DEFAULT_ACTIVITY_ID,
    onboardingDone: true,
    profileConfirmed: true,
    quotaUsed: 0,
    quotaTotal: 5,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
  })
  await db.collection('users').doc('u0').set({ data: userData })

  await upsertUserProfile('u0', openid, DEFAULT_ACTIVITY_ID, {
    name: hints.nickName || '新用户',
    company: '',
    title: '',
    supply: [],
    demand: [],
    matchScore: 0,
    outfitDesc: '',
  })
  await ensureActivityMember(DEFAULT_ACTIVITY_ID, 'u0', openid, {
    role: 'guest',
    status: 'active',
  })

  return { _id: 'u0', ...userData }
}

async function createRealUser(openid, hints = {}) {
  const userId = stableUserIdFromOpenid(openid)
  const existing = await getUserDocById(userId)
  if (existing) {
    return touchUserLogin(existing, hints)
  }

  const now = db.serverDate()
  const userData = cleanForDb({
    openid,
    nickName: hints.nickName || '',
    avatarUrl: hints.avatarUrl || '',
    currentActivityId: DEFAULT_ACTIVITY_ID,
    onboardingDone: false,
    profileConfirmed: false,
    quotaUsed: 0,
    quotaTotal: 5,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
  })

  await db.collection('users').doc(userId).set({ data: userData })

  await upsertUserProfile(userId, openid, DEFAULT_ACTIVITY_ID, {
    name: hints.nickName || '新用户',
    title: '',
    company: '',
    supply: [],
    demand: [],
    matchScore: 0,
    outfitDesc: '',
  })

  await ensureActivityMember(DEFAULT_ACTIVITY_ID, userId, openid, {
    role: 'attendee',
    status: 'active',
  })

  return { _id: userId, ...userData }
}

/**
 * 删除旧随机登录用户：仅删非 u0-u7 的孤儿账号。
 */
async function removeOrphanLoginUser(userId) {
  const id = String(userId)
  if (!id || isProtectedSeedUserId(id)) {
    console.warn('[userLifecycle] skip remove protected user', id)
    return false
  }

  const members = await db.collection('activity_members').where({ userId: id }).get()
  for (const m of members.data || []) {
    await db.collection('activity_members').doc(m._id).remove().catch(() => {})
  }

  const profiles = await db.collection('user_profiles').where({ userId: id }).get()
  for (const p of profiles.data || []) {
    await db.collection('user_profiles').doc(p._id).remove().catch(() => {})
  }

  await db.collection('users').doc(id).remove().catch(() => {})
  console.log('[userLifecycle] removed orphan login user', id)
  return true
}

/**
 * demo 主 openid：将 openid 归并到 u0，并删除占用 openid 的孤儿用户。
 */
async function migrateOpenidToU0(openid, hints = {}, orphanUserIds = []) {
  let u0 = await tryGetU0()
  if (!u0) {
    u0 = await createSeedU0(openid, hints)
  } else if (isEmptyOpenid(u0.openid)) {
    u0 = await bindOpenidToU0(openid, hints)
  } else if (String(u0.openid) === String(openid)) {
    u0 = await touchUserLogin({ ...u0, _id: 'u0' }, hints)
  } else {
    throw new Error('u0 已被其他 openid 占用，无法迁移')
  }

  for (const orphanId of orphanUserIds) {
    if (orphanId && String(orphanId) !== 'u0') {
      await removeOrphanLoginUser(orphanId)
    }
  }

  await warnDuplicateOpenids(openid)
  return u0
}

/**
 * demo 主 openid、无已有命中时：创建或绑定 u0。
 */
async function resolveDemoPrimaryNoHit(openid, hints = {}) {
  const u0 = await tryGetU0()
  if (!u0) {
    console.log('[userLifecycle] demo primary: creating seed u0')
    return createSeedU0(openid, hints)
  }
  if (isEmptyOpenid(u0.openid)) {
    console.log('[userLifecycle] demo primary: binding openid to empty u0')
    return bindOpenidToU0(openid, hints)
  }
  if (String(u0.openid) === String(openid)) {
    console.log('[userLifecycle] demo primary: u0 already has this openid')
    return touchUserLogin({ ...u0, _id: 'u0' }, hints)
  }
  console.warn(
    '[userLifecycle] demo primary: u0 taken by another openid, fallback to real user',
  )
  return createRealUser(openid, hints)
}

/**
 * 登录用户解析（白名单门控）：
 * - 仅 DEMO_PRIMARY_OPENID 可绑定 / 迁移 / 创建 u0
 * - 其他 openid 走 user_<hash> 三表创建
 */
async function resolveLoginUser(openid, hints = {}) {
  const demoPrimary = isDemoPrimaryOpenid(openid)
  const hits = await listUsersByOpenid(openid)

  if (hits.length > 1) {
    console.warn(
      '[userLifecycle] duplicate openid before resolve',
      openid,
      hits.map((r) => r._id),
    )
  }

  const u0Hit = hits.find((h) => String(h._id) === 'u0')
  if (u0Hit) {
    console.log('[userLifecycle] login hit u0')
    const orphans = hits.filter((h) => String(h._id) !== 'u0').map((h) => String(h._id))
    for (const orphanId of orphans) {
      await removeOrphanLoginUser(orphanId)
    }
    await warnDuplicateOpenids(openid)
    return touchUserLogin(u0Hit, hints)
  }

  const hit = hits[0] || null
  if (hit) {
    const hitId = String(hit._id)
    if (demoPrimary) {
      console.log('[userLifecycle] demo primary: migrating openid from orphan', hitId, 'to u0')
      return migrateOpenidToU0(openid, hints, [hitId])
    }
    console.log('[userLifecycle] login hit existing real user', hitId)
    return touchUserLogin(hit, hints)
  }

  if (demoPrimary) {
    return resolveDemoPrimaryNoHit(openid, hints)
  }

  console.log('[userLifecycle] create real user for non-demo openid')
  return createRealUser(openid, hints)
}

module.exports = {
  DEFAULT_ACTIVITY_ID,
  PROTECTED_SEED_USER_IDS,
  resolveLoginUser,
  getUserByOpenid,
  getUserDocById,
  touchUserLogin,
  upsertUserProfile,
  ensureActivityMember,
  stableUserIdFromOpenid,
  removeOrphanLoginUser,
  migrateOpenidToU0,
}
