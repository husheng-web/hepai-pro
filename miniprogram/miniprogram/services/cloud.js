/**
 * WeChat CloudBase client for miniprogram.
 * Set USE_CLOUD=true after wx.cloud.init in app.js and deploying cloud functions.
 */
const USE_CLOUD = false

const mock = require('./mock')

function callFunction(name, action, payload = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data: { action, payload },
    })
      .then((res) => {
        const result = res.result
        if (result && result.success === false) {
          reject(new Error(result.message || result.error || '云函数失败'))
          return
        }
        resolve(result)
      })
      .catch(reject)
  })
}

function login() {
  if (!USE_CLOUD) {
    return Promise.resolve({
      openid: 'mock_openid_' + Date.now(),
      user: mock.getCurrentUser(),
    })
  }

  return callFunction('auth', 'login').then((res) => ({
    openid: res.data?.auth?.openid,
    user: res.data?.user,
  }))
}

function getCurrentUser() {
  if (!USE_CLOUD) {
    return Promise.resolve(mock.getCurrentUser())
  }
  return callFunction('auth', 'getCurrentUser').then((res) => res.data)
}

module.exports = {
  USE_CLOUD,
  callFunction,
  login,
  getCurrentUser,
}
