const statusUtil = require('../constants/status')
const STORAGE_KEY = 'hepai_mock_store_v1'

const CURRENT_USER = {
  id: 'u0',
  name: '李明',
  company: '和拍科技',
  title: '产品经理',
  matchScore: 92,
  creditScore: 88,
  quotaUsed: 1,
  quotaTotal: 5,
  supply: ['产品策略', 'AI 工具', '品牌设计'],
  demand: ['企业客户', '出海渠道', '投资人'],
  outfitDesc: '深蓝色西装，白色衬衫',
  avatar: ''
}

const ACTIVITY = {
  id: 'act1',
  name: 'IXDC 2026 国际体验设计大会',
  inviteCode: 'IXDC2026'
}

const USERS = [
  CURRENT_USER,
  {
    id: 'u1',
    name: '王芳',
    company: '星河资本',
    title: '投资总监',
    matchScore: 94,
    creditScore: 91,
    supply: ['早期投资', '产业资源'],
    demand: ['AI 产品', '设计团队'],
    reason: '都在关注 AI + 设计交叉领域',
    outfitDesc: '米色风衣，黑色短靴'
  },
  {
    id: 'u2',
    name: '陈磊',
    company: '云途出海',
    title: '商务 VP',
    matchScore: 89,
    creditScore: 86,
    supply: ['出海渠道', '本地化运营'],
    demand: ['SaaS 产品', '品牌合作'],
    reason: '你的供给与其需求高度匹配',
    outfitDesc: '灰色 Polo，休闲西裤'
  },
  {
    id: 'u3',
    name: '赵静',
    company: '未来制造',
    title: '品牌总监',
    matchScore: 87,
    creditScore: 90,
    supply: ['品牌设计', '视觉体系'],
    demand: ['产品策略', '数字化工具'],
    reason: '同场活动嘉宾，行业互补',
    outfitDesc: '红色丝巾，白色套装'
  },
  {
    id: 'u4',
    name: '周航',
    company: '智链科技',
    title: 'CTO',
    matchScore: 85,
    creditScore: 84,
    supply: ['技术架构', 'AI 落地'],
    demand: ['商务拓展', '行业案例'],
    reason: '技术 + 商务组合价值高',
    outfitDesc: '黑色夹克，牛仔裤'
  }
]

const RECOMMENDATIONS = USERS.filter(u => u.id !== CURRENT_USER.id).map(u => ({
  ...u,
  reason: u.reason || 'AI 推荐高匹配人脉'
}))

const MEETING_POINTS = [
  { id: 'p1', name: 'A区咖啡吧立牌旁' },
  { id: 'p2', name: 'B区主论坛签到处' },
  { id: 'p3', name: 'C区展商交流区' }
]

const ICEBREAKERS = [
  '听说您也在关注 AI 产品化，想请教一下您的看法',
  '我们都在做 B 端 SaaS，很想交流一下获客经验',
  '您对这次大会哪个议题最感兴趣？'
]

const DEFAULT_CONTACTS = [
  {
    id: 'c1',
    userId: 'u2',
    name: '陈磊',
    company: '云途出海',
    title: '商务 VP',
    status: statusUtil.CONTACT_STATUS.PROGRESSING,
    intent: 'follow',
    memo: '对出海渠道合作有兴趣',
    lastMeetAt: '2026-05-24',
    activityName: ACTIVITY.name,
    demand: '出海渠道合作',
    supply: 'SaaS 产品对接',
    nextAction: '发送合作方案',
    followUpAt: '2026-05-28'
  },
  {
    id: 'c2',
    userId: 'u3',
    name: '赵静',
    company: '未来制造',
    title: '品牌总监',
    status: statusUtil.CONTACT_STATUS.FOLLOW_PENDING,
    intent: 'hot',
    memo: '',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: ''
  }
]

const DEFAULT_MEETUPS = [
  {
    id: 'm0',
    fromUserId: 'u3',
    toUserId: CURRENT_USER.id,
    status: statusUtil.MEETUP_STATUS.PENDING,
    time: '今天 15:30',
    point: 'C区展商交流区',
    pointId: 'p3',
    code: 'C-05',
    createdAt: Date.now() - 7200000
  },
  {
    id: 'm1',
    fromUserId: 'u1',
    toUserId: CURRENT_USER.id,
    status: statusUtil.MEETUP_STATUS.ACCEPTED,
    time: '今天 14:30',
    point: 'A区咖啡吧立牌旁',
    pointId: 'p1',
    code: 'A-27',
    createdAt: Date.now() - 3600000
  },
  {
    id: 'm2',
    fromUserId: CURRENT_USER.id,
    toUserId: 'u4',
    status: statusUtil.MEETUP_STATUS.PENDING,
    time: '今天 16:00',
    point: 'B区主论坛签到处',
    pointId: 'p2',
    code: 'B-13',
    createdAt: Date.now() - 1800000
  }
]

