#!/usr/bin/env node
/**
 * 准备云函数部署包：清理 node_modules / lock，复制 common 源码到各函数 common/。
 *
 * 用法：
 *   node miniprogram/cloudfunctions/scripts/copy-common.mjs
 *   node miniprogram/cloudfunctions/scripts/copy-common.mjs meetup auth
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CF_ROOT = path.resolve(__dirname, '..')
const COMMON_SRC = path.join(CF_ROOT, 'common')

const DEFAULT_TARGETS = [
  'auth',
  'activity',
  'match',
  'meetup',
  'crm',
  'ai',
  'notification',
  'scan',
]

/** 复制 common 时跳过的条目（非业务源码） */
const COPY_SKIP = new Set([
  'node_modules',
  'package-lock.json',
  '.package-lock.json',
  'package.json',
  '.DS_Store',
  'Thumbs.db',
])

async function pathExists(p) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

async function rmIfExists(p, label) {
  if (!(await pathExists(p))) return false
  await fs.rm(p, { recursive: true, force: true })
  console.log(`[clean] ${label}`)
  return true
}

async function copyCommonTo(destDir) {
  await fs.rm(destDir, { recursive: true, force: true })
  await fs.mkdir(destDir, { recursive: true })

  const entries = await fs.readdir(COMMON_SRC, { withFileTypes: true })
  for (const ent of entries) {
    if (COPY_SKIP.has(ent.name) || ent.name.startsWith('.')) continue
    const src = path.join(COMMON_SRC, ent.name)
    const dest = path.join(destDir, ent.name)
    if (ent.isDirectory()) {
      await fs.cp(src, dest, {
        recursive: true,
        filter: (srcPath) => {
          const base = path.basename(srcPath)
          return base !== 'node_modules' && !base.startsWith('.')
        },
      })
    } else {
      await fs.cp(src, dest)
    }
  }

  if (!(await pathExists(path.join(destDir, 'index.js')))) {
    throw new Error(`复制后缺少 index.js: ${destDir}`)
  }
}

async function inspectFunction(fnName) {
  const fnDir = path.join(CF_ROOT, fnName)
  const pkgPath = path.join(fnDir, 'package.json')
  let pkg = {}
  if (await pathExists(pkgPath)) {
    pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'))
  }
  const deps = pkg.dependencies ?? {}
  const depKeys = Object.keys(deps)

  const commonDir = path.join(fnDir, 'common')
  let commonHasNodeModules = false
  let commonHasLock = false
  let commonHasPackageJson = false
  if (await pathExists(commonDir)) {
    commonHasNodeModules = await pathExists(path.join(commonDir, 'node_modules'))
    commonHasLock = await pathExists(path.join(commonDir, 'package-lock.json'))
    commonHasPackageJson = await pathExists(path.join(commonDir, 'package.json'))
  }

  return {
    fnName,
    hasIndex: await pathExists(path.join(fnDir, 'index.js')),
    hasPackageJson: await pathExists(pkgPath),
    hasCommon: await pathExists(commonDir),
    hasNodeModules: await pathExists(path.join(fnDir, 'node_modules')),
    hasPackageLock: await pathExists(path.join(fnDir, 'package-lock.json')),
    hasFileCommonDep: depKeys.includes('hepai-common'),
    hasFileProtocol: Object.values(deps).some(
      (v) => typeof v === 'string' && v.startsWith('file:'),
    ),
    depsOnlyWxSdk: depKeys.length === 1 && depKeys[0] === 'wx-server-sdk',
    depKeys,
    commonHasNodeModules,
    commonHasLock,
    commonHasPackageJson,
  }
}

function printInspect(report) {
  const ok = (v) => (v ? '✓' : '✗')
  console.log(`  index.js          ${ok(report.hasIndex)}`)
  console.log(`  package.json      ${ok(report.hasPackageJson)}`)
  console.log(`  common/           ${ok(report.hasCommon)}`)
  console.log(`  无 node_modules   ${ok(!report.hasNodeModules)}`)
  console.log(`  无 package-lock   ${ok(!report.hasPackageLock)}`)
  console.log(`  无 file:../common  ${ok(!report.hasFileCommonDep && !report.hasFileProtocol)}`)
  console.log(`  deps=wx-server-sdk ${ok(report.depsOnlyWxSdk)}${report.depKeys.length ? ` (${report.depKeys.join(', ')})` : ''}`)
  console.log(`  common 无 node_modules ${ok(!report.commonHasNodeModules)}`)
  console.log(`  common 无 lock         ${ok(!report.commonHasLock)}`)
  console.log(`  common 无 package.json ${ok(!report.commonHasPackageJson)}`)
}

async function prepareFunction(fnName) {
  const fnDir = path.join(CF_ROOT, fnName)
  if (!(await pathExists(fnDir))) {
    console.warn(`[skip] ${fnName}: 目录不存在`)
    return null
  }

  console.log(`--- ${fnName} ---`)
  await rmIfExists(path.join(fnDir, 'node_modules'), `${fnName}/node_modules`)
  await rmIfExists(path.join(fnDir, 'package-lock.json'), `${fnName}/package-lock.json`)
  await rmIfExists(path.join(fnDir, 'common'), `${fnName}/common (old)`)

  const dest = path.join(fnDir, 'common')
  await copyCommonTo(dest)
  console.log(`[ok] ${fnName}/common`)

  const report = await inspectFunction(fnName)
  printInspect(report)
  console.log('')
  return report
}

async function main() {
  if (!(await pathExists(COMMON_SRC))) {
    console.error('未找到 common 源码目录:', COMMON_SRC)
    process.exit(1)
  }

  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'))
  const targets = args.length > 0 ? args : DEFAULT_TARGETS

  console.log('=== prepare cloud functions ===')
  console.log('源码:', COMMON_SRC)
  console.log('目标:', targets.join(', '))
  console.log('')

  const reports = []
  for (const name of targets) {
    const report = await prepareFunction(name)
    if (report) reports.push(report)
  }

  const failed = reports.filter(
    (r) =>
      !r.hasIndex ||
      !r.hasPackageJson ||
      !r.hasCommon ||
      r.hasNodeModules ||
      r.hasPackageLock ||
      r.hasFileCommonDep ||
      r.hasFileProtocol ||
      !r.depsOnlyWxSdk ||
      r.commonHasNodeModules ||
      r.commonHasLock,
  )

  console.log('=== 汇总 ===')
  console.log(`就绪: ${reports.length - failed.length}/${reports.length}`)
  if (failed.length > 0) {
    console.error('未通过:', failed.map((r) => r.fnName).join(', '))
    process.exit(1)
  }

  console.log('')
  console.log('部署（微信开发者工具）：')
  console.log('  右键云函数 → 上传并部署 → 云端安装依赖')
  console.log('  不要选择「所有文件」，不要上传本地 node_modules')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
