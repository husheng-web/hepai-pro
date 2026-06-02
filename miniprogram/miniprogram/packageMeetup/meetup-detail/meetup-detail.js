const mock = require('../../services/mock')
const router = require('../../utils/router')
const statusUtil = require('../../constants/status')

Page({
  data: {
    title: '约见详情',
    showBack: true,
    showScan: false,
    meetup: null
  },

  onLoad(options) {
    this.meetupId = options.id
    this.loadMeetup()
  },

  onShow() {
    this.loadMeetup()
  },

  loadMeetup() {
    if (!this.meetupId) return
    const meetup = mock.getMeetup(this.meetupId)
    if (!meetup) {
      wx.showToast({ title: '约见不存在', icon: 'none' })
      return
    }
    this.setData({ meetup })
  },

  onAccept() {
    const meetup = this.data.meetup
    if (meetup && meetup.direction === 'sent') {
      wx.showToast({ title: '请等待对方确认', icon: 'none' })
      return
    }
    const result = mock.acceptMeetup(this.meetupId)
    if (!result) {
      wx.showToast({ title: '当前状态不可同意', icon: 'none' })
      return
    }
    wx.showToast({ title: '已同意约见', icon: 'success' })
    this.loadMeetup()
  },

  onReject() {
    const meetup = this.data.meetup
    if (meetup && meetup.direction === 'sent') {
      wx.showToast({ title: '无法拒绝自己发出的约见', icon: 'none' })
      return
    }
    const result = mock.rejectMeetup(this.meetupId)
    if (!result) {
      wx.showToast({ title: '当前状态不可拒绝', icon: 'none' })
      return
    }
    wx.showToast({ title: '已拒绝约见', icon: 'success' })
    this.loadMeetup()
  },

  onReschedule() {
    const meetup = this.data.meetup
    if (!meetup || !statusUtil.canRescheduleMeetup(meetup.status)) {
      wx.showToast({ title: '当前状态不可改约', icon: 'none' })
      return
    }
    router.go('reschedule', { id: this.meetupId })
  },

  goFind() {
    const meetup = this.data.meetup
    if (!meetup || !statusUtil.canEnterFinding(meetup.status)) {
      wx.showToast({ title: '当前状态不可进入找人模式', icon: 'none' })
      return
    }
    router.go('findMode', { id: meetup.id })
  },

  goMemo() {
    router.go('memo', { id: this.meetupId })
  },

  goContact() {
    const meetup = this.data.meetup
    if (!meetup) return
    const contact = mock.getContact(meetup.peerId)
    if (contact) router.go('contactDetail', { id: contact.id })
  }
})
