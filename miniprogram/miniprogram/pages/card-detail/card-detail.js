const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '名片详情',
    showBack: true,
    showScan: false,
    user: null,
    favorited: false,
    contactStatusLabel: '',
    contactStatusClass: ''
  },

  onLoad(options) {
    const id = options.id || 'u1'
    this.loadUser(id)
  },

  loadUser(id) {
    const user = mock.getUser(id)
    if (!user) {
      wx.showToast({ title: '用户不存在', icon: 'none' })
      return
    }
    const contact = mock.getContact(id)
    this.setData({
      user,
      favorited: mock.isFavorited(id),
      contactStatusLabel: contact ? contact.statusLabel : '',
      contactStatusClass: contact ? contact.statusClass : ''
    })
  },

  onFavorite() {
    const user = this.data.user
    if (!user) return
    const contact = mock.favoriteUser(user.id)
    wx.showToast({ title: '已收藏', icon: 'success' })
    this.setData({
      favorited: true,
      contactStatusLabel: contact.statusLabel,
      contactStatusClass: contact.statusClass
    })
  },

  sendMeetup() {
    const user = this.data.user
    if (!user) return
    router.go('meetupCard', { id: user.id })
  },

  goIcebreaker() {
    router.go('icebreaker')
  }
})
