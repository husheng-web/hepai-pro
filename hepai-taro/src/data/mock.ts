import { assets } from '../constants/assets'
import { getFigmaContactDetail } from './crmFigmaMock'
import type { Contact, FollowUp, Meetup, MeetingPoint, User } from '../types/domain'
import {
  CONTACT_STATUS,
  CRM_TAB,
  FOLLOWUP_STATUS,
  MEETUP_STATUS,
  normalizeContactStatus,
  normalizeMeetupStatus,
  getContactClass,
  getContactLabel,
  getFollowUpLabel,
  getMeetupClass,
  getMeetupLabel,
  type ContactStatus,
} from '../constants/status'

export type { Contact, FollowUp, Meetup, MeetingPoint, User } from '../types/domain'

export const CURRENT_USER: User = {
  id: 'u0',
  name: '李明',
  company: '和拍科技',
  title: '产品经理',
  matchScore: 92,
  creditScore: 88,
  supply: ['产品策略', 'AI 工具', '品牌设计'],
  demand: ['企业客户', '出海渠道', '投资人'],
  outfitDesc: '深蓝色西装，白色衬衫',
  avatar: assets.avatars.liMingxuan,
  quotaUsed: 2,
  quotaTotal: 5,
}

export const ACTIVITY = {
  id: 'act1',
  name: 'IXDC 2026 国际体验设计大会',
  inviteCode: 'IXDC2026',
}

