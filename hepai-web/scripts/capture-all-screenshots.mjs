/**
 * Capture all 31 routes at 390×844 for Phase 2.6 acceptance.
 * Usage: node scripts/capture-all-screenshots.mjs [baseUrl]
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '../acceptance/browser/all-pages')
const BASE_URL = process.argv[2] ?? 'http://127.0.0.1:4173'

const PAGES = [
  { name: '01-login', route: '/login', title: '登录/邀请码', figma: '48:109' },
  { name: '02-onboarding', route: '/onboarding', title: '极简入驻', figma: '48:10' },
  { name: '03-onboarding-confirm', route: '/onboarding/confirm', title: 'AI画像确认', figma: '51:9' },
  { name: '04-home', route: '/home', title: 'Dashboard', figma: '48:229' },
  { name: '05-match', route: '/match', title: 'AI匹配雷达', figma: '48:162' },
  { name: '06-card-u1', route: '/card/u1', title: '电子名片详情', figma: '48:386' },
  { name: '07-meetup-send-u1', route: '/meetup/send/u1', title: '线下约见卡', figma: '48:501' },
  { name: '08-inbox', route: '/inbox', title: '约见收件箱', figma: '51:123' },
  { name: '09-meetup-1', route: '/meetup/1', title: '约见详情', figma: '51:467' },
  { name: '10-meetup-1-find', route: '/meetup/1/find', title: '找人模式', figma: '48:622' },
  { name: '11-meetup-1-memo', route: '/meetup/1/memo', title: '商业备忘', figma: '49:1641' },
  { name: '12-crm-all', route: '/crm?tab=all', title: 'CRM-全部', figma: '49:1004' },
  { name: '13-crm-pending', route: '/crm?tab=pending', title: 'CRM-待见面', figma: '49:850' },
  { name: '14-crm-progress', route: '/crm?tab=progress', title: 'CRM-推进中', figma: '49:950' },
  { name: '15-crm-closed', route: '/crm?tab=closed', title: 'CRM-已成交', figma: '49:1050' },
  { name: '16-crm-none', route: '/crm?tab=none', title: 'CRM-暂无需求', figma: '49:1150' },
  { name: '17-contact-u1', route: '/contact/u1', title: '人脉详情', figma: '51:309' },
  { name: '18-profile', route: '/profile', title: '我的', figma: '51:1102' },
  { name: '19-icebreaker-u1', route: '/icebreaker/u1', title: 'AI破冰话题', figma: '48:690' },
  { name: '20-quota-limit', route: '/quota-limit', title: '额度用尽', figma: '51:913' },
  { name: '21-meetup-1-fail', route: '/meetup/1/fail', title: '碰面失败', figma: '48:767' },
  { name: '22-followups', route: '/followups', title: '跟进提醒', figma: '49:1925' },
  { name: '23-activity-switch', route: '/activity/switch', title: '活动切换', figma: '51:1286' },
  { name: '24-scan-card', route: '/scan?type=card', title: '扫码-名片', figma: '49:1780' },
  { name: '25-scan-activity', route: '/scan?type=activity', title: '扫码-活动码', figma: '49:1800' },
  { name: '26-scan-meetup', route: '/scan?type=meetup', title: '扫码-相认码', figma: '49:1820' },
  { name: '27-scan-invalid', route: '/scan?type=invalid', title: '扫码-无效码', figma: '49:1840' },
  { name: '28-scan-expired', route: '/scan?type=expired', title: '扫码-过期码', figma: '49:1860' },
  { name: '29-profile-edit', route: '/profile/edit', title: '名片编辑', figma: '51:588' },
  { name: '30-enterprise', route: '/enterprise', title: '企业看板', figma: '49:1714' },
  { name: '31-organizer', route: '/organizer', title: '主办方配置', figma: '51:1751' },
]

function resolveChromiumPath() {
  const base = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright')
  const candidates = [
    path.join(base, 'chromium-1223', 'chrome-win64', 'chrome.exe'),
    path.join(base, 'chromium_headless_shell-1223', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  return candidates.find(existsSync)
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const { chromium } = await import('playwright')
  const chromiumPath = resolveChromiumPath()
  const browser = await chromium.launch({
    headless: true,
    ...(chromiumPath ? { executablePath: chromiumPath } : {}),
  })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  })
  const page = await context.newPage()
  const manifest = []

  for (const item of PAGES) {
    const url = `${BASE_URL}${item.route}`
    let ok = true
    let error = ''
    try {
      const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
      if (res && res.status() >= 400) {
        ok = false
        error = `HTTP ${res.status()}`
      }
      await page.waitForTimeout(400)
      const bodyText = await page.textContent('body')
      if (bodyText?.includes('undefined')) {
        ok = false
        error = 'contains undefined'
      }
      const file = path.join(OUT_DIR, `${item.name}.png`)
      await page.screenshot({ path: file, fullPage: false })
      manifest.push({
        page: item.title,
        route: item.route,
        figma: item.figma,
        file: path.relative(path.join(__dirname, '..'), file).replace(/\\/g, '/'),
        ok,
        error: error || undefined,
      })
      console.log(`${ok ? '✓' : '✗'} ${item.name}`)
    } catch (e) {
      ok = false
      error = String(e.message || e)
      manifest.push({
        page: item.title,
        route: item.route,
        figma: item.figma,
        file: null,
        ok: false,
        error,
      })
      console.log(`✗ ${item.name}: ${error}`)
    }
  }

  await browser.close()
  const manifestPath = path.join(OUT_DIR, 'manifest.json')
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  console.log(`Saved ${manifest.filter((m) => m.ok).length}/${manifest.length} to ${OUT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
