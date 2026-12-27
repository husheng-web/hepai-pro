#!/usr/bin/env node
/**
 * @deprecated 请改用 copy-common.mjs（prepare:cloudfunctions）
 * 旧方案：vendor node_modules/hepai-common + 本地 npm install，会导致 CloudBase writeRuntimeFile 崩溃。
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'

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

function runNpmInstall(cwd, label) {
  console.log(`[npm] ${label}: npm install --omit=dev`)
  execSync('npm install --omit=dev', {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' },
  })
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

  console.log(`[ok] ${fnName}/node_modules/hepai-common`)
  return true
}

async function verifyWxServerSdk(fnName) {
  const sdkPath = path.join(CF_ROOT, fnName, 'node_modules', 'wx-server-sdk')
  if (!(await pathExists(sdkPath))) {
    throw new Error(`${fnName}: 缺少 node_modules/wx-server-sdk，请检查 npm install`)
  }
}

async function prepareFunction(fnName, withInstall) {
  const fnDir = path.join(CF_ROOT, fnName)
  if (!(await pathExists(path.join(fnDir, 'package.json')))) {
    console.warn(`[skip] ${fnName}`)
    return false
  }

  if (withInstall) {
    runNpmInstall(fnDir, fnName)
  }

  const vendored = await vendorToFunction(fnName)
  if (!vendored) return false

  if (withInstall) {
    await verifyWxServerSdk(fnName)
  }

  return true
}

async function main() {
  if (!(await pathExists(COMMON_DIR))) {
    console.error('未找到 common 目录:', COMMON_DIR)
    process.exit(1)
  }

  const argv = process.argv.slice(2)
  const withInstall = !argv.includes('--no-install')
  const args = argv.filter((a) => !a.startsWith('-'))
  const targets = args.length > 0 ? args : DEFAULT_TARGETS

  console.log('=== vendor hepai-common + install deps ===')
  console.log('源码:', COMMON_DIR)
  console.log('目标:', targets.join(', '))
  console.log('安装依赖:', withInstall ? '是' : '否（仅 vendor）')
  console.log('')

  if (withInstall) {
    console.log('--- common ---')
    runNpmInstall(COMMON_DIR, 'common')
  }

  let okCount = 0
  for (const name of targets) {
    console.log('')
    console.log(`--- ${name} ---`)
    if (await prepareFunction(name, withInstall)) okCount += 1
  }

  console.log('')
  console.log(`完成: ${okCount}/${targets.length} 个云函数已就绪`)
  console.log('')
  console.log('下一步（微信开发者工具）：')
  console.log('  1. 对每个云函数右键 → 上传并部署：所有文件')
  console.log('  2. 推荐部署: auth, activity, match, meetup, crm')
  console.log('  3. 不要使用「云端安装依赖」（会丢失 file:../common 与本地 node_modules）')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
