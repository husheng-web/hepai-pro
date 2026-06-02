const mock = require('../../services/mock')
const router = require('../../utils/router')
const statusUtil = require('../../constants/status')

Page({
  data: {
    title: '人脉 CRM',
    showBack: false,
    showScan: true,
    contacts: [],
    filterKey: 'all',
    crmTabs: [
      { key: 'all', label: '全部' },
      { key: statusUtil.CONTACT_STATUS.FOLLOW_PENDING, label: '待跟进' },
      { key: statusUtil.CONTACT_STATUS.PROGRESSING, label: '推进中' },
      { key: statusUtil.CONTACT_STATUS.DEAL_CLOSED, label: '已成交' },
      { key: statusUtil.CONTACT_STATUS.NO_NEED, label: '暂无需求' }
    ]
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    this.loadContacts()
  },

  loadContacts() {
    this.setData({ contacts: mock.getContacts(this.data.filterKey) })
  },

  onFilter(e) {
    this.setData({ filterKey: e.currentTarget.dataset.key }, () => {
      this.loadContacts()
    })
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    router.go('contactDetail', { id })
  }
})
