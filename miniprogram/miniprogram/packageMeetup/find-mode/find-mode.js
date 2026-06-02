const mock = require('../../services/mock')
const router = require('../../utils/router')
const statusUtil = require('../../constants/status')

Page({
  data: {
    title: '找人模式',
    showBack: true,
    showScan: false,
    dark: true,
    meetup: null,
    code: '',
    point: '',
    target: null,
    targetInitial: ''
  },

  onLoad(options) {
    const id = options.id
    if (!id) {
      wx.showToast({ title: '约见不存在', icon: 'none' })
      return
    }
    const meetup = mock.getMeetup(id)
    if (!meetup) {
      wx.showToast({ title: '约见不存在', icon: 'none' })
      return
    }
    if (statusUtil.isMeetupBlocked(meetup.status)) {
      wx.showToast({ title: '该约见已结束', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    if (!statusUtil.canEnterFinding(meetup.status)) {
      wx.showToast({ title: '请先同意约见', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    const updated = mock.startFinding(id) || meetup
    const target = updated.peer || mock.getUser(updated.peerId)
    this.setData({
      meetup: updated,
      code: updated.code,
      point: updated.point,
      target,
      targetInitial: target && target.name ? target.name.slice(0, 1) : '?'
    })
  },

  onArrived() {
    wx.showToast({ title: '已标记到达', icon: 'success' })
  },

  onConfirmMet() {
    const meetup = this.data.meetup
    if (!meetup) return
    const result = mock.confirmMet(meetup.id)
    if (!result) {
      wx.showToast({ title: '当前状态不可确认碰面', icon: 'none' })
      return
    }
    wx.showToast({ title: '已确认碰面', icon: 'success' })
    setTimeout(() => {
      router.go('memo', { id: meetup.id })
    }, 400)
  },

  onMissed() {
    const meetup = this.data.meetup
    if (!meetup) return
    mock.markMissed(meetup.id)
    wx.showToast({ title: '已标记未碰面', icon: 'none' })
    setTimeout(() => {
      router.go('meetFail', { id: meetup.id })
    }, 400)
  }
})
