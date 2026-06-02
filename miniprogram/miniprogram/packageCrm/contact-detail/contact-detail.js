const mock = require('../../services/mock')
const router = require('../../utils/router')
const statusUtil = require('../../constants/status')

Page({
  data: {
    title: '人脉详情',
    showBack: true,
    showScan: false,
    contact: null,
    contactId: ''
  },

  onLoad(options) {
    this.contactId = options.id
    this.loadContact()
  },

  onShow() {
    this.loadContact()
  },

  loadContact() {
    if (!this.contactId) return
    const contact = mock.getContact(this.contactId)
    if (!contact) {
      wx.showToast({ title: '联系人不存在', icon: 'none' })
      return
    }
    this.setData({ contact, contactId: contact.id })
  },

  markDone() {
    this.updateStatus(statusUtil.CONTACT_STATUS.PROGRESSING, '已标记跟进')
  },

  markProgressing() {
    this.updateStatus(statusUtil.CONTACT_STATUS.PROGRESSING, '已标记推进中')
  },

  markClosed() {
    this.updateStatus(statusUtil.CONTACT_STATUS.DEAL_CLOSED, '已标记成交')
  },

  markNoNeed() {
    this.updateStatus(statusUtil.CONTACT_STATUS.NO_NEED, '已标记暂无需求')
  },

  updateStatus(status, toast) {
    mock.updateContactStatus(this.contactId, status)
    if (this.data.contact && this.data.contact.followUps && this.data.contact.followUps[0]) {
      const fu = this.data.contact.followUps[0]
      mock.updateFollowUp(fu.id, {
        status: status === statusUtil.CONTACT_STATUS.DEAL_CLOSED
          ? statusUtil.FOLLOWUP_STATUS.CLOSED
          : statusUtil.FOLLOWUP_STATUS.PROGRESSING
      })
    }
    wx.showToast({ title: toast, icon: 'success' })
    this.loadContact()
  },

  goChat() {
    wx.showToast({ title: '消息功能开发中', icon: 'none' })
    router.go('chat')
  }
})
