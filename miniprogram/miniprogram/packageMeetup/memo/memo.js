const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '商业备忘',
    showBack: true,
    showScan: false,
    meetupId: '',
    userId: '',
    intent: 'follow',
    demand: '',
    supply: '',
    nextAction: '',
    followUpAt: ''
  },

  onLoad(options) {
    const meetupId = options.id
    if (!meetupId) {
      wx.showToast({ title: '缺少约见信息', icon: 'none' })
      return
    }
    const meetup = mock.getMeetup(meetupId)
    if (!meetup) {
      wx.showToast({ title: '约见不存在', icon: 'none' })
      return
    }
    const peer = meetup.peer || mock.getUser(meetup.peerId)
    this.setData({
      meetupId: meetup.id,
      userId: meetup.peerId,
      demand: peer && peer.demand ? peer.demand.join('、') : '',
      supply: mock.getCurrentUser().supply.join('、')
    })
  },

  onIntent(e) { this.setData({ intent: e.detail.value }) },
  onDemandInput(e) { this.setData({ demand: e.detail.value }) },
  onSupplyInput(e) { this.setData({ supply: e.detail.value }) },
  onNextActionInput(e) { this.setData({ nextAction: e.detail.value }) },
  onFollowUpAtInput(e) { this.setData({ followUpAt: e.detail.value }) },

  onSave() {
    const { meetupId, userId, intent, demand, supply, nextAction, followUpAt } = this.data
    if (!userId) {
      wx.showToast({ title: '缺少联系人信息', icon: 'none' })
      return
    }
    if (!intent) {
      wx.showToast({ title: '请选择意向等级', icon: 'none' })
      return
    }
    if (!demand.trim()) {
      wx.showToast({ title: '请填写对方需求', icon: 'none' })
      return
    }
    if (!supply.trim()) {
      wx.showToast({ title: '请填写你能提供什么', icon: 'none' })
      return
    }
    if (!nextAction.trim()) {
      wx.showToast({ title: '请填写下一步动作', icon: 'none' })
      return
    }
    if (!followUpAt.trim()) {
      wx.showToast({ title: '请填写跟进时间', icon: 'none' })
      return
    }
    const result = mock.saveMemo({
      meetupId,
      userId,
      intent,
      demand: demand.trim(),
      supply: supply.trim(),
      nextAction: nextAction.trim(),
      followUpAt: followUpAt.trim(),
      note: demand.trim()
    })
    if (!result) {
      wx.showToast({ title: '保存失败', icon: 'none' })
      return
    }
    wx.showToast({ title: '已保存备忘', icon: 'success' })
    setTimeout(() => {
      router.go('contactDetail', { id: result.contact.id })
    }, 500)
  }
})
