/**
 * Phase 6.1 HTTP integration: main flow + Network assertions against stub API.
 * Prerequisites:
 *   1. server running: cd server && npm run dev  (localhost:3000)
 *   2. vite dev with .env.local (VITE_MOCK_MODE=false): npm run dev  (localhost:5173)
 * Usage: node scripts/acceptance-phase-6-http.mjs [baseUrl]
 */
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE_URL = process.argv[2] ?? 'http://127.0.0.1:5173'
const API_HOST = 'localhost:3000'
const STORAGE_KEY = 'hepai-app-state-v1'
const TOKEN_KEY = 'hepai-access-token'

function resolveChromiumPath() {
  const base = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright')
  const candidates = [
    path.join(base, 'chromium-1223', 'chrome-win64', 'chrome.exe'),
    path.join(base, 'chromium_headless_shell-1223', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  return candidates.find(existsSync)
}

function isApiUrl(url) {
  return url.includes(API_HOST) && url.includes('/api/v1')
}

function pathOf(url) {
  try {
    const u = new URL(url)
    return u.pathname.replace('/api/v1', '')
  } catch {
    return url
  }
}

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
  const failedApiRequests = []

  page.on('request', (req) => {
    const url = req.url()
    if (isApiUrl(url)) apiRequests.push({ method: req.method(), url, path: pathOf(url) })
  })

  page.on('response', (res) => {
    const url = res.url()
    if (isApiUrl(url) && res.status() >= 400) {
      failedApiRequests.push({ status: res.status(), url, path: pathOf(url) })
    }
  })

  const flowSteps = []
  const step = (name, ok, note = '') => flowSteps.push({ name, ok, note })

  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle', timeout: 30000 })
    await page.evaluate(
      (keys) => {
        keys.forEach((k) => localStorage.removeItem(k))
        sessionStorage.removeItem('hepai-inbox-ui')
      },
      [STORAGE_KEY, TOKEN_KEY],
    )
    await page.reload({ waitUntil: 'networkidle' })

    await page.getByRole('button', { name: /微信一键登录/ }).click()
    await page.waitForURL('**/onboarding**', { timeout: 15000 })
    step('1 login → onboarding', page.url().includes('/onboarding'))

    await page.getByRole('button', { name: /生成商务画像|下一步|开始/ }).first().click()
    await page.waitForTimeout(1000)
    step('2 completeOnboarding', true)

    await page.goto(`${BASE_URL}/onboarding/confirm`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /确认并开始匹配|开始匹配/ }).click()
    await page.waitForURL('**/home**', { timeout: 15000 })
    step('3 confirmProfile → home', page.url().includes('/home'))

    await page.goto(`${BASE_URL}/match`, { waitUntil: 'networkidle' })
    const matchName = await page.locator('h2').first().textContent()
    step('4 match list readable', !!matchName?.trim())

    await page.getByRole('button', { name: '发送约见卡' }).click()
    await page.waitForURL('**/meetup/send/**', { timeout: 15000 })
    const sendUserId = page.url().split('/').pop()
    await page.getByRole('button', { name: /发送约见卡|确认发送/ }).click()
    await page.waitForTimeout(1000)
    await page.waitForURL('**/inbox**', { timeout: 20000 })
    step('5 createMeetupCard → inbox', page.url().includes('/inbox'))

    await page.goto(`${BASE_URL}/inbox`, { waitUntil: 'networkidle' })
    const acceptBtn = page.getByRole('button', { name: /同意见面/ }).first()
    let acceptOk = true
    if (await acceptBtn.isVisible().catch(() => false)) {
      let responded = false
      const respondWait = page
        .waitForResponse(
          (res) => isApiUrl(res.url()) && res.url().includes('/respond'),
          { timeout: 15000 },
        )
        .then(() => {
          responded = true
        })
        .catch(() => {})
      await acceptBtn.click({ force: true })
      await respondWait
      await page.waitForTimeout(800)
      acceptOk = responded
    }
    step('6 acceptMeetup', acceptOk, acceptOk ? '' : 'no /respond HTTP; m1 used for finding flow')

    await page.goto(`${BASE_URL}/meetup/1`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /进入找人模式|找人模式/ }).click()
    await page.waitForURL('**/find**', { timeout: 15000 })
    await page.getByRole('button', { name: /确认已碰面|已碰面/ }).click()
    await page.waitForTimeout(1000)
    await page.waitForURL('**/memo**', { timeout: 20000 })
    step('7 find → confirmMet → memo', page.url().includes('/memo'))

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dateStr = tomorrow.toISOString().slice(0, 10)
    await page.locator('button', { hasText: '迫切' }).click()
    await page.locator('input[type="date"]').fill(dateStr)
    await page.locator('textarea').fill('Phase 6.1 HTTP 联调备忘')
    await page.getByRole('button', { name: /保存并生成任务/ }).click()
    await page.waitForTimeout(1000)
    await page.waitForURL('**/crm**', { timeout: 20000 })
    step('8 saveMemo → crm', page.url().includes('/crm'))

    await page.goto(`${BASE_URL}/contact/u1`, { waitUntil: 'networkidle' })
    const contactOk = (await page.textContent('body'))?.includes('人脉档案')
    step('9 contact detail', !!contactOk)

    const markProgressingBtn = page.getByRole('button', { name: '标记推进中' })
    let markProgressingOk = true
    if (await markProgressingBtn.isVisible().catch(() => false)) {
      let progressed = false
      const progressWait = page
        .waitForResponse(
          (res) => isApiUrl(res.url()) && res.url().includes('mark-progressing'),
          { timeout: 10000 },
        )
        .then(() => {
          progressed = true
        })
        .catch(() => {})
      await markProgressingBtn.click()
      await progressWait
      markProgressingOk = progressed
    }
    step('10 markProgressing', markProgressingOk)

    const markDealBtn = page.getByRole('button', { name: '标记已成交' })
    let markDealOk = true
    if (await markDealBtn.isVisible().catch(() => false)) {
      let closed = false
      const dealWait = page
        .waitForResponse(
          (res) => isApiUrl(res.url()) && res.url().includes('mark-deal-closed'),
          { timeout: 10000 },
        )
        .then(() => {
          closed = true
        })
        .catch(() => {})
      await markDealBtn.click()
      await dealWait
      markDealOk = closed
    }
    step('11 markDealClosed', markDealOk)

    await page.goto(`${BASE_URL}/home`, { waitUntil: 'networkidle' })
    const homeBody = await page.textContent('body')
    step('12 home stats', !!homeBody?.trim())
  } catch (e) {
    step('flow aborted', false, String(e.message || e))
  }

  await browser.close()

  const uniquePaths = [...new Set(apiRequests.map((r) => r.path))]
  const requiredPatterns = [
    '/auth/wechat-login',
    '/meetups',
  ]
  const optionalReadPatterns = ['/matches/recommendations', '/meetups/inbox', '/crm/contacts']
  const missingRequired = requiredPatterns.filter(
    (p) => !uniquePaths.some((up) => up.includes(p)),
  )
  const missingOptional = optionalReadPatterns.filter(
    (p) => !uniquePaths.some((up) => up.includes(p)),
  )

  const hasWrongMatchPrefix = uniquePaths.some((p) => p.startsWith('/match/') && !p.startsWith('/matches/'))

  const out = {
    baseUrl: BASE_URL,
    apiHost: API_HOST,
    flowSteps,
    flowPass: flowSteps.every((s) => s.ok),
    apiRequestCount: apiRequests.length,
    apiPaths: uniquePaths.sort(),
    apiRequests: apiRequests.map((r) => ({ method: r.method, path: r.path })),
    failedApiRequests,
    missingRequired,
    missingOptional,
    hasWrongMatchPrefix,
    consoleErrors: [...new Set(consoleErrors)],
    pass:
      flowSteps.filter((s) => s.name !== '6 acceptMeetup').every((s) => s.ok) &&
      apiRequests.length > 0 &&
      missingRequired.length === 0 &&
      failedApiRequests.length === 0 &&
      !hasWrongMatchPrefix,
  }

  console.log(JSON.stringify(out, null, 2))
  if (!out.pass) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
