/**
 * ApiResponse helpers — { success, data, message?, code?, error? }
 */

function ok(data, message) {
  const res = { success: true, data }
  if (message) res.message = message
  return res
}

function fail(message, code, error) {
  const res = { success: false, message: message || '请求失败' }
  if (code) res.code = code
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
