#!/usr/bin/env node
/**
 * 将 cloudbase/seed/*.json（JSON 数组）转为 JSON Lines。
 *
 * 输出两份：
 * - seed-jsonl/*.jsonl  — 标准 JSON Lines 扩展名
 * - seed-import/*.json  — CloudBase 控制台仅接受 .json/.csv 后缀，内容仍为 JSON Lines（非数组）
 *
 * 不处理 users.json，避免覆盖真实 openid 用户。
 *
 * 用法：
 *   npm run seed:jsonl   （在 hepai-taro 目录）
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CLOUDBASE_ROOT = path.resolve(__dirname, '..')
const SEED_DIR = path.join(CLOUDBASE_ROOT, 'seed')
const OUT_JSONL_DIR = path.join(CLOUDBASE_ROOT, 'seed-jsonl')
const OUT_IMPORT_DIR = path.join(CLOUDBASE_ROOT, 'seed-import')

/** users.json 故意排除 */
const FILES = [
  'activities.json',
  'activity_members.json',
  'user_profiles.json',
  'matches.json',
  'meeting_points.json',
  'meetups.json',
  'contacts.json',
  'follow_ups.json',
  'memos.json',
]

function stripUndefined(value) {
  if (value === undefined) return undefined
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item))
  }
  const out = {}
  for (const [key, val] of Object.entries(value)) {
    if (val === undefined) continue
    out[key] = stripUndefined(val)
  }
  return out
}

function toJsonlLine(record) {
  const clean = stripUndefined(record)
  if (clean === undefined) {
    throw new Error('记录清洗后为 undefined，无法写入 JSON Lines')
  }
  return `${JSON.stringify(clean)}\n`
}

async function convertOne(filename) {
  const srcPath = path.join(SEED_DIR, filename)

  try {
    await fs.access(srcPath)
  } catch {
    console.log(`[skip] ${filename} — 源文件不存在，已跳过`)
    return { filename, status: 'skipped' }
  }

  const raw = await fs.readFile(srcPath, 'utf8')
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    console.error(`[error] ${filename} — JSON 解析失败: ${e.message}`)
    return { filename, status: 'error', reason: 'parse' }
  }

  if (!Array.isArray(parsed)) {
    console.error(
      `[error] ${filename} — 根节点必须是 JSON 数组，当前为 ${parsed === null ? 'null' : typeof parsed}`,
    )
    return { filename, status: 'error', reason: 'not_array' }
  }

  const lines = []
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i]
    if (item === undefined) {
      console.error(`[error] ${filename} — 第 ${i + 1} 条为 undefined`)
      return { filename, status: 'error', reason: 'undefined_item' }
    }
    try {
      lines.push(toJsonlLine(item))
    } catch (e) {
      console.error(`[error] ${filename} — 第 ${i + 1} 条: ${e.message}`)
      return { filename, status: 'error', reason: 'serialize' }
    }
  }

  const body = lines.join('')

  await fs.mkdir(OUT_JSONL_DIR, { recursive: true })
  await fs.mkdir(OUT_IMPORT_DIR, { recursive: true })

  const jsonlName = filename.replace(/\.json$/i, '.jsonl')
  const jsonlPath = path.join(OUT_JSONL_DIR, jsonlName)
  const importPath = path.join(OUT_IMPORT_DIR, filename)

  await fs.writeFile(jsonlPath, body, 'utf8')
  await fs.writeFile(importPath, body, 'utf8')

  console.log(
    `[ok] ${filename} — ${parsed.length} 条 → seed-jsonl/${jsonlName} + seed-import/${filename}`,
  )
  return { filename, status: 'ok', count: parsed.length, jsonlPath, importPath }
}

async function main() {
  console.log('=== CloudBase seed → JSON Lines ===')
  console.log(`源目录: ${SEED_DIR}`)
  console.log(`输出: ${OUT_JSONL_DIR}`)
  console.log(`控制台导入: ${OUT_IMPORT_DIR} （.json 后缀，内容为 JSON Lines）`)
  console.log('说明: users.json 不转换，避免覆盖真实 openid 用户\n')

  const results = []
  for (const file of FILES) {
    results.push(await convertOne(file))
  }

  const ok = results.filter((r) => r.status === 'ok')
  const skipped = results.filter((r) => r.status === 'skipped')
  const errors = results.filter((r) => r.status === 'error')

  console.log('\n--- 汇总 ---')
  console.log(`成功: ${ok.length}，跳过: ${skipped.length}，失败: ${errors.length}`)
  if (ok.length) {
    const total = ok.reduce((n, r) => n + (r.count || 0), 0)
    console.log(`共写入 ${total} 条记录（每个成功文件各写 jsonl + import 两份）`)
    console.log('\nCloudBase 控制台导入请使用 seed-import/ 下同名 .json 文件')
  }
  if (errors.length) {
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
