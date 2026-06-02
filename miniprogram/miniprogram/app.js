App({
  globalData: {
    userInfo: null,
    cloudEnvId: '',
  },

  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true,
      })
    }

    try {
      const logs = wx.getStorageSync('logs') || []
      logs.unshift(Date.now())
      wx.setStorageSync('logs', logs)
    } catch (e) {
      // ignore storage errors in dev
    }
  },
})
