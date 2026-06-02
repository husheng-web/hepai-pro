const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '和拍 Pro',
    showBack: false,
    showScan: true,
    user: mock.getCurrentUser(),
    activity: mock.ACTIVITY,
    recommendations: [],
    stats: {
      recommendations: 0,
      pendingMeetups: 0,
      acceptedMeetups: 0,
      followPending: 0
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.loadData()
  },

  loadData() {
    this.setData({
      user: mock.getCurrentUser(),
      activity: mock.ACTIVITY,
      recommendations: mock.getRecommendations(),
      stats: mock.getStats()
    })
  },

  goInbox() {
    router.switchTab('inbox')
  },

  goFollowups() {
    router.go('followups')
  },

  goCard(e) {
    const id = e.currentTarget.dataset.id
    if (!id) {
      wx.showToast({ title: '暂无推荐', icon: 'none' })
      return
    }
    router.go('cardDetail', { id })
  }
})
