const mock = require('../../services/mock')
const router = require('../../utils/router')
const statusUtil = require('../../constants/status')

Page({
  data: {
    title: '约见请求',
    showBack: false,
    showScan: true,
    tab: 'received',
    list: []
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.loadList()
  },

  loadList() {
    const all = mock.getMeetups()
    const tab = this.data.tab
    const list = all.filter(m => m.direction === tab)
    this.setData({ list })
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => {
      this.loadList()
    })
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    router.go('meetupDetail', { id })
  },

  onAccept(e) {
    const id = e.currentTarget.dataset.id
    const result = mock.acceptMeetup(id)
    if (!result) {
      wx.showToast({ title: '当前状态不可同意', icon: 'none' })
      return
    }
    wx.showToast({ title: '已同意约见', icon: 'success' })
    this.loadList()
  },

  onReject(e) {
    const id = e.currentTarget.dataset.id
    const result = mock.rejectMeetup(id)
    if (!result) {
      wx.showToast({ title: '当前状态不可拒绝', icon: 'none' })
      return
    }
    wx.showToast({ title: '已拒绝约见', icon: 'success' })
    this.loadList()
  },

  onReschedule(e) {
    const id = e.currentTarget.dataset.id
    const meetup = mock.getMeetup(id)
    if (!meetup || !statusUtil.canRescheduleMeetup(meetup.status)) {
      wx.showToast({ title: '当前状态不可改约', icon: 'none' })
      return
    }
    router.go('reschedule', { id })
  },

  goFind(e) {
    const id = e.currentTarget.dataset.id
    const meetup = mock.getMeetup(id)
    if (!meetup || !statusUtil.canEnterFinding(meetup.status)) {
      wx.showToast({ title: '当前状态不可进入找人模式', icon: 'none' })
      return
    }
    router.go('findMode', { id })
  }
})