const DEFAULT_FOLLOWUPS = [
  {
    id: 'fu1',
    contactId: 'c1',
    userId: 'u2',
    action: '发送合作方案',
    dueAt: '2026-05-28',
    status: statusUtil.FOLLOWUP_STATUS.TODO
  }
]

let memoryStore = null

function normalizeStore(store) {
  store.meetups = (store.meetups || []).map(m => ({
    ...m,
    status: statusUtil.normalizeMeetupStatus(m.status)
  }))
  store.contacts = (store.contacts || []).map(c => ({
    ...c,
    status: statusUtil.normalizeContactStatus(c.status),
    activityName: c.activityName || ACTIVITY.name
  }))
  store.memos = store.memos || []
  store.favorites = store.favorites || []
  store.followUps = store.followUps || DEFAULT_FOLLOWUPS.slice()
  store.meetupSeq = store.meetupSeq || 4
  return store
}

function loadStore() {
  if (memoryStore) return memoryStore
  try {
    const stored = wx.getStorageSync(STORAGE_KEY)
    if (stored && typeof stored === 'object') {
      memoryStore = normalizeStore(stored)
      return memoryStore
    }
  } catch (e) {
    // ignore
  }
  memoryStore = normalizeStore({
    meetups: DEFAULT_MEETUPS.slice(),
    contacts: DEFAULT_CONTACTS.slice(),
    memos: [],
    favorites: [],
    followUps: DEFAULT_FOLLOWUPS.slice(),
    meetupSeq: 4
  })
  return memoryStore
}

function saveStore(store) {
  memoryStore = store
  try {
    wx.setStorageSync(STORAGE_KEY, store)
  } catch (e) {
    // ignore
  }
}

function getCurrentUser() {
  return { ...CURRENT_USER }
}

function getUser(id) {
  const user = USERS.find(u => u.id === id)
  return user ? { ...user } : null
}

function getRecommendations() {
  return RECOMMENDATIONS.map(u => ({ ...u }))
}

function enrichMeetup(meetup) {
  const current = getCurrentUser()
  const isSent = meetup.fromUserId === current.id
  const peerId = isSent ? meetup.toUserId : meetup.fromUserId
  const peer = getUser(peerId)
  const status = statusUtil.normalizeMeetupStatus(meetup.status)
  return {
    ...meetup,
    status,
    direction: isSent ? 'sent' : 'received',
    targetName: peer ? peer.name : '未知用户',
    peerId,
    peer,
    statusLabel: statusUtil.getMeetupLabel(status),
    statusClass: statusUtil.getMeetupClass(status)
  }
}

function enrichContact(contact) {
  const status = statusUtil.normalizeContactStatus(contact.status)
  return {
    ...contact,
    status,
    statusLabel: statusUtil.getContactLabel(status),
    statusClass: statusUtil.getContactClass(status)
  }
}

function enrichFollowUp(item) {
  return {
    ...item,
    statusLabel: statusUtil.getFollowUpLabel(item.status),
    targetName: getUser(item.userId) ? getUser(item.userId).name : '未知'
  }
}

function upsertContactByUserId(userId, patch) {
  const store = loadStore()
  const contacts = store.contacts || []
  const user = getUser(userId)
  const idx = contacts.findIndex(c => c.userId === userId)
  const base = idx >= 0 ? contacts[idx] : {
    id: 'c_' + Date.now(),
    userId,
    name: user ? user.name : '未知',
    company: user ? user.company : '',
    title: user ? user.title : '',
    status: statusUtil.CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: ''
  }
  const next = enrichContact({ ...base, ...patch })
  if (idx >= 0) contacts[idx] = next
  else contacts.unshift(next)
  store.contacts = contacts
  saveStore(store)
  return next
}

function syncContactForMeetup(meetup, contactStatus) {
  const current = getCurrentUser()
  const peerId = meetup.fromUserId === current.id ? meetup.toUserId : meetup.fromUserId
  return upsertContactByUserId(peerId, { status: contactStatus })
}

function getMeetups() {
  const store = loadStore()
  return (store.meetups || []).map(enrichMeetup)
}

function getMeetup(id) {
  return getMeetups().find(m => m.id === id) || null
}

function updateMeetupInStore(id, patch) {
  const store = loadStore()
  store.meetups = (store.meetups || []).map(m => {
    if (m.id !== id) return m
    return { ...m, ...patch, status: patch.status ? statusUtil.normalizeMeetupStatus(patch.status) : m.status }
  })
  saveStore(store)
  return getMeetup(id)
}

