/**
 * seed 演示主账号白名单：仅 DEMO_PRIMARY_OPENID 可绑定 / 迁移到 u0。
 * 生产环境可在云函数环境变量中设置 DEMO_SEED_USER_ENABLED=false 关闭。
 */
const DEMO_SEED_USER_ENABLED = process.env.DEMO_SEED_USER_ENABLED !== 'false'

const DEMO_PRIMARY_OPENID =
  process.env.DEMO_PRIMARY_OPENID || 'oU5pJ3SNmeAOHHTRAyXbOkUivW1U'

function isDemoPrimaryOpenid(openid) {
  return DEMO_SEED_USER_ENABLED && String(openid) === DEMO_PRIMARY_OPENID
}

function maskOpenid(openid) {
  const s = String(openid || '')
  if (s.length <= 8) return s
  return `${s.slice(0, 6)}...`
}

module.exports = {
  DEMO_SEED_USER_ENABLED,
  DEMO_PRIMARY_OPENID,
  isDemoPrimaryOpenid,
  maskOpenid,
}
