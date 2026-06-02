const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '我的',
    showBack: false,
    showScan: true,
    
    user: mock.CURRENT_USER,
    activity: mock.ACTIVITY,
    list: [],
    contacts: mock.CONTACTS,
    recommendations: mock.getRecommendations(),
    points: mock.MEETING_POINTS,
    topics: mock.ICEBREAKERS,
    supply: mock.CURRENT_USER.supply,
    supplyTags: ['产品策略', 'AI工具', '品牌设计'],
    demandTags: ['企业客户', '出海渠道', '投资人'],
    crmTabs: [{ key: 'pending', label: '待见面' }, { key: 'progress', label: '推进中' }, { key: 'closed', label: '已成交' }, { key: 'none', label: '暂无需求' }],
    tab: 'received',
    inviteCode: '',
    scanType: 'card',
    code: 'A-27',
    point: 'A区咖啡吧立牌旁',
    target: null,
    meetup: mock.MEETUPS[0],
    contact: null,
    outfit: mock.CURRENT_USER.outfitDesc
  },
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 4 })
    }
  },

  onLoad(options) {
    this.setData({
      list: mock.MEETUPS,
      scanType: options.type || 'card',
      target: options.id ? mock.getUser(options.id) : mock.USERS[0],
      contact: options.id ? mock.getUser(options.id) : mock.CONTACTS[0]
    })
    if (options.status) this.filterCrm(options.status)
  },

  filterCrm(status) {
    const list = mock.CONTACTS.filter(c => c.status === status)
    this.setData({ list })
  },

  onLogin() {
    const cloud = require('../../services/cloud')
    cloud.login().finally(() => wx.redirectTo({ url: '/pages/onboarding/onboarding' }))
  },
  onCodeInput(e) { this.setData({ inviteCode: e.detail.value }) },
  onJoin() { wx.redirectTo({ url: '/pages/onboarding/onboarding' }) },
  onNext() { wx.navigateTo({ url: '/pages/profile-confirm/profile-confirm' }) },
  onConfirm() { wx.switchTab({ url: '/pages/home/home' }) },
  goInbox() { router.switchTab('inbox') },
  goFollowups() { router.go('followups') },
  goCard(e) { router.go('cardDetail', { id: e.currentTarget.dataset.id || 'u1' }) },
  sendMeetup(e) {
    const id = e.currentTarget.dataset.id || 'u1'
    router.go('meetupCard', { id })
  },
  goIcebreaker() { router.go('icebreaker') },
  goBack() { wx.navigateBack() },
  switchTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }) },
  goDetail(e) {
    const id = e.currentTarget.dataset.id
    router.go('contactDetail', { id })
  },
  goCrmTab(e) { router.go('crmTab', { status: e.currentTarget.dataset.status }) },
  goEdit() { router.go('editProfile') },
  goActivity() { router.go('activityList') },
  goPrivacy() { router.go('privacy') },
  goNotify() { router.go('notifyAuth') },
  goEnterprise() { router.go('enterpriseDashboard') },
  goEmpty() { router.go('emptyStates') },
  onPoint(e) { const p = mock.MEETING_POINTS.find(x => x.id === e.detail.value); if (p) this.setData({ point: p.name }) },
  onSend() { router.go('meetupDetail', { id: 'm1' }) },
  goFind() { router.go('findMode') },
  goMemo() { router.go('memo') },
  onSave() { router.go('contactDetail', { id: 'u1' }); wx.showToast({ title: '已保存备忘' }) },
  goChat() { router.go('chat') },
  onSubmit() { router.go('rescheduleState') },
  copyTopic(e) { wx.setClipboardData({ data: e.currentTarget.dataset.text }) },
  send() { wx.showToast({ title: '已发送' }) },
  save() { wx.showToast({ title: '已保存' }); wx.navigateBack() },
  auth() { router.go('notifyFallback') },
  calendar() { wx.showToast({ title: '已添加日历' }) },
  toggleSupply(e) { wx.showToast({ title: '已选择 ' + e.currentTarget.dataset.tag, icon: 'none' }) },
  toggleDemand(e) { wx.showToast({ title: '已选择 ' + e.currentTarget.dataset.tag, icon: 'none' }) },
  onIntent() {}
})
