const router = require('../../utils/router')

Page({
  data: {
    title: '碰面失败',
    showBack: true,
    showScan: false,
    meetupId: ''
  },

  onLoad(options) {
    this.meetupId = options.id || ''
  },

  goChat() {
    wx.showToast({ title: '已记录留言意向', icon: 'none' })
    router.go('chat')
  }
})
