/**
 * Map CloudBase documents to API shapes (_id → id, dates → ms).
 */

function toMs(value) {
  if (value == null) return undefined
  if (typeof value === 'number') return value
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'object' && value.constructor && value.constructor.name === 'ServerDate') {
    return Date.now()
  }
  if (typeof value === 'object' && value.$date) {
    return new Date(value.$date).getTime()
  }
  const parsed = Date.parse(String(value))
  return Number.isNaN(parsed) ? undefined : parsed
}

function docId(doc) {
  if (!doc) return undefined
  return doc._id || doc.id
}

function mapDoc(doc, extra) {
  if (!doc) return null
  const { _id, _openid, ...rest } = doc
  const out = { id: _id, ...rest, ...extra }
  if (out.createdAt !== undefined) out.createdAt = toMs(out.createdAt) ?? out.createdAt
  if (out.updatedAt !== undefined) out.updatedAt = toMs(out.updatedAt) ?? out.updatedAt
  if (out.joinedAt !== undefined) out.joinedAt = toMs(out.joinedAt) ?? out.joinedAt
  return out
}

function mapUser(doc, profile) {
  if (!doc) return null
  const base = mapDoc(doc)
  const p = profile || {}
  return {
    id: base.id,
    name: p.name || base.nickName || '',
    nameEn: p.nameEn,
    company: p.company || '',
    title: p.title || '',
    matchScore: p.matchScore ?? base.matchScore ?? 0,
    creditScore: base.creditScore,
    avatar: p.avatarUrl || p.avatar || base.avatarUrl,
    supply: p.supply || [],
    demand: p.demand || [],
    industry: p.industry,
    summary: p.summary,
    reason: p.reason,
    outfitDesc: p.outfitDesc,
    quotaUsed: base.quotaUsed,
    quotaTotal: base.quotaTotal,
  }
}

function mapActivity(doc) {
  if (!doc) return null
  const a = mapDoc(doc)
  return { id: a.id, name: a.name, inviteCode: a.inviteCode, meta: a.meta }
}

function mapMeetup(doc) {
  if (!doc) return null
  const m = mapDoc(doc)
  return {
    id: m.id,
    fromUserId: m.fromUserId,
    toUserId: m.toUserId,
    status: m.status === 'confirmed' ? 'accepted' : m.status,
    time: m.time,
    point: m.point,
    pointId: m.pointId,
    code: m.code,
    createdAt: m.createdAt,
    openingTopic: m.openingTopic,
  }
}

function mapContact(doc, profile, activityName) {
  if (!doc) return null
  const c = mapDoc(doc)
  const p = profile || {}
  return {
    id: c.id,
    userId: c.peerUserId || c.userId,
    name: p.name || c.name || '',
    company: p.company || c.company || '',
    title: p.title || c.title || '',
    status: c.status,
    intent: c.intent || '',
    memo: c.memo || '',
    lastMeetAt: c.lastMeetAt || '',
    activityName: activityName || c.activityName || '',
    demand: Array.isArray(p.demand) ? p.demand.join('、') : (c.demand || p.demand || ''),
    supply: Array.isArray(p.supply) ? p.supply.join('、') : (c.supply || p.supply || ''),
    nextAction: c.nextAction || '',
    followUpAt: c.followUpAt || '',
    avatar: p.avatarUrl || p.avatar || c.avatar,
  }
}

function mapFollowUp(doc) {
  if (!doc) return null
  const f = mapDoc(doc)
  return {
    id: f.id,
    contactId: f.contactId,
    userId: f.peerUserId || f.userId,
    action: f.action,
    dueAt: f.dueAt,
    status: f.status,
  }
}

function mapMeetingPoint(doc) {
  if (!doc) return null
  const p = mapDoc(doc)
  return { id: p.id, name: p.name, walkMinutes: p.walkMinutes }
}

function mapMemo(doc) {
  if (!doc) return null
  const m = mapDoc(doc)
  return {
    id: m.id,
    meetupId: m.meetupId,
    contactId: m.contactId,
    userId: m.peerUserId || m.userId,
    intent: m.intent,
    actions: m.actions || [],
    followUpAt: m.followUpAt,
    note: m.note || '',
    createdAt: m.createdAt,
  }
}

module.exports = {
  toMs,
  docId,
  mapDoc,
  mapUser,
  mapActivity,
  mapMeetup,
  mapContact,
  mapFollowUp,
  mapMeetingPoint,
  mapMemo,
}