function updateMeetupStatus(id, status) {
  return updateMeetupInStore(id, { status: statusUtil.normalizeMeetupStatus(status) })
}

function acceptMeetup(id) {
  const meetup = getMeetup(id)
  if (!meetup || !statusUtil.canAcceptMeetup(meetup.status)) return null
  updateMeetupInStore(id, { status: statusUtil.MEETUP_STATUS.ACCEPTED })
  syncContactForMeetup(meetup, statusUtil.CONTACT_STATUS.MEETUP_CONFIRMED)
  return getMeetup(id)
}

function rejectMeetup(id) {
  const meetup = getMeetup(id)
  if (!meetup || !statusUtil.canRejectMeetup(meetup.status)) return null
  updateMeetupInStore(id, { status: statusUtil.MEETUP_STATUS.REJECTED })
  return getMeetup(id)
}

function rescheduleMeetup(id, payload) {
  const meetup = getMeetup(id)
  if (!meetup || !statusUtil.canRescheduleMeetup(meetup.status)) return null
  updateMeetupInStore(id, {
    status: statusUtil.MEETUP_STATUS.RESCHEDULED,
    time: payload.time || meetup.time,
    point: payload.point || meetup.point,
    pointId: payload.pointId || meetup.pointId
  })
  return getMeetup(id)
}

function startFinding(id) {
  const meetup = getMeetup(id)
  if (!meetup || !statusUtil.canEnterFinding(meetup.status)) return null
  if (statusUtil.isMeetupBlocked(meetup.status)) return null
  updateMeetupInStore(id, { status: statusUtil.MEETUP_STATUS.FINDING })
  syncContactForMeetup(meetup, statusUtil.CONTACT_STATUS.FINDING)
  return getMeetup(id)
}

function confirmMet(id) {
  const meetup = getMeetup(id)
  if (!meetup || !statusUtil.canMarkMet(meetup.status)) return null
  updateMeetupInStore(id, { status: statusUtil.MEETUP_STATUS.MET })
  syncContactForMeetup(meetup, statusUtil.CONTACT_STATUS.MET)
  return getMeetup(id)
}

function markMissed(id) {
  const meetup = getMeetup(id)
  if (!meetup) return null
  updateMeetupInStore(id, { status: statusUtil.MEETUP_STATUS.MISSED })
  syncContactForMeetup(meetup, statusUtil.CONTACT_STATUS.UNKNOWN)
  return getMeetup(id)
}

function createMeetup(payload) {
  const store = loadStore()
  const current = getCurrentUser()
  const seq = store.meetupSeq || 1
  const codePrefix = (payload.pointId || 'p1').replace('p', '').toUpperCase()
  const meetup = {
    id: 'm' + seq,
    fromUserId: current.id,
    toUserId: payload.toUserId,
    status: statusUtil.MEETUP_STATUS.PENDING,
    time: payload.time || '今天 15:00',
    point: payload.point || MEETING_POINTS[0].name,
    pointId: payload.pointId || MEETING_POINTS[0].id,
    code: codePrefix + '-' + (10 + seq),
    createdAt: Date.now()
  }
  store.meetupSeq = seq + 1
  store.meetups = [meetup, ...(store.meetups || [])]
  saveStore(store)
  upsertContactByUserId(payload.toUserId, { status: statusUtil.CONTACT_STATUS.MEETUP_SENT })
  return enrichMeetup(meetup)
}

function favoriteUser(userId) {
  const store = loadStore()
  const favorites = store.favorites || []
  if (favorites.indexOf(userId) < 0) favorites.push(userId)
  store.favorites = favorites
  saveStore(store)
  return upsertContactByUserId(userId, { status: statusUtil.CONTACT_STATUS.FAVORITED })
}

function isFavorited(userId) {
  const store = loadStore()
  return (store.favorites || []).indexOf(userId) >= 0
}

function getContacts(filterKey) {
  let list = loadStore().contacts || []
  list = list.map(enrichContact)
  if (!filterKey || filterKey === 'all') return list
  return list.filter(c => c.status === filterKey)
}

function getContact(id) {
  const contact = (loadStore().contacts || []).map(enrichContact).find(c => c.id === id || c.userId === id)
  if (contact) {
    const memos = getMemosByUserId(contact.userId)
    const followUps = getFollowUpsByContactId(contact.id)
    return { ...contact, memos, followUps }
  }
  const user = getUser(id)
  if (!user) return null
  return enrichContact({
    id: 'c_' + user.id,
    userId: user.id,
    name: user.name,
    company: user.company,
    title: user.title,
    status: statusUtil.CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: '',
    memos: [],
    followUps: []
  })
}

