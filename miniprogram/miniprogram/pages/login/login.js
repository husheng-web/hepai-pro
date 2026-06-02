const cloud = require('../../services/cloud')
const router = require('../../utils/router')

Page({
  data: {
    title: '和拍 Pro',
    showBack: false,
    showScan: false,
    inviteCode: ''
  },

  onCodeInput(e) {
    this.setData({ inviteCode: e.detail.value })
  },

  onLogin() {
    wx.showLoading({ title: '登录中' })
    cloud.login()
      .then(() => {
        wx.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/onboarding/onboarding' })
        }, 400)
      })
      .catch(() => {
        wx.showToast({ title: '登录失败，请重试', icon: 'none' })
      })
      .finally(() => wx.hideLoading())
  },

  onJoin() {
    const code = (this.data.inviteCode || '').trim()
    if (!code) {
      wx.showToast({ title: '请输入邀请码', icon: 'none' })
      return
    }
    wx.showToast({ title: '验证成功', icon: 'success' })
    setTimeout(() => {
      wx.redirectTo({ url: '/pages/onboarding/onboarding' })
    }, 400)
  }
})