export const USERS: User[] = [
  CURRENT_USER,
  {
    id: 'u1',
    name: '林微雨',
    nameEn: 'Wei Yu',
    company: '星汉智能',
    title: '资深产品设计总监',
    matchScore: 96,
    creditScore: 93,
    avatar: assets.avatars.linWeiyu,
    supply: ['AI 产品设计经验', '设计团队管理', 'B 端体验体系'],
    demand: ['寻求 A 轮投资', '跨界品牌合作', '出海渠道'],
    reason: '您正在寻找高级设计人才，她近期主导的 B 端 AI 产品与您的业务方向高度契合。',
    outfitDesc: '浅灰西装外套，米色高领内搭',
  },
  {
    id: 'u2',
    name: '王瑞',
    company: '星河资本',
    title: '投资总监',
    matchScore: 94,
    creditScore: 91,
    avatar: assets.avatars.wangRui,
    supply: ['早期投资', '产业资源', '投后赋能'],
    demand: ['AI 产品', '设计团队', '出海 SaaS'],
    reason: '都在关注 AI + 设计交叉领域，供需互补度高',
    outfitDesc: '米色风衣，黑色短靴',
  },
  {
    id: 'u3',
    name: 'Alice Chen',
    company: '未来科技',
    title: '设计总监',
    matchScore: 98,
    creditScore: 90,
    avatar: assets.avatars.aliceChen,
    supply: ['团队管理经验', '设计系统搭建', '国际化品牌'],
    demand: ['AI 设计工具', '产品共创伙伴'],
    reason: '匹配度 98%，双方在 AI 设计工具与团队管理方面高度互补',
    outfitDesc: '黑色极简套装，金色耳环',
  },
  {
    id: 'u4',
    name: '李明轩',
    company: '某大厂',
    title: '设计总监',
    matchScore: 88,
    creditScore: 85,
    avatar: assets.avatars.liMingxuan,
    supply: ['大型设计团队', '体验度量体系'],
    demand: ['AI 设计工具', '创业合作'],
    reason: '同场 IXDC 嘉宾，职级与行业背景相近',
    outfitDesc: '藏青休闲西装，白色运动鞋',
  },
  {
    id: 'u5',
    name: '陈磊',
    company: '云途出海',
    title: '商务 VP',
    matchScore: 89,
    creditScore: 86,
    avatar: assets.avatars.chenJingjing,
    supply: ['出海渠道', '本地化运营', '东南亚分销'],
    demand: ['SaaS 产品', '品牌合作', '产品本地化'],
    reason: '你的供给与其需求高度匹配',
    outfitDesc: '灰色 Polo，休闲西裤',
  },
  {
    id: 'u6',
    name: '赵静',
    company: '未来制造',
    title: '品牌总监',
    matchScore: 87,
    creditScore: 90,
    avatar: assets.avatars.liSiting,
    supply: ['品牌设计', '视觉体系', '发布会策划'],
    demand: ['产品策略', '数字化工具', 'AI 营销'],
    reason: '同场活动嘉宾，行业互补',
    outfitDesc: '红色丝巾，白色套装',
  },
  {
    id: 'u7',
    name: '张伟',
    company: '智链科技',
    title: 'CTO',
    matchScore: 85,
    creditScore: 84,
    supply: ['技术架构', 'AI 落地', '私有化部署'],
    demand: ['商务拓展', '行业案例', '设计资源'],
    reason: '技术 + 商务组合价值高，适合会后深度合作',
    outfitDesc: '黑色夹克，牛仔裤',
  },
  {
    id: 'u13',
    name: '张志宇',
    company: '字节跳动',
    title: '产品总监',
    matchScore: 91,
    avatar: assets.crm.zhangZhiyu,
    supply: ['产品规划', 'AI 匹配'],
    demand: ['设计系统', '案例合作'],
    reason: 'AI 匹配模块合作意向高',
  },
  {
    id: 'u14',
    name: '李雪',
    company: '创新科技',
    title: 'HRVP',
    matchScore: 86,
    avatar: assets.crm.liXue,
    supply: ['人力资源', '组织变革'],
    demand: ['预算审批', '内部评估'],
    reason: '预算审批流程中，需持续跟进',
  },
  {
    id: 'u15',
    name: '林总',
    company: '科技峰会',
    title: '赞助商',
    matchScore: 88,
    avatar: assets.crm.zhangZhiyu,
    supply: ['品牌赞助', '峰会资源'],
    demand: ['顶级曝光', '专场演讲'],
    reason: '年度赞助合作已落地',
  },
  {
    id: 'u16',
    name: '王总',
    company: 'AI 闭门会',
    title: '主办方',
    matchScore: 87,
    avatar: assets.crm.liXue,
    supply: ['闭门研讨', 'VIP 晚宴'],
    demand: ['嘉宾参与', '内容共创'],
    reason: '闭门会合作已确认',
  },
  {
    id: 'u17',
    name: '王浩',
    company: '初创公司',
    title: '技术合伙人',
    matchScore: 82,
    avatar: assets.crm.davidKim,
    supply: ['技术架构', '创业经验'],
    demand: ['融资资源', '产品合作'],
    reason: '曾聊过技术方向，当前暂无合作窗口',
  },
  {
    id: 'u18',
    name: '刘芳',
    company: '传媒集团',
    title: '市场经理',
    matchScore: 80,
    supply: ['媒体渠道', '品牌传播'],
    demand: ['稳定供应商'],
    reason: '已有稳定供应商，暂不考虑更换',
  },
  {
    id: 'u19',
    name: '周明',
    company: '云创科技',
    title: '运营总监',
    matchScore: 78,
    avatar: assets.crm.benjaminMoore,
    supply: ['运营增长', '用户裂变'],
    demand: ['暂无'],
    reason: '短期无采购计划',
  },
  {
    id: 'u20',
    name: '陈艺',
    company: '设计工作室',
    title: '创始人',
    matchScore: 79,
    supply: ['视觉设计', '品牌咨询'],
    demand: ['暂无'],
    reason: '团队规模小，暂不考虑外部合作',
  },
  {
    id: 'u21',
    name: '赵强',
    company: '传统制造',
    title: '采购经理',
    matchScore: 75,
    supply: ['供应链资源'],
    demand: ['暂无'],
    reason: '预算冻结，半年内无新需求',
  },
]

export const MEETING_POINTS: MeetingPoint[] = [
  { id: 'p1', name: 'A区 咖啡吧', walkMinutes: 3 },
  { id: 'p2', name: 'B区 创客沙龙', walkMinutes: 5 },
  { id: 'p3', name: '主会场 咨询台', walkMinutes: 8 },
]

export const ICEBREAKERS = [
  '听说您也在关注 AI 产品化，想请教一下您的看法',
  '我们都在做 B 端 SaaS，很想交流一下获客经验',
  '您对这次 IXDC 哪个议题最感兴趣？',
  '看到您也在关注出海渠道，我们最近正好在做相关探索',
]

const now = Date.now()

