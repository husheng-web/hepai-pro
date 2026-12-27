const { serializeForApi } = require('./util')

/**
 * ApiResponse helpers — { success, ok, data, message?, code?, error? }
 */

function ok(data, message) {
  const res = {
    success: true,
    ok: true,
    data: serializeForApi(data == null ? {} : data),
  }
  if (message) res.message = String(message)
  return res
}

function fail(message, code, error) {
  const res = {
    success: false,
    ok: false,
    data: {},
    message: message ? String(message) : '请求失败',
    code: code || 'INTERNAL_ERROR',
  }
  if (error !== undefined) res.error = error
  return res
}

class AppError extends Error {
  constructor(message, code) {
    super(message)
    this.code = code || 'INTERNAL_ERROR'
  }
}

module.exports = { ok, fail, AppError }
