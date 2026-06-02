const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '和拍 Pro',
    showBack: true,
    showScan: false,
    supply: mock.getCurrentUser().supply
  },

  onConfirm() {
    wx.showToast({ title: '画像已确认', icon: 'success' })
    setTimeout(() => {
      router.switchTab('home')
    }, 400)
  }
})