export const MEETUPS: Meetup[] = [
  {
    id: 'm1',
    fromUserId: 'u1',
    toUserId: CURRENT_USER.id,
    status: MEETUP_STATUS.ACCEPTED,
    time: '今天 14:30',
    point: 'A区咖啡吧立牌旁',
    pointId: 'p1',
    code: 'A-27',
    createdAt: now - 3600000,
  },
  {
    id: 'm2',
    fromUserId: 'u6',
    toUserId: CURRENT_USER.id,
    status: MEETUP_STATUS.PENDING,
    time: '今天 15:30',
    point: 'C区展商交流区',
    pointId: 'p3',
    code: 'C-05',
    createdAt: now - 7200000,
  },
  {
    id: 'm3',
    fromUserId: CURRENT_USER.id,
    toUserId: 'u2',
    status: MEETUP_STATUS.PENDING,
    time: '今天 16:00',
    point: 'B区主论坛签到处',
    pointId: 'p2',
    code: 'B-13',
    createdAt: now - 1800000,
  },
  {
    id: 'm4',
    fromUserId: 'u3',
    toUserId: CURRENT_USER.id,
    status: MEETUP_STATUS.FINDING,
    time: '今天 17:00',
    point: 'A区咖啡吧立牌旁',
    pointId: 'p1',
    code: 'A-31',
    createdAt: now - 900000,
  },
]

export const CONTACTS: Contact[] = [
  {
    id: 'c1',
    userId: 'u5',
    name: '陈磊',
    company: '云途出海',
    title: '商务 VP',
    status: CONTACT_STATUS.PROGRESSING,
    intent: 'follow',
    memo: '对出海渠道合作有兴趣',
    lastMeetAt: '2026-05-24',
    activityName: ACTIVITY.name,
    demand: '出海渠道合作',
    supply: 'SaaS 产品对接',
    nextAction: '发送合作方案',
    followUpAt: '2026-05-28',
    avatar: assets.avatars.chenJingjing,
  },
  {
    id: 'c2',
    userId: 'u6',
    name: '赵静',
    company: '未来制造',
    title: '品牌总监',
    status: CONTACT_STATUS.FOLLOW_PENDING,
    intent: 'hot',
    memo: '碰面后需补充品牌合作细节',
    lastMeetAt: '2026-05-25',
    activityName: ACTIVITY.name,
    demand: '品牌视觉升级',
    supply: '产品策略与 AI 工具',
    nextAction: '预约下周复盘电话',
    followUpAt: '2026-05-27',
    avatar: assets.avatars.liSiting,
  },
  {
    id: 'c3',
    userId: 'u1',
    name: '林微雨',
    company: '星汉智能',
    title: '资深产品设计总监',
    status: CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: '',
    avatar: assets.avatars.linWeiyu,
  },
  {
    id: 'c4',
    userId: 'u2',
    name: '王瑞',
    company: '星河资本',
    title: '投资总监',
    status: CONTACT_STATUS.MEETUP_CONFIRMED,
    intent: 'hot',
    memo: '已同意今日 16:00 约见',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: 'AI 产品路演',
    supply: '早期投资对接',
    nextAction: '准备 5 分钟 BP 摘要',
    followUpAt: '2026-05-26',
    avatar: assets.avatars.wangRui,
  },
  {
    id: 'c5',
    userId: 'u3',
    name: 'Alice Chen',
    company: '未来科技',
    title: '设计总监',
    status: CONTACT_STATUS.FINDING,
    intent: 'follow',
    memo: '找人模式中',
    lastMeetAt: '2026-05-26',
    activityName: ACTIVITY.name,
    demand: 'AI 设计工具共创',
    supply: '设计系统方法论',
    nextAction: '碰面后填写备忘',
    followUpAt: '',
    avatar: assets.avatars.aliceChen,
  },
  {
    id: 'c6',
    userId: 'u15',
    name: '林总',
    company: '科技峰会',
    title: '赞助商',
    status: CONTACT_STATUS.DEAL_CLOSED,
    intent: 'closed',
    memo: '达成年度顶级赞助协议，包含主会场品牌露出及3个专场演讲席位',
    lastMeetAt: '2026.05.28',
    activityName: ACTIVITY.name,
    demand: '科技峰会赞助',
    supply: '品牌赞助资源',
    nextAction: 'IXDC 2026 线下约见',
    followUpAt: '2周后签约',
    avatar: assets.crm.zhangZhiyu,
  },
  {
    id: 'c8',
    userId: 'u16',
    name: '王总',
    company: 'AI 闭门会',
    title: '主办方',
    status: CONTACT_STATUS.DEAL_CLOSED,
    intent: 'closed',
    memo: '确认参与下月闭门会，并预定VIP晚宴名额',
    lastMeetAt: '2026.05.25',
    activityName: ACTIVITY.name,
    demand: 'AI 闭门研讨会',
    supply: 'VIP 晚宴名额',
    nextAction: '推进合同签署',
    followUpAt: '',
    avatar: assets.crm.liXue,
  },
  {
    id: 'c9',
    userId: 'u13',
    name: '张志宇',
    company: '字节跳动',
    title: '产品总监',
    status: CONTACT_STATUS.PROGRESSING,
    intent: 'hot',
    memo: '讨论了 AI 匹配模块，对方对方案很感兴趣',
    lastMeetAt: '2026-05-24',
    activityName: ACTIVITY.name,
    demand: 'AI 产品共创',
    supply: '产品规划能力',
    nextAction: '发送案例合集',
    followUpAt: '今天 15:00',
    avatar: assets.crm.zhangZhiyu,
  },
  {
    id: 'c10',
    userId: 'u14',
    name: '李雪',
    company: '创新科技',
    title: 'HRVP',
    status: CONTACT_STATUS.PROGRESSING,
    intent: 'follow',
    memo: '预算审批流程较长，目前还在内部评估阶段',
    lastMeetAt: '2026-05-23',
    activityName: ACTIVITY.name,
    demand: '组织变革咨询',
    supply: '人力资源体系',
    nextAction: '跟进审批进度',
    followUpAt: '明天 10:00',
    avatar: assets.crm.liXue,
  },
  {
    id: 'c11',
    userId: 'u17',
    name: '王浩',
    company: '初创公司',
    title: '技术合伙人',
    status: CONTACT_STATUS.NO_NEED,
    intent: 'none',
    memo: '聊过技术方向，但当前暂无合作窗口',
    lastMeetAt: '3天前',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '技术架构',
    nextAction: '',
    followUpAt: '',
    avatar: assets.crm.davidKim,
  },
  {
    id: 'c12',
    userId: 'u18',
    name: '刘芳',
    company: '传媒集团',
    title: '市场经理',
    status: CONTACT_STATUS.NO_NEED,
    intent: 'none',
    memo: '目前已有稳定的供应商，暂时不考虑更换',
    lastMeetAt: '1周前',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '媒体渠道',
    nextAction: '',
    followUpAt: '',
  },
  {
    id: 'c13',
    userId: 'u19',
    name: '周明',
    company: '云创科技',
    title: '运营总监',
    status: CONTACT_STATUS.NO_NEED,
    intent: 'none',
    memo: '短期无采购计划，建议季度后再联系',
    lastMeetAt: '2周前',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '运营增长',
    nextAction: '',
    followUpAt: '',
    avatar: assets.crm.benjaminMoore,
  },
  {
    id: 'c14',
    userId: 'u20',
    name: '陈艺',
    company: '设计工作室',
    title: '创始人',
    status: CONTACT_STATUS.NO_NEED,
    intent: 'none',
    memo: '团队规模小，暂不考虑外部合作',
    lastMeetAt: '10天前',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '视觉设计',
    nextAction: '',
    followUpAt: '',
  },
  {
    id: 'c15',
    userId: 'u21',
    name: '赵强',
    company: '传统制造',
    title: '采购经理',
    status: CONTACT_STATUS.NO_NEED,
    intent: 'none',
    memo: '预算冻结，半年内无新需求',
    lastMeetAt: '3周前',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '供应链资源',
    nextAction: '',
    followUpAt: '',
  },
]

