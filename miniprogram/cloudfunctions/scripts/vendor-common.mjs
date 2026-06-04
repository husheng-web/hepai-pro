#!/usr/bin/env node
/**
 * 将 common/ 源码 vendor 到各云函数 node_modules/hepai-common。
 * CloudBase「云端安装依赖」无法解析 file:../common，部署前必须执行本脚本。
 *
 * 用法（在仓库根目录或 cloudfunctions 目录）：
 *   node miniprogram/cloudfunctions/scripts/vendor-common.mjs
 *   node miniprogram/cloudfunctions/scripts/vendor-common.mjs auth
 *   node miniprogram/cloudfunctions/scripts/vendor-common.mjs auth activity match
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CF_ROOT = path.resolve(__dirname, '..')
const COMMON_DIR = path.join(CF_ROOT, 'common')

/** 依赖 hepai-common 的云函数（与 package.json 中 file:../common 一致） */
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

const SKIP_NAMES = new Set(['node_modules', 'package-lock.json', '.package-lock.json'])

async function pathExists(p) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

/** 仅复制 common 源码与 package.json，不复制 common/node_modules */
async function copyCommonPackage(destDir) {
  await fs.mkdir(destDir, { recursive: true })
  const entries = await fs.readdir(COMMON_DIR, { withFileTypes: true })
  for (const ent of entries) {
    if (SKIP_NAMES.has(ent.name)) continue
    const src = path.join(COMMON_DIR, ent.name)
    const dest = path.join(destDir, ent.name)
    if (ent.isDirectory()) {
      await fs.cp(src, dest, {
        recursive: true,
        filter: (srcPath) => {
          const base = path.basename(srcPath)
          return base !== 'node_modules'
        },
      })
    } else {
      await fs.cp(src, dest)
    }
  }
}

async function vendorToFunction(fnName) {
  const fnDir = path.join(CF_ROOT, fnName)
  const pkgPath = path.join(fnDir, 'package.json')
  if (!(await pathExists(pkgPath))) {
    console.warn(`[skip] ${fnName}: 无 package.json`)
    return false
  }

  const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'))
  const dep = pkg.dependencies?.['hepai-common']
  if (!dep) {
    console.warn(`[skip] ${fnName}: package.json 未声明 hepai-common`)
    return false
  }

  const dest = path.join(fnDir, 'node_modules', 'hepai-common')
  await fs.rm(dest, { recursive: true, force: true })
  await copyCommonPackage(dest)

  const mainFile = path.join(dest, 'package.json')
  const mainJson = JSON.parse(await fs.readFile(mainFile, 'utf8'))
  if (mainJson.name !== 'hepai-common' || mainJson.main !== 'index.js') {
    throw new Error(`${fnName}: vendored package.json 异常`)
  }
  if (!(await pathExists(path.join(dest, 'index.js')))) {
    throw new Error(`${fnName}: 缺少 index.js`)
  }

  console.log(`[ok] ${fnName}/node_modules/hepai-common  (${dep})`)
  return true
}

async function main() {
  if (!(await pathExists(COMMON_DIR))) {
    console.error('未找到 common 目录:', COMMON_DIR)
    process.exit(1)
  }

  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'))
  const targets = args.length > 0 ? args : DEFAULT_TARGETS

  console.log('=== vendor hepai-common ===')
  console.log('源码:', COMMON_DIR)
  console.log('目标:', targets.join(', '))
  console.log('')

  let okCount = 0
  for (const name of targets) {
    if (await vendorToFunction(name)) okCount += 1
  }

  console.log('')
  console.log(`完成: ${okCount}/${targets.length} 个云函数已写入 node_modules/hepai-common`)
  console.log('')
  console.log('下一步（微信开发者工具）：')
  console.log('  1. 右键 cloudfunctions/auth → 上传并部署：所有文件')
  console.log('  2. 不要单独使用「云端安装依赖」（会覆盖本地 file 依赖）')
  console.log('  3. 若 auth 仍缺 wx-server-sdk，可在 auth 目录本地 npm install 后再「所有文件」上传')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