function updateContactStatus(contactId, status) {
  const store = loadStore()
  const contacts = (store.contacts || []).map(c => {
    if (c.id !== contactId && c.userId !== contactId) return c
    return { ...c, status: statusUtil.normalizeContactStatus(status) }
  })
  store.contacts = contacts
  saveStore(store)
  return getContact(contactId)
}

function getMemosByUserId(userId) {
  return (loadStore().memos || []).filter(m => m.userId === userId)
}

function getFollowUps() {
  return (loadStore().followUps || []).map(enrichFollowUp)
}

function getFollowUpsByContactId(contactId) {
  return getFollowUps().filter(f => f.contactId === contactId)
}

function createFollowUp(contactId, payload) {
  const store = loadStore()
  const contact = getContact(contactId)
  if (!contact) return null
  const item = {
    id: 'fu_' + Date.now(),
    contactId: contact.id,
    userId: contact.userId,
    action: payload.action || '跟进',
    dueAt: payload.dueAt || '',
    status: payload.status || statusUtil.FOLLOWUP_STATUS.TODO,
    createdAt: Date.now()
  }
  store.followUps = [item, ...(store.followUps || [])]
  saveStore(store)
  return enrichFollowUp(item)
}

function updateFollowUp(id, payload) {
  const store = loadStore()
  store.followUps = (store.followUps || []).map(f => {
    if (f.id !== id) return f
    return { ...f, ...payload }
  })
  saveStore(store)
  return enrichFollowUp((store.followUps || []).find(f => f.id === id))
}

function saveMemo(payload) {
  if (!payload.userId) return null

  const store = loadStore()
  const memo = {
    id: 'memo_' + Date.now(),
    meetupId: payload.meetupId || '',
    userId: payload.userId,
    intent: payload.intent || 'follow',
    demand: payload.demand || '',
    supply: payload.supply || '',
    nextAction: payload.nextAction || '',
    followUpAt: payload.followUpAt || '',
    note: payload.note || '',
    createdAt: Date.now()
  }
  store.memos = [memo, ...(store.memos || [])]
  saveStore(store)

  const contact = upsertContactByUserId(payload.userId, {
    status: statusUtil.CONTACT_STATUS.FOLLOW_PENDING,
    intent: payload.intent,
    memo: payload.note || payload.demand || '',
    demand: payload.demand || '',
    supply: payload.supply || '',
    nextAction: payload.nextAction || '',
    followUpAt: payload.followUpAt || '',
    lastMeetAt: new Date().toISOString().slice(0, 10)
  })

  if (payload.meetupId) {
    updateMeetupInStore(payload.meetupId, { status: statusUtil.MEETUP_STATUS.MET })
  }

  createFollowUp(contact.id, {
    action: payload.nextAction || '跟进联系人',
    dueAt: payload.followUpAt || '',
    status: statusUtil.FOLLOWUP_STATUS.TODO
  })

  return { memo, contact: getContact(contact.id) }
}

function getStats() {
  const meetups = getMeetups()
  const contacts = getContacts()
  const current = getCurrentUser()
  const pendingMeetups = meetups.filter(m => m.direction === 'received' && m.status === statusUtil.MEETUP_STATUS.PENDING).length
  const acceptedMeetups = meetups.filter(m => m.status === statusUtil.MEETUP_STATUS.ACCEPTED || m.status === statusUtil.MEETUP_STATUS.FINDING).length
  const followPending = contacts.filter(c => c.status === statusUtil.CONTACT_STATUS.FOLLOW_PENDING).length
  return {
    recommendations: getRecommendations().length,
    pendingMeetups,
    acceptedMeetups,
    followPending,
    followups: followPending
  }
}

function getHomeStats() {
  return getStats()
}

module.exports = {
  CURRENT_USER,
  ACTIVITY,
  USERS,
  RECOMMENDATIONS,
  MEETING_POINTS,
  ICEBREAKERS,
  MEETUPS: DEFAULT_MEETUPS,
  CONTACTS: DEFAULT_CONTACTS,
  MEMOS: [],
  getCurrentUser,
  getRecommendations,
  getUser,
  createMeetup,
  getMeetups,
  getMeetup,
  updateMeetupStatus,
  acceptMeetup,
  rejectMeetup,
  rescheduleMeetup,
  startFinding,
  confirmMet,
  markMissed,
  favoriteUser,
  isFavorited,
  updateContactStatus,
  createFollowUp,
  updateFollowUp,
  getFollowUps,
  saveMemo,
  getContacts,
  getContact,
  getStats,
  getHomeStats
}