export const FOLLOWUPS: FollowUp[] = [
  {
    id: 'fu1',
    contactId: 'c1',
    userId: 'u5',
    action: '发送合作方案',
    dueAt: '2026-05-28',
    status: FOLLOWUP_STATUS.TODO,
  },
  {
    id: 'fu2',
    contactId: 'c2',
    userId: 'u6',
    action: '预约下周复盘电话',
    dueAt: '2026-05-27',
    status: FOLLOWUP_STATUS.TODO,
  },
  {
    id: 'fu3',
    contactId: 'c6',
    userId: 'u7',
    action: '推进合同签署',
    dueAt: '2026-06-01',
    status: FOLLOWUP_STATUS.PROGRESSING,
  },
]

export type EnrichedMeetup = Meetup & {
  direction: 'sent' | 'received'
  targetName: string
  peerId: string
  peer: User | null
  statusLabel: string
  statusClass: string
}

export type EnrichedContact = Contact & {
  statusLabel: string
  statusClass: string
}

export type EnrichedFollowUp = FollowUp & {
  statusLabel: string
  targetName: string
}

export function getUserById(id: string): User | null {
  const user = USERS.find((u) => u.id === id)
  return user ? { ...user } : null
}

export function getContactById(id: string): EnrichedContact | null {
  const figma = getFigmaContactDetail(id)
  if (figma) {
    return enrichContact({
      id: figma.id,
      userId: figma.userId,
      name: figma.name,
      company: figma.company,
      title: figma.title,
      status: figma.status,
      intent: 'hot',
      memo: figma.memoConsensus,
      lastMeetAt: figma.metAt,
      activityName: figma.activityName,
      demand: figma.demandTags.join('、'),
      supply: figma.supplyTags.join('、'),
      nextAction: figma.nextAction,
      followUpAt: figma.nextDue,
      avatar: figma.avatar,
    })
  }

  const contact = CONTACTS.find((c) => c.id === id || c.userId === id)
  if (contact) return enrichContact({ ...contact })

  const user = getUserById(id)
  if (!user) return null

  return enrichContact({
    id: `c_${user.id}`,
    userId: user.id,
    name: user.name,
    company: user.company,
    title: user.title,
    status: CONTACT_STATUS.UNKNOWN,
    intent: '',
    memo: '',
    lastMeetAt: '',
    activityName: ACTIVITY.name,
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: '',
    avatar: user.avatar,
  })
}

