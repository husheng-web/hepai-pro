const router = require('../../utils/router')

Page({
  data: {
    title: '和拍 Pro',
    showBack: false,
    showScan: false,
    supplyTags: ['产品策略', 'AI工具', '品牌设计'],
    demandTags: ['企业客户', '出海渠道', '投资人'],
    selectedSupply: [],
    selectedDemand: []
  },

  toggleSupply(e) {
    const tag = e.currentTarget.dataset.tag
    wx.showToast({ title: '已选择 ' + tag, icon: 'none' })
  },

  toggleDemand(e) {
    const tag = e.currentTarget.dataset.tag
    wx.showToast({ title: '已选择 ' + tag, icon: 'none' })
  },

  onNext() {
    router.go('profileConfirm')
  }
})
