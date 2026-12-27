#!/usr/bin/env node
/**
 * 检查云函数部署包是否符合「源码 + common/ + 云端安装依赖」规范。
 *
 * 用法：
 *   node miniprogram/cloudfunctions/scripts/check-cloudfunction-package.mjs
 *   node miniprogram/cloudfunctions/scripts/check-cloudfunction-package.mjs meetup
 */
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CF_ROOT = path.resolve(__dirname, '..')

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

async function pathExists(p) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

async function checkFunction(fnName) {
  const fnDir = path.join(CF_ROOT, fnName)
  const errors = []

  if (!(await pathExists(fnDir))) {
    return { fnName, ok: false, errors: ['目录不存在'] }
  }

  if (!(await pathExists(path.join(fnDir, 'index.js')))) {
    errors.push('缺少 index.js')
  }
  const pkgPath = path.join(fnDir, 'package.json')
  if (!(await pathExists(pkgPath))) {
    errors.push('缺少 package.json')
  } else {
    const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'))
    const deps = pkg.dependencies ?? {}
    const keys = Object.keys(deps)
    if (keys.includes('hepai-common')) {
      errors.push('package.json 仍含 hepai-common 依赖')
    }
    if (Object.values(deps).some((v) => typeof v === 'string' && v.startsWith('file:'))) {
      errors.push('package.json 仍含 file: 协议依赖')
    }
    if (!(keys.length === 1 && keys[0] === 'wx-server-sdk')) {
      errors.push(`dependencies 应为仅 wx-server-sdk，当前: ${keys.join(', ') || '(空)'}`)
    }
  }

  if (!(await pathExists(path.join(fnDir, 'common', 'index.js')))) {
    errors.push('缺少 common/index.js')
  }
  if (await pathExists(path.join(fnDir, 'node_modules'))) {
    errors.push('存在 node_modules（部署前请运行 prepare:cloudfunctions 删除）')
  }
  if (await pathExists(path.join(fnDir, 'package-lock.json'))) {
    errors.push('存在 package-lock.json')
  }
  if (await pathExists(path.join(fnDir, 'common', 'node_modules'))) {
    errors.push('common/ 内存在 node_modules')
  }
  if (await pathExists(path.join(fnDir, 'common', 'package-lock.json'))) {
    errors.push('common/ 内存在 package-lock.json')
  }

  return { fnName, ok: errors.length === 0, errors }
}

async function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'))
  const targets = args.length > 0 ? args : DEFAULT_TARGETS

  console.log('=== check cloud function packages ===')
  console.log('目标:', targets.join(', '))
  console.log('')

  let pass = 0
  for (const name of targets) {
    const result = await checkFunction(name)
    if (result.ok) {
      console.log(`[PASS] ${name}`)
      pass += 1
    } else {
      console.log(`[FAIL] ${name}`)
      for (const e of result.errors) console.log(`       - ${e}`)
    }
  }

  console.log('')
  console.log(`结果: ${pass}/${targets.length} 通过`)
  if (pass !== targets.length) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
