const { fail, AppError } = require('./response')

/**
 * 统一云函数入口：保证始终 return 可序列化 JSON，禁止 undefined。
 */
function createMain(handlers, tag) {
  return async (event = {}, context = {}) => {
    const action = event && event.action != null ? String(event.action) : ''
    const payload =
      event && event.payload != null && typeof event.payload === 'object'
        ? event.payload
        : {}

    try {
      const handler = handlers[action]
      if (!handler) {
        return fail(`Unknown action: ${action}`, 'UNKNOWN_ACTION')
      }
      const result = await handler(payload, event, context)
      if (result == null) {
        console.error(`[${tag}] action ${action} returned empty`)
        return fail(`${action} returned empty`, 'INTERNAL_ERROR')
      }
      return result
    } catch (err) {
      if (err instanceof AppError) {
        return fail(err.message, err.code)
      }
      console.error(`[${tag}]`, action, err)
      return fail(err && err.message ? err.message : String(err), 'INTERNAL_ERROR')
    }
  }
}

module.exports = { createMain }
