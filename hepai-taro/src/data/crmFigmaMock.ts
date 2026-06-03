import { assets } from '../constants/assets'
import { CONTACT_STATUS } from '../constants/status'

/** Figma 49:1004 — contact list rows for「全部」tab */
export type CrmListBadge = 'exchanged' | 'followup' | 'closed'

export interface CrmListContact {
  id: string
  userId: string
  name: string
  title: string
  company: string
  avatar?: string
  initials?: string
  statusLabel: string
  badge: CrmListBadge
  activityName?: string
  activityIcon?: 'calendar' | 'tag'
  tags?: string[]
  letter: string
  starred?: boolean
}

export const FIGMA_CRM_LIST: CrmListContact[] = [
  {
    id: 'fig_c1',
    userId: 'u3',
    name: 'Alice Chen',
    title: '设计总监',
    company: '未来科技',
    avatar: assets.avatars.aliceChen,
    statusLabel: '已交换',
    badge: 'exchanged',
    activityName: 'IXDC 2026',
    activityIcon: 'calendar',
    letter: 'A',
  },
  {
    id: 'fig_c2',
    userId: 'u8',
    name: 'Arthur Wang',
    title: '资深 AI 研究员',
    company: '',
    initials: 'AW',
    statusLabel: '待跟进',
    badge: 'followup',
    tags: ['算法', '大模型'],
    letter: 'A',
  },
  {
    id: 'fig_c3',
    userId: 'u9',
    name: 'Benjamin Moore',
    title: '合伙人',
    company: '风险投资',
    avatar: assets.crm.benjaminMoore,
    statusLabel: '已成交',
    badge: 'closed',
    activityName: '科技峰会 Q3',
    activityIcon: 'tag',
    letter: 'B',
  },
  {
    id: 'fig_c4',
    userId: 'u10',
    name: 'Catherine Liu',
    title: '工程副总裁',
    company: 'Global Fintech',
    avatar: assets.crm.catherineLiu,
    statusLabel: '已交换',
    badge: 'exchanged',
    letter: 'C',
    starred: true,
  },
]

export interface CrmMeetupCardData {
  id: string
  userId: string
  name: string
  title: string
  company: string
  avatar: string
  tags: { label: string; accent?: boolean }[]
  timeRange: string
  location: string
  urgency?: string
  urgencyTone?: 'accent' | 'muted'
  primaryCta: string
  secondaryCta?: string
  dimmed?: boolean
}

/** Figma 49:850 — 待见面 task cards */
export const FIGMA_CRM_PENDING: CrmMeetupCardData[] = [
  {
    id: 'fig_p1',
    userId: 'u11',
    name: 'Sarah Chen',
    title: '设计副总裁',
    company: '某科技',
    avatar: assets.crm.sarahChen,
    tags: [
      { label: '设计', accent: true },
      { label: '招聘' },
    ],
    timeRange: '14:30 - 15:00 今日',
    location: '主展厅 A-42',
    urgency: '45 分钟后',
    urgencyTone: 'accent',
    primaryCta: '进入约见模式',
  },
  {
    id: 'fig_p2',
    userId: 'u12',
    name: 'David Kim',
    title: '创始人',
    company: 'AI 创业公司',
    avatar: assets.crm.davidKim,
    tags: [
      { label: 'AI 模型' },
      { label: '投资', accent: true },
    ],
    timeRange: '16:00 - 16:45 今日',
    location: 'VIP 休息室 C',
    urgency: '今日稍后',
    urgencyTone: 'muted',
    primaryCta: '准备',
    secondaryCta: '改期',
    dimmed: true,
  },
]

export interface CrmProgressCardData {
  id: string
  userId: string
  name: string
  title: string
  company: string
  avatar: string
  intentLabel: string
  intentTone: 'high' | 'mid'
  lastComm: string
  nextAction: string
  followUpAt: string
  followUpHighlight?: boolean
  showPulse?: boolean
}

/** Figma 60:2 — 推进中 task cards */
export const FIGMA_CRM_PROGRESS: CrmProgressCardData[] = [
  {
    id: 'fig_pr1',
    userId: 'u13',
    name: '张志宇',
    title: '产品总监',
    company: '字节跳动',
    avatar: assets.crm.zhangZhiyu,
    intentLabel: '高意向',
    intentTone: 'high',
    lastComm: '讨论了 AI 匹配模块，对方对方案很感兴趣',
    nextAction: '发送案例合集',
    followUpAt: '今天 15:00',
    followUpHighlight: true,
    showPulse: true,
  },
  {
    id: 'fig_pr2',
    userId: 'u14',
    name: '李雪',
    title: 'HRVP',
    company: '创新科技',
    avatar: assets.crm.liXue,
    intentLabel: '中意向',
    intentTone: 'mid',
    lastComm: '预算审批流程较长，目前还在内部评估阶段',
    nextAction: '跟进审批进度',
    followUpAt: '明天 10:00',
  },
]

