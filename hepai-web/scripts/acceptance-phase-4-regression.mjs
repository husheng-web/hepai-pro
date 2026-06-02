/**
 * Phase 4 final acceptance: scan 5 states + main flow regression.
 * Usage: node scripts/acceptance-phase-4-regression.mjs [baseUrl]
 */
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE_URL = process.argv[2] ?? 'http://127.0.0.1:4173'
const STORAGE_KEY = 'hepai-app-state-v1'

function resolveChromiumPath() {
  const base = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright')
  const candidates = [
    path.join(base, 'chromium-1223', 'chrome-win64', 'chrome.exe'),
    path.join(base, 'chromium_headless_shell-1223', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  return candidates.find(existsSync)
}

const scanCases = [
  {
    type: 'card',
    route: '/scan?type=card',
    expectText: '陈菁菁',
    cta: '查看详细资料',
    afterUrlIncludes: '/card/',
  },
  {
    type: 'activity',
    route: '/scan?type=activity',
    expectText: '活动码',
    cta: '进入活动',
    afterUrlIncludes: '/activity/switch',
  },
  {
    type: 'meetup',
    route: '/scan?type=meetup',
    expectText: '相认码',
    cta: '进入找人模式',
    afterUrlIncludes: '/meetup/',
  },
  {
    type: 'invalid',
    route: '/scan?type=invalid',
    expectText: '这个二维码无法识别',
    cta: '重新扫码',
    stayType: 'invalid',
  },
  {
    type: 'expired',
    route: '/scan?type=expired',
    expectText: '这个二维码已过期',
    secondaryCta: '返回当前活动',
    stayType: 'expired',
  },
]

async function main() {
  const { chromium } = await import('playwright')
  const chromiumPath = resolveChromiumPath()
  const browser = await chromium.launch({
    headless: true,
    ...(chromiumPath ? { executablePath: chromiumPath } : {}),
  })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()

  const consoleErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(String(err.message || err)))

  const apiRequests = []
  page.on('request', (req) => {
    const url = req.url()
    if (url.includes('/api/v1')) apiRequests.push(url)
  })

  const scanResults = []
  for (const c of scanCases) {
    const result = { type: c.type, route: c.route, ok: true, notes: [] }
    try {
      await page.goto(`${BASE_URL}${c.route}`, { waitUntil: 'networkidle', timeout: 30000 })
      const body = await page.textContent('body')
      if (!body?.includes(c.expectText)) {
        result.ok = false
        result.notes.push(`missing text: ${c.expectText}`)
      }
      if (c.cta) {
        await page.getByRole('button', { name: c.cta }).click()
        await page.waitForTimeout(600)
        const url = page.url()
        if (c.stayType) {
          if (!url.includes(`type=${c.stayType}`)) {
            result.ok = false
            result.notes.push(`expected stay type=${c.stayType}, got ${url}`)
          }
          if (url.includes('type=card')) {
            result.ok = false
            result.notes.push('incorrectly navigated to type=card')
          }
        } else if (c.afterUrlIncludes && !url.includes(c.afterUrlIncludes)) {
          result.ok = false
          result.notes.push(`expected url includes ${c.afterUrlIncludes}, got ${url}`)
        }
      }
      if (c.secondaryCta) {
        await page.goto(`${BASE_URL}${c.route}`, { waitUntil: 'networkidle' })
        await page.getByRole('button', { name: c.secondaryCta }).click()
        await page.waitForTimeout(600)
        const url = page.url()
        if (!url.includes(`type=${c.stayType}`)) {
          result.ok = false
          result.notes.push(`secondary: expected stay type=${c.stayType}, got ${url}`)
        }
      }
    } catch (e) {
      result.ok = false
      result.notes.push(String(e.message || e))
    }
    scanResults.push(result)
  }

  // Main flow regression
  const flowSteps = []
  const step = (name, ok, note = '') => flowSteps.push({ name, ok, note })

  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' })
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY)
    await page.reload({ waitUntil: 'networkidle' })

    await page.getByRole('button', { name: /微信一键登录/ }).click()
    await page.waitForURL('**/onboarding**', { timeout: 10000 })
    step('1 login → onboarding', page.url().includes('/onboarding'))

    await page.getByRole('button', { name: /生成商务画像|下一步|开始/ }).first().click()
    await page.waitForTimeout(800)
    step('2 completeOnboarding', true)

    await page.goto(`${BASE_URL}/onboarding/confirm`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /确认并开始匹配|开始匹配/ }).click()
    await page.waitForURL('**/home**', { timeout: 10000 })
    step('3 confirmProfile → home', page.url().includes('/home'))

    await page.goto(`${BASE_URL}/match`, { waitUntil: 'networkidle' })
    const matchName = await page.locator('h2').first().textContent()
    step('4 home/match readable', !!matchName?.trim())

    await page.getByRole('button', { name: '发送约见卡' }).click()
    await page.waitForURL('**/meetup/send/**', { timeout: 10000 })
    const sendUserId = page.url().split('/').pop()
    await page.getByRole('button', { name: /发送约见卡|确认发送/ }).click()
    await page.waitForTimeout(800)
    await page.waitForURL('**/inbox**', { timeout: 15000 })
    step('5 createMeetupCard → inbox', page.url().includes('/inbox'))

    await page.goto(`${BASE_URL}/match`, { waitUntil: 'networkidle' })
    const matchNameAfter = await page.locator('h2').first().textContent()
    step('5b match dedupe', matchNameAfter !== matchName, `before=${matchName} after=${matchNameAfter}`)

    await page.goto(`${BASE_URL}/inbox`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /同意见面|同意/ }).first().click()
    await page.waitForTimeout(800)
    step('6 acceptMeetup', true)

    await page.goto(`${BASE_URL}/meetup/1`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /进入找人模式|找人模式/ }).click()
    await page.waitForURL('**/find**', { timeout: 10000 })
    await page.getByRole('button', { name: /确认已碰面|已碰面/ }).click()
    await page.waitForTimeout(800)
    await page.waitForURL('**/memo**', { timeout: 15000 })
    step('7 find → confirmMet → memo', page.url().includes('/memo'))

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dateStr = tomorrow.toISOString().slice(0, 10)
    await page.locator('button', { hasText: '迫切' }).click()
    await page.locator('input[type="date"]').fill(dateStr)
    await page.locator('textarea').fill('回归测试备忘')
    await page.getByRole('button', { name: /保存并生成任务/ }).click()
    await page.waitForTimeout(800)
    await page.waitForURL('**/crm**', { timeout: 15000 })
    step('8 saveMemo → crm', page.url().includes('/crm'))

    await page.goto(`${BASE_URL}/contact/${sendUserId ?? 'u3'}`, { waitUntil: 'networkidle' })
    const contactOk = (await page.textContent('body'))?.includes('人脉档案')
    step('9 contact detail', !!contactOk)

    await page.getByRole('button', { name: '标记推进中' }).click()
    await page.waitForTimeout(800)
    step('9b markProgressing', true)

    const persisted = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)
    await page.reload({ waitUntil: 'networkidle' })
    const afterReload = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)
    step('10 localStorage persist', !!persisted && persisted === afterReload)
  } catch (e) {
    step('flow aborted', false, String(e.message || e))
  }

  await browser.close()

  const out = {
    baseUrl: BASE_URL,
    scanResults,
    flowSteps,
    consoleErrors: [...new Set(consoleErrors)],
    apiRequests,
    scanPass: scanResults.every((r) => r.ok),
    flowPass: flowSteps.every((s) => s.ok),
  }
  console.log(JSON.stringify(out, null, 2))
  if (!out.scanPass || !out.flowPass) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