export function getMeetupById(id: string): EnrichedMeetup | null {
  const normalizedId = id === '1' ? 'm1' : id
  const meetup = MEETUPS.find((m) => m.id === normalizedId)
  return meetup ? enrichMeetup({ ...meetup }) : null
}

export function getRecommendations(): User[] {
  return USERS.filter((u) => u.id !== CURRENT_USER.id).map((u) => ({
    ...u,
    reason: u.reason ?? 'AI 推荐高匹配人脉',
  }))
}

export function getStats() {
  const meetups = getMeetupsInbox()
  const contacts = getContactsByTab(CRM_TAB.ALL)
  const pendingMeetups = meetups.filter(
    (m) => m.direction === 'received' && m.status === MEETUP_STATUS.PENDING,
  ).length
  const acceptedMeetups = meetups.filter(
    (m) =>
      m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING,
  ).length
  const followPending = contacts.filter(
    (c) => c.status === CONTACT_STATUS.FOLLOW_PENDING,
  ).length

  return {
    recommendations: getRecommendations().length,
    pendingMeetups,
    acceptedMeetups,
    followPending,
    followups: followPending,
  }
}

export function getContactsByTab(tabKey: string): EnrichedContact[] {
  const list = CONTACTS.map(enrichContact)
  if (!tabKey || tabKey === CRM_TAB.ALL) return list

  const normalized = normalizeContactStatus(tabKey)
  if (tabKey === CRM_TAB.PENDING) {
    const pendingStatuses: ContactStatus[] = [
      CONTACT_STATUS.UNKNOWN,
      CONTACT_STATUS.FAVORITED,
      CONTACT_STATUS.MEETUP_SENT,
      CONTACT_STATUS.MEETUP_CONFIRMED,
      CONTACT_STATUS.FINDING,
    ]
    return list.filter((c) => pendingStatuses.includes(c.status))
  }

  return list.filter((c) => c.status === normalized)
}

export function getMeetupsInbox(): EnrichedMeetup[] {
  return [...MEETUPS]
    .map(enrichMeetup)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export function getFollowUps(): EnrichedFollowUp[] {
  return FOLLOWUPS.map(enrichFollowUp)
}

export function enrichMeetup(meetup: Meetup): EnrichedMeetup {
  const isSent = meetup.fromUserId === CURRENT_USER.id
  const peerId = isSent ? meetup.toUserId : meetup.fromUserId
  const peer = getUserById(peerId)
  const status = normalizeMeetupStatus(meetup.status)

  return {
    ...meetup,
    status,
    direction: isSent ? 'sent' : 'received',
    targetName: peer?.name ?? '未知用户',
    peerId,
    peer,
    statusLabel: getMeetupLabel(status),
    statusClass: getMeetupClass(status),
  }
}

export function enrichContact(contact: Contact): EnrichedContact {
  const status = normalizeContactStatus(contact.status)
  const user = getUserById(contact.userId)

  return {
    ...contact,
    status,
    avatar: contact.avatar ?? user?.avatar,
    statusLabel: getContactLabel(status),
    statusClass: getContactClass(status),
  }
}

function enrichFollowUp(item: FollowUp): EnrichedFollowUp {
  return {
    ...item,
    statusLabel: getFollowUpLabel(item.status),
    targetName: getUserById(item.userId)?.name ?? '未知',
  }
}
