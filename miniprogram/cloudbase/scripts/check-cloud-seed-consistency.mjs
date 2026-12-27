#!/usr/bin/env node
/**
 * 校验 cloudbase/seed 本地数据一致性。
 *
 * 用法（hepai-taro 目录）：
 *   npm run check:seed
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SEED_DIR = path.resolve(__dirname, '../seed')
const IMPORT_DIR = path.resolve(__dirname, '../seed-import')
const CURRENT_ACTIVITY_ID = 'act1'
const DEMO_USER_IDS = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7']

async function readJsonArray(name) {
  const filePath = path.join(SEED_DIR, name)
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      throw new Error(`${name} 根节点必须是数组`)
    }
    return parsed
  } catch (e) {
    if (e.code === 'ENOENT') {
      throw new Error(`缺少 seed 文件: ${name}`)
    }
    throw e
  }
}

function profileUserIds(profiles) {
  return new Set(profiles.map((p) => p.userId).filter(Boolean))
}

function fail(errors) {
  console.error('\n=== seed 一致性检查失败 ===\n')
  for (const err of errors) console.error(`  ✗ ${err}`)
  process.exitCode = 1
}

function ok(msg) {
  console.log(`  ✓ ${msg}`)
}

function checkUsersDemo(usersDemo, userProfiles, matches, errors) {
  const demoIds = new Set(usersDemo.map((u) => u._id).filter(Boolean))
  const profileIds = profileUserIds(userProfiles)
  const demoErrors = []

  if (usersDemo.length !== DEMO_USER_IDS.length) {
    demoErrors.push(`users.demo 应有 ${DEMO_USER_IDS.length} 条，当前 ${usersDemo.length} 条`)
  }

  if (demoIds.has('u0')) {
    demoErrors.push('users.demo 不得包含 u0（避免覆盖当前登录用户 openid）')
  } else {
    ok('users.demo 不包含 u0')
  }

  for (const id of DEMO_USER_IDS) {
    if (!demoIds.has(id)) {
      demoErrors.push(`users.demo 缺少 ${id}`)
    }
  }
  if (!demoErrors.some((e) => e.startsWith('users.demo 缺少'))) {
    ok(`users.demo 包含 u1-u7 共 ${DEMO_USER_IDS.length} 条`)
  }

  for (const u of usersDemo) {
    if (!profileIds.has(u._id)) {
      demoErrors.push(`users.demo.${u._id} 在 user_profiles 中不存在`)
    }
  }
  if (!demoErrors.some((e) => e.startsWith('users.demo.') && e.includes('user_profiles'))) {
    ok('users.demo 每条均在 user_profiles 中有对应 userId')
  }

  const matchTargets = matches
    .map((m) => m.userId || m.targetUserId)
    .filter((id) => id && id !== 'u0')
  for (const targetId of matchTargets) {
    if (!demoIds.has(targetId)) {
      demoErrors.push(`matches 推荐目标 ${targetId} 不在 users.demo（u1-u7）中`)
    }
    if (!profileIds.has(targetId)) {
      demoErrors.push(`matches 推荐目标 ${targetId} 不在 user_profiles 中`)
    }
  }
  if (
    !demoErrors.some((e) => e.startsWith('matches 推荐目标')) &&
    matchTargets.length > 0
  ) {
    ok(`matches 推荐目标（${matchTargets.length} 条）均在 users.demo 与 user_profiles 中`)
  }

  for (const err of demoErrors) errors.push(err)
  if (!demoErrors.length) {
    ok('users.demo 与 user_profiles / matches 一致')
  }
}

async function main() {
  console.log('=== CloudBase seed 一致性检查 ===')
  console.log(`目录: ${SEED_DIR}\n`)

  const [
    activities,
    activityMembers,
    userProfiles,
    matches,
    meetingPoints,
    meetups,
    contacts,
    users,
  ] = await Promise.all([
    readJsonArray('activities.json'),
    readJsonArray('activity_members.json'),
    readJsonArray('user_profiles.json'),
    readJsonArray('matches.json'),
    readJsonArray('meeting_points.json'),
    readJsonArray('meetups.json'),
    readJsonArray('contacts.json'),
    readJsonArray('users.json'),
  ])

  const errors = []
  const profileIds = profileUserIds(userProfiles)
  const userDocIds = new Set(users.map((u) => u._id).filter(Boolean))
  const activityIds = new Set(activities.map((a) => a._id).filter(Boolean))

  if (!activityIds.has(CURRENT_ACTIVITY_ID)) {
    errors.push(`activities 中缺少当前活动 ${CURRENT_ACTIVITY_ID}`)
  } else {
    ok(`当前活动 ${CURRENT_ACTIVITY_ID} 存在`)
  }

  if (userProfiles.length < 5) {
    errors.push(`user_profiles 仅 ${userProfiles.length} 条，建议至少 5-8 个测试用户`)
  } else {
    ok(`user_profiles 共 ${userProfiles.length} 条`)
  }

  if (users.length < 5) {
    errors.push(`users 仅 ${users.length} 条，建议至少 5-8 个测试用户`)
  } else {
    ok(`users 共 ${users.length} 条`)
  }

  for (const id of profileIds) {
    if (!userDocIds.has(id)) {
      errors.push(`user_profiles.userId=${id} 在 users 中不存在`)
    }
  }
  if (!errors.some((e) => e.includes('user_profiles.userId'))) {
    ok('user_profiles.userId 均存在于 users')
  }

  for (const m of matches) {
    const targetId = m.userId || m.targetUserId
    if (!targetId) {
      errors.push(`matches.${m._id} 缺少 userId/targetUserId`)
      continue
    }
    if (!profileIds.has(targetId)) {
      errors.push(`matches.${m._id} userId=${targetId} 不在 user_profiles`)
    }
    if (m.viewerId && !profileIds.has(m.viewerId)) {
      errors.push(`matches.${m._id} viewerId=${m.viewerId} 不在 user_profiles`)
    }
  }
  if (!errors.some((e) => e.startsWith('matches.'))) {
    ok(`matches 共 ${matches.length} 条，targetUserId 均存在于 user_profiles`)
  }

  for (const m of activityMembers) {
    if (!profileIds.has(m.userId)) {
      errors.push(`activity_members.${m._id} userId=${m.userId} 不在 user_profiles`)
    }
    if (m.activityId && !activityIds.has(m.activityId)) {
      errors.push(`activity_members.${m._id} activityId=${m.activityId} 不存在`)
    }
  }
  if (!errors.some((e) => e.startsWith('activity_members.'))) {
    ok(`activity_members 共 ${activityMembers.length} 条，userId 均存在于 user_profiles`)
  }

  for (const m of meetups) {
    const targetId = m.toUserId || m.targetUserId
    if (targetId && !profileIds.has(targetId)) {
      errors.push(`meetups.${m._id} toUserId=${targetId} 不在 user_profiles`)
    }
    if (m.fromUserId && !profileIds.has(m.fromUserId)) {
      errors.push(`meetups.${m._id} fromUserId=${m.fromUserId} 不在 user_profiles`)
    }
  }
  if (!errors.some((e) => e.startsWith('meetups.'))) {
    ok(`meetups 共 ${meetups.length} 条，参与用户均存在于 user_profiles`)
  }

  for (const c of contacts) {
    const peerId = c.peerUserId || c.userId
    if (peerId && !profileIds.has(peerId)) {
      errors.push(`contacts.${c._id} peerUserId=${peerId} 不在 user_profiles`)
    }
    if (c.ownerUserId && !profileIds.has(c.ownerUserId)) {
      errors.push(`contacts.${c._id} ownerUserId=${c.ownerUserId} 不在 user_profiles`)
    }
  }
  if (!errors.some((e) => e.startsWith('contacts.'))) {
    ok(`contacts 共 ${contacts.length} 条，关联用户均存在于 user_profiles`)
  }

  for (const p of meetingPoints) {
    if (!p.activityId) {
      errors.push(`meeting_points.${p._id} 缺少 activityId`)
    } else if (!activityIds.has(p.activityId)) {
      errors.push(`meeting_points.${p._id} activityId=${p.activityId} 不存在`)
    }
  }
  if (!errors.some((e) => e.startsWith('meeting_points.'))) {
    ok(`meeting_points 共 ${meetingPoints.length} 条，均有有效 activityId`)
  }

  const u0 = users.find((u) => u._id === 'u0')
  if (!u0) {
    errors.push('users 缺少 u0（当前登录用户 seed 占位）')
  } else if (u0.openid) {
    errors.push('users.u0.openid 应为空字符串，供首次微信登录绑定')
  } else {
    ok('users.u0 存在且 openid 为空（可绑定真实 openid）')
  }

  const u1Profile = userProfiles.find((p) => p.userId === 'u1' && p.activityId === CURRENT_ACTIVITY_ID)
  if (!u1Profile) {
    errors.push('user_profiles 缺少 u1 @ act1（林微雨）')
  } else {
    ok(`测试用户 u1（${u1Profile.name || '林微雨'}）存在于 user_profiles`)
  }

  console.log('\n--- users.demo（重导专用，仅 u1-u7）---')
  let usersDemo
  try {
    usersDemo = await readJsonArray('users.demo.json')
  } catch (e) {
    errors.push(e.message)
    fail(errors)
    return
  }
  checkUsersDemo(usersDemo, userProfiles, matches, errors)

  const importDemoPath = path.join(IMPORT_DIR, 'users.demo.json')
  try {
    await fs.access(importDemoPath)
    const importRaw = await fs.readFile(importDemoPath, 'utf8')
    const importLines = importRaw.trim().split('\n').filter(Boolean)
    if (importLines.length !== usersDemo.length) {
      errors.push(
        `seed-import/users.demo.json 行数 ${importLines.length} 与 seed/users.demo.json ${usersDemo.length} 不一致，请运行 npm run seed:jsonl`,
      )
    } else {
      ok(`seed-import/users.demo.json 已生成（${importLines.length} 行 JSON Lines）`)
    }
  } catch {
    console.log('  ⚠ seed-import/users.demo.json 尚未生成（运行 npm run seed:jsonl 后会写入）')
  }

  console.log('\n--- users.u0.current（当前登录用户迁移，仅 u0 + 已绑定 openid）---')
  try {
    const u0Current = await readJsonArray('users.u0.current.json')
    if (u0Current.length !== 1) {
      errors.push(`users.u0.current.json 应仅含 1 条，当前 ${u0Current.length} 条`)
    } else {
      const row = u0Current[0]
      if (row._id !== 'u0') errors.push('users.u0.current._id 必须为 u0')
      if (!row.openid || String(row.openid).trim() === '') {
        errors.push('users.u0.current.openid 必须为非空（已绑定微信 openid）')
      }
      const required = [
        'nickName',
        'currentActivityId',
        'onboardingDone',
        'profileConfirmed',
        'quotaTotal',
        'quotaUsed',
      ]
      for (const key of required) {
        if (row[key] === undefined) errors.push(`users.u0.current 缺少字段 ${key}`)
      }
      if (row.currentActivityId && row.currentActivityId !== CURRENT_ACTIVITY_ID) {
        errors.push(`users.u0.current.currentActivityId 应为 ${CURRENT_ACTIVITY_ID}`)
      }
      if (DEMO_USER_IDS.includes(row._id)) {
        errors.push('users.u0.current 不得使用 u1-u7 作为 _id')
      }
      if (
        !errors.some((e) => e.startsWith('users.u0.current'))
      ) {
        ok(`users.u0.current 有效（${row.nickName || 'u0'}，openid 已绑定）`)
      }
      const u0Profile = userProfiles.find(
        (p) => p.userId === 'u0' && p.activityId === CURRENT_ACTIVITY_ID,
      )
      if (!u0Profile) {
        errors.push('user_profiles 缺少 u0 @ act1（users.u0.current 依赖此 profile）')
      }
      const u0Member = activityMembers.find(
        (m) => m.userId === 'u0' && m.activityId === CURRENT_ACTIVITY_ID,
      )
      if (!u0Member) {
        errors.push('activity_members 缺少 u0 @ act1')
      }
      const u0Matches = matches.filter((m) => m.viewerId === 'u0')
      if (!u0Matches.length) {
        errors.push('matches 缺少 viewerId=u0 的推荐记录')
      } else {
        ok(`matches 含 ${u0Matches.length} 条 viewerId=u0 推荐`)
      }
    }
    const u0ImportPath = path.join(IMPORT_DIR, 'users.u0.current.json')
    try {
      await fs.access(u0ImportPath)
      const lines = (await fs.readFile(u0ImportPath, 'utf8')).trim().split('\n').filter(Boolean)
      if (lines.length !== 1) {
        errors.push(`seed-import/users.u0.current.json 应为 1 行，当前 ${lines.length} 行`)
      } else {
        ok('seed-import/users.u0.current.json 已生成（1 行 JSON Lines）')
      }
    } catch {
      console.log('  ⚠ seed-import/users.u0.current.json 尚未生成')
    }
  } catch (e) {
    errors.push(e.message)
  }

  if (errors.length) {
    fail(errors)
    return
  }

  console.log('\n=== 全部通过 ===')
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
