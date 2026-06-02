Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/home/home', text: '首页', icon: '⌂' },
      { pagePath: '/pages/match-radar/match-radar', text: '匹配', icon: '◎' },
      { pagePath: '/pages/inbox/inbox', text: '约见', icon: '✉' },
      { pagePath: '/pages/crm-all/crm-all', text: '人脉', icon: '👥' },
      { pagePath: '/pages/profile/profile', text: '我的', icon: '☺' }
    ]
  },

  methods: {
    switchTab(e) {
      const index = e.currentTarget.dataset.index
      const item = this.data.list[index]
      if (!item) return
      wx.switchTab({ url: item.pagePath })
    }
  }
})
