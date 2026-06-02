Component({
  properties: {
    title: {
      type: String,
      value: '和拍 Pro'
    },
    showBack: {
      type: Boolean,
      value: false
    },
    showScan: {
      type: Boolean,
      value: false
    },
    dark: {
      type: Boolean,
      value: false
    }
  },

  data: {
    statusBarHeight: 20,
    navBarHeight: 44
  },

  lifetimes: {
    attached() {
      try {
        let statusBarHeight = 20
        if (typeof wx.getWindowInfo === 'function') {
          statusBarHeight = wx.getWindowInfo().statusBarHeight || 20
        } else if (typeof wx.getSystemInfoSync === 'function') {
          statusBarHeight = wx.getSystemInfoSync().statusBarHeight || 20
        }
        this.setData({ statusBarHeight })
      } catch (e) {
        // ignore
      }
    }
  },

  methods: {
    onBack() {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack({ delta: 1 })
      } else {
        wx.switchTab({ url: '/pages/home/home' })
      }
    },

    onScan() {
      wx.showToast({ title: '扫码功能开发中', icon: 'none' })
    }
  }
})
