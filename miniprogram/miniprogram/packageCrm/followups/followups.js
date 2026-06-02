const mock = require('../../services/mock')
const router = require('../../utils/router')

Page({
  data: {
    title: '跟进提醒',
    showBack: true,
    showScan: false,
    list: []
  },

  onShow() {
    this.loadList()
  },

  loadList() {
    const list = mock.getFollowUps().filter(f => f.status === 'todo' || f.status === 'progressing')
    this.setData({ list })
  },

  goDetail(e) {
    const contactId = e.currentTarget.dataset.id
    if (contactId) router.go('contactDetail', { id: contactId })
  }
})
