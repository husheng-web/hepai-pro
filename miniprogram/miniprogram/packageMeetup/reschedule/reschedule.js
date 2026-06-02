const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '调整约见',
    showBack: true,
    showScan: false,
    meetupId: '',
    time: '今天 17:00'
  },

  onLoad(options) {
    this.meetupId = options.id
    const meetup = mock.getMeetup(options.id)
    if (meetup) {
      this.setData({ time: meetup.time })
    }
  },

  onSubmit() {
    if (!this.meetupId) {
      wx.showToast({ title: '约见不存在', icon: 'none' })
      return
    }
    const result = mock.rescheduleMeetup(this.meetupId, { time: this.data.time })
    if (!result) {
      wx.showToast({ title: '当前状态不可改约', icon: 'none' })
      return
    }
    wx.showToast({ title: '改期请求已发送', icon: 'success' })
    setTimeout(() => {
      router.go('rescheduleState', { id: this.meetupId })
    }, 400)
  }
})
