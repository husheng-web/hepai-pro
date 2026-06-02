const ROUTES = {
  login: '/pages/login/login',
  onboarding: '/pages/onboarding/onboarding',
  profileConfirm: '/pages/profile-confirm/profile-confirm',
  home: '/pages/home/home',
  matchRadar: '/pages/match-radar/match-radar',
  cardDetail: '/pages/card-detail/card-detail',
  meetupCard: '/packageMeetup/meetup-card/meetup-card',
  inbox: '/pages/inbox/inbox',
  meetupDetail: '/packageMeetup/meetup-detail/meetup-detail',
  findMode: '/packageMeetup/find-mode/find-mode',
  memo: '/packageMeetup/memo/memo',
  crmAll: '/pages/crm-all/crm-all',
  contactDetail: '/packageCrm/contact-detail/contact-detail',
  profile: '/pages/profile/profile',
  icebreaker: '/pages/icebreaker/icebreaker',
  quotaLimit: '/pages/quota-limit/quota-limit',
  crmTab: '/packageCrm/crm-tab/crm-tab',
  followups: '/packageCrm/followups/followups',
  chat: '/packageExtra/chat/chat',
  editProfile: '/packageExtra/edit-profile/edit-profile',
  activityList: '/packageCrm/activity-list/activity-list',
  privacy: '/packageExtra/privacy/privacy',
  notifyAuth: '/packageExtra/notify-auth/notify-auth',
  notifyFallback: '/packageExtra/notify-fallback/notify-fallback',
  enterpriseDashboard: '/packageExtra/enterprise-dashboard/enterprise-dashboard',
  emptyStates: '/packageExtra/empty-states/empty-states',
  meetFail: '/packageMeetup/meet-fail/meet-fail',
  reschedule: '/packageMeetup/reschedule/reschedule',
  rescheduleState: '/packageMeetup/reschedule-state/reschedule-state'
}

const TAB_PAGES = ['home', 'matchRadar', 'inbox', 'crmAll', 'profile']

function buildQuery(params) {
  if (!params || typeof params !== 'object') return ''
  const pairs = Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
  return pairs.length ? '?' + pairs.join('&') : ''
}

function go(name, params, options) {
  const path = ROUTES[name]
  if (!path) {
    wx.showToast({ title: '页面未配置', icon: 'none' })
    return
  }
  const url = path + buildQuery(params)
  const opts = options || {}

  if (TAB_PAGES.indexOf(name) >= 0 || opts.switchTab) {
    wx.switchTab({ url: path })
    return
  }
  if (opts.redirect) {
    wx.redirectTo({ url })
    return
  }
  wx.navigateTo({ url })
}

function switchTab(name) {
  go(name, null, { switchTab: true })
}

function back(delta) {
  wx.navigateBack({ delta: delta || 1 })
}

module.exports = {
  ROUTES,
  go,
  switchTab,
  back
}