/** Figma 49:1050 — 已成交 task cards (ui界面 reference) */
export interface CrmClosedCardData {
  id: string
  userId: string
  name: string
  subtitle: string
  avatar: string
  closedDate: string
  dealResult: string
  collaborationRecord?: string
  collaborationHighlight?: string
}

export const FIGMA_CRM_CLOSED: CrmClosedCardData[] = [
  {
    id: 'fig_cl1',
    userId: 'u15',
    name: '林总',
    subtitle: '科技峰会赞助',
    avatar: assets.crm.zhangZhiyu,
    closedDate: '2026.05.28',
    dealResult: '达成年度顶级赞助协议，包含主会场品牌露出及3个专场演讲席位',
    collaborationRecord: 'IXDC 2026 线下约见 → 3天后跟进 → ',
    collaborationHighlight: '2周后签约',
  },
  {
    id: 'fig_cl2',
    userId: 'u16',
    name: '王总',
    subtitle: 'AI 闭门研讨会',
    avatar: assets.crm.liXue,
    closedDate: '2026.05.25',
    dealResult: '确认参与下月闭门会，并预定VIP晚宴名额',
  },
]

/** Figma 49:1150 — 暂无需求 contact cards (ui界面 reference) */
export interface CrmNoneContactData {
  id: string
  userId: string
  name: string
  title: string
  company: string
  avatar?: string
  initials?: string
  summary: string
  intentRating?: string
  lastContact: string
}

export const FIGMA_CRM_NONE: CrmNoneContactData[] = [
  {
    id: 'fig_n1',
    userId: 'u17',
    name: '王浩',
    title: '技术合伙人',
    company: '初创公司',
    avatar: assets.crm.davidKim,
    summary: '聊过技术方向，但当前暂无合作窗口',
    intentRating: '暂无需求',
    lastContact: '3天前 · IXDC 2026',
  },
  {
    id: 'fig_n2',
    userId: 'u18',
    name: '刘芳',
    title: '市场经理',
    company: '传媒集团',
    initials: '刘芳',
    summary: '目前已有稳定的供应商，暂时不考虑更换',
    lastContact: '1周前',
  },
]

export interface ContactTimelineItem {
  time: string
  title: string
  detail?: string
  active?: boolean
}

/** Figma 51:309 — 林晓月 detail */
export const FIGMA_CONTACT_DETAIL = {
  id: 'fig_detail',
  userId: 'u1',
  name: '林晓月',
  title: '首席增长官',
  company: '某科技集团',
  avatar: assets.crm.linXiaoyue,
  matchScore: 92,
  statusLabel: '已碰面 / 待跟进',
  wechat: 'lin_xy_growth',
  phone: '138 **** 9201',
  activityName: '2024 AI 商业应用峰会',
  metAt: '2024-05-12 (2周前)',
  supplyTags: ['B端大客户资源', '营销自动化方案'],
  demandTags: ['AI算力基础设施', '海外市场渠道'],
  aiSuggestion:
    '您的“算力出海”项目完美契合她寻找的海外市场渠道。建议从分享东南亚合规成本入手进行下一次破冰。',
  memoConsensus:
    '对Q3的联名活动初步达成一致，预算需在50万以内。要求下周二前提供两版基础方案。',
  nextAction: '发送初步合作Deck',
  nextDue: '5月28日 截止',
  urgent: true,
  timeline: [
    { time: '今天 14:30', title: '填写备忘录', detail: '并标记为迫切意向', active: true },
    { time: '昨天 16:00', title: '线下约见完成', detail: '@ 星巴克创智天地店' },
    { time: '5月12日 10:15', title: '确认碰面邀请' },
    { time: '5月12日 09:30', title: '通过“匹配雷达”交换电子名片' },
  ] as ContactTimelineItem[],
}

export function getFigmaCrmList(sub: string) {
  let list = FIGMA_CRM_LIST
  if (sub === 'star') list = list.filter((c) => c.starred)
  if (sub === 'tag') list = list.filter((c) => (c.tags?.length ?? 0) > 0)
  return list
}

export function getFigmaContactDetail(id: string) {
  if (id === FIGMA_CONTACT_DETAIL.id || id === FIGMA_CONTACT_DETAIL.userId) {
    return { ...FIGMA_CONTACT_DETAIL, status: CONTACT_STATUS.FOLLOW_PENDING }
  }
  return null
}
