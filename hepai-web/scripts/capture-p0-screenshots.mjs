/**
 * Capture P0 page screenshots at 390×844 for Figma acceptance.
 * Usage: node scripts/capture-p0-screenshots.mjs [baseUrl]
 */
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '../acceptance/browser')
const BASE_URL = process.argv[2] ?? 'http://127.0.0.1:4173'

function resolveChromiumPath() {
  const base = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright')
  const candidates = [
    path.join(base, 'chromium-1223', 'chrome-win64', 'chrome.exe'),
    path.join(base, 'chromium_headless_shell-1223', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  ]
  return candidates.find(existsSync)
}

const PAGES = [
  { name: 'login', path: '/login', nodeId: '48:109' },
  { name: 'home', path: '/home', nodeId: '48:229' },
  { name: 'match', path: '/match', nodeId: '48:162' },
  { name: 'card-u1', path: '/card/u1', nodeId: '48:386' },
  { name: 'meetup-send-u1', path: '/meetup/send/u1', nodeId: '48:501' },
  { name: 'inbox', path: '/inbox', nodeId: '51:123' },
  { name: 'meetup-1', path: '/meetup/1', nodeId: '51:467' },
  { name: 'meetup-1-find', path: '/meetup/1/find', nodeId: '48:622' },
  { name: 'meetup-1-memo', path: '/meetup/1/memo', nodeId: '49:1641' },
  { name: 'crm-all', path: '/crm?tab=all', nodeId: '49:1004' },
  { name: 'crm-pending', path: '/crm?tab=pending', nodeId: '49:850' },
  { name: 'contact-u1', path: '/contact/u1', nodeId: '51:309' },
  { name: 'profile', path: '/profile', nodeId: '51:1102' },
]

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
    const url = `${BASE_URL}${item.path}`
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(400)
    const file = path.join(OUT_DIR, `${item.name}.png`)
    await page.screenshot({ path: file, fullPage: false })
    manifest.push({ ...item, file: path.relative(path.join(__dirname, '..'), file), url })
    console.log(`✓ ${item.name}`)
  }

  await browser.close()

  const manifestPath = path.join(OUT_DIR, 'manifest.json')
  await import('node:fs/promises').then((fs) =>
    fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2)),
  )
  console.log(`Saved ${manifest.length} screenshots to ${OUT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
