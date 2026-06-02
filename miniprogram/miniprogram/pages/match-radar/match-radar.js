const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: 'AI 匹配',
    showBack: false,
    showScan: true,
    user: mock.getCurrentUser(),
    list: []
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.loadList()
  },

  loadList() {
    this.setData({
      user: mock.getCurrentUser(),
      list: mock.getRecommendations()
    })
  },

  goCard(e) {
    const id = e.currentTarget.dataset.id
    router.go('cardDetail', { id })
  },

  sendMeetup(e) {
    const id = e.currentTarget.dataset.id
    router.go('meetupCard', { id })
  }
})
