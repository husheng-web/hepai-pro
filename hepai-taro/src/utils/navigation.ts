import Taro from '@tarojs/taro'
import { DEMO_TOAST } from '../constants/demoCopy'
import { showToast } from './toast'

export type TabKey = 'home' | 'match' | 'inbox' | 'crm' | 'profile'

export type RouteTarget =
  | TabKey
  | 'login'
  | 'onboarding'
  | 'profileConfirm'
  | 'cardDetail'
  | 'contactDetail'
  | 'meetupSend'
  | 'meetupDetail'
  | 'findMode'
  | 'findMissed'
  | 'memo'

export const ROUTES: Record<RouteTarget, string> = {
  home: '/pages/home/index',
  match: '/pages/match/index',
  inbox: '/pages/inbox/index',
  crm: '/pages/crm/index',
  profile: '/pages/profile/index',
  login: '/pages/login/index',
  onboarding: '/pages/onboarding/index',
  profileConfirm: '/pages/profile-confirm/index',
  cardDetail: '/packageCrm/pages/card-detail/index',
  contactDetail: '/packageCrm/pages/contact-detail/index',
  meetupSend: '/packageMeetup/pages/meetup-send/index',
  meetupDetail: '/packageMeetup/pages/meetup-detail/index',
  findMode: '/packageMeetup/pages/find-mode/index',
  findMissed: '/packageMeetup/pages/find-missed/index',
  memo: '/packageMeetup/pages/memo/index',
}

const TAB_KEYS = new Set<TabKey>(['home', 'match', 'inbox', 'crm', 'profile'])

const ROUTE_ID_KEYS: Partial<Record<RouteTarget, string>> = {
  cardDetail: 'id',
  contactDetail: 'id',
  meetupSend: 'id',
  meetupDetail: 'id',
  findMode: 'id',
  findMissed: 'id',
  memo: 'id',
}

function buildUrl(target: RouteTarget, params?: Record<string, string>): string {
  const base = ROUTES[target]
  if (!params || Object.keys(params).length === 0) return base
  const query = Object.entries(params)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')
  return query ? `${base}?${query}` : base
}

export function tabPath(key: TabKey): string {
  return ROUTES[key]
}

export async function goToTab(key: TabKey): Promise<boolean> {
  try {
    await Taro.reLaunch({ url: tabPath(key) })
    return true
  } catch {
    showToast('页面打开失败')
    return false
  }
}

export async function safeNavigate(
  target: RouteTarget,
  params?: Record<string, string>,
): Promise<boolean> {
  const idKey = ROUTE_ID_KEYS[target]
  if (idKey && !params?.[idKey]?.trim()) {
    showToast('参数缺失')
    return false
  }

  const url = buildUrl(target, params)

  try {
    if (TAB_KEYS.has(target as TabKey)) {
      await Taro.reLaunch({ url })
    } else {
      await Taro.navigateTo({ url })
    }
    return true
  } catch {
    showToast('页面打开失败')
    return false
  }
}

export function navigateTo(url: string): void {
  Taro.navigateTo({ url }).catch(() => {
    showToast('页面打开失败')
  })
}

export function redirectTo(url: string): void {
  Taro.redirectTo({ url }).catch(() => {
    showToast('页面打开失败')
  })
}

export function reLaunch(url: string): void {
  Taro.reLaunch({ url }).catch(() => {
    showToast('页面打开失败')
  })
}

export function navigateBack(delta = 1): void {
  Taro.navigateBack({ delta }).catch(() => {
    showToast(DEMO_TOAST.notOpen)
  })
}

/** @deprecated Use goToTab — app has no native tabBar */
export function switchTab(url: string): void {
  void Taro.reLaunch({ url }).catch(() => {
    showToast('页面打开失败')
  })
}

export function goHome(): Promise<boolean> {
  return goToTab('home')
}

export function goMatch(): Promise<boolean> {
  return goToTab('match')
}

export function goInbox(): Promise<boolean> {
  return goToTab('inbox')
}

export function goCrm(): Promise<boolean> {
  return goToTab('crm')
}

export function goProfile(): Promise<boolean> {
  return goToTab('profile')
}

export function goCardDetail(id: string): Promise<boolean> {
  return safeNavigate('cardDetail', { id })
}

export function goMeetupSend(id: string): Promise<boolean> {
  return safeNavigate('meetupSend', { id })
}

export function goMeetupDetail(id: string): Promise<boolean> {
  return safeNavigate('meetupDetail', { id })
}

export function goFindMode(id: string): Promise<boolean> {
  return safeNavigate('findMode', { id })
}

export function goMemo(id: string): Promise<boolean> {
  return safeNavigate('memo', { id })
}

export function goContactDetail(id: string): Promise<boolean> {
  return safeNavigate('contactDetail', { id })
}
