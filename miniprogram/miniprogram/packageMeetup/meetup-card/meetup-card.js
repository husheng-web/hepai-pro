const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '发送约见卡',
    showBack: true,
    showScan: false,
    target: null,
    points: mock.MEETING_POINTS,
    pointId: mock.MEETING_POINTS[0].id,
    point: mock.MEETING_POINTS[0].name
  },

  onLoad(options) {
    const id = options.id || 'u1'
    const target = mock.getUser(id)
    if (!target) {
      wx.showToast({ title: '用户不存在', icon: 'none' })
      return
    }
    this.setData({ target })
  },

  onPoint(e) {
    const pointId = e.detail.value
    const p = mock.MEETING_POINTS.find(x => x.id === pointId)
    if (p) {
      this.setData({ pointId: p.id, point: p.name })
    }
  },

  onSend() {
    const target = this.data.target
    if (!target) {
      wx.showToast({ title: '请选择约见对象', icon: 'none' })
      return
    }
    const meetup = mock.createMeetup({
      toUserId: target.id,
      pointId: this.data.pointId,
      point: this.data.point
    })
    wx.showToast({ title: '约见卡已发送', icon: 'success' })
    setTimeout(() => {
      router.switchTab('inbox')
    }, 500)
  }
})
