/**
 * 清理写入 CloudBase 文档的字段，避免 undefined 导致 set/add/update 失败。
 */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isDbSpecialValue(value) {
  if (!isPlainObject(value)) return false
  const name = value.constructor && value.constructor.name
  if (name === 'ServerDate') return true
  if (Object.prototype.hasOwnProperty.call(value, '$date')) return true
  if (Object.prototype.hasOwnProperty.call(value, 'offset')) return true
  return false
}

function cleanForDb(obj) {
  if (obj === undefined) return undefined
  if (obj === null) return null
  if (Array.isArray(obj)) {
    return obj.map((item) => (item === undefined ? null : cleanForDb(item)))
  }
  if (!isPlainObject(obj)) return obj
  if (isDbSpecialValue(obj)) return obj

  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      out[key] = cleanForDb(value)
    } else if (isPlainObject(value)) {
      out[key] = isDbSpecialValue(value) ? value : cleanForDb(value)
    } else {
      out[key] = value
    }
  }
  return out
}

function logSafe(data) {
  try {
    return JSON.stringify(data, (_key, value) => {
      if (isDbSpecialValue(value)) return '<serverDate>'
      return value
    })
  } catch (e) {
    return String(data)
  }
}

/** 云函数返回值必须可 JSON 序列化，剥离 ServerDate 等特殊对象 */
function serializeForApi(value) {
  if (value === undefined) return null
  if (value === null) return null
  if (isDbSpecialValue(value)) return Date.now()
  if (Array.isArray(value)) return value.map((item) => serializeForApi(item))
  if (!isPlainObject(value)) return value
  const out = {}
  for (const [key, val] of Object.entries(value)) {
    if (val === undefined) continue
    out[key] = serializeForApi(val)
  }
  return out
}

module.exports = {
  cleanForDb,
  logSafe,
  serializeForApi,
}
