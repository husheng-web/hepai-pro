/**
 * Phase 2.6 audit: page completeness + icon/asset inventory.
 * Usage: node scripts/audit-phase-2.6.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const PUBLIC = path.join(ROOT, 'public')
const OUT = path.join(ROOT, 'acceptance', 'phase-2.6')

const PAGES = [
  { route: '/login', name: 'Login', component: 'Login/index.tsx', figma: '48:109', priority: 'P2' },
  { route: '/onboarding', name: 'Onboarding', component: 'Onboarding/index.tsx', figma: '48:10', priority: 'P2' },
  { route: '/onboarding/confirm', name: 'ProfileConfirm', component: 'ProfileConfirm/index.tsx', figma: '51:9', priority: 'P2' },
  { route: '/home', name: 'Home', component: 'Home/index.tsx', figma: '48:229', priority: 'P1' },
  { route: '/match', name: 'Match', component: 'Match/index.tsx', figma: '48:162', priority: 'P1' },
  { route: '/card/u1', name: 'CardDetail', component: 'CardDetail/index.tsx', figma: '48:386', priority: 'P1' },
  { route: '/meetup/send/u1', name: 'MeetupSend', component: 'MeetupSend/index.tsx', figma: '48:501', priority: 'P2' },
  { route: '/inbox', name: 'Inbox', component: 'Inbox/index.tsx', figma: '51:123', priority: 'P2' },
  { route: '/meetup/1', name: 'MeetupDetail', component: 'MeetupDetail/index.tsx', figma: '51:467', priority: 'P2' },
  { route: '/meetup/1/find', name: 'FindMode', component: 'FindMode/index.tsx', figma: '48:622', priority: 'P2' },
  { route: '/meetup/1/memo', name: 'Memo', component: 'Memo/index.tsx', figma: '49:1641', priority: 'P2' },
  { route: '/crm?tab=all', name: 'Crm', component: 'Crm/index.tsx', figma: '49:1004', priority: 'P0' },
  { route: '/crm?tab=pending', name: 'Crm', component: 'Crm/index.tsx', figma: '49:850', priority: 'P0' },
  { route: '/crm?tab=progress', name: 'Crm', component: 'Crm/index.tsx', figma: '49:950', priority: 'P0' },
  { route: '/crm?tab=closed', name: 'Crm', component: 'Crm/index.tsx', figma: '49:1050', priority: 'P0' },
  { route: '/crm?tab=none', name: 'Crm', component: 'Crm/index.tsx', figma: '49:1150', priority: 'P0' },
  { route: '/contact/u1', name: 'ContactDetail', component: 'ContactDetail/index.tsx', figma: '51:309', priority: 'P2' },
  { route: '/profile', name: 'Profile', component: 'Profile/index.tsx', figma: '51:1102', priority: 'P1' },
  { route: '/icebreaker/u1', name: 'Icebreaker', component: 'Icebreaker/index.tsx', figma: '48:690', priority: 'P1' },
  { route: '/quota-limit', name: 'QuotaLimit', component: 'QuotaLimit/index.tsx', figma: '51:913', priority: 'P1' },
  { route: '/meetup/1/fail', name: 'MeetupFail', component: 'MeetupFail/index.tsx', figma: '48:767', priority: 'P2' },
  { route: '/followups', name: 'Followups', component: 'Followups/index.tsx', figma: '49:1925', priority: 'P1' },
  { route: '/activity/switch', name: 'ActivitySwitch', component: 'ActivitySwitch/index.tsx', figma: '51:1286', priority: 'P1' },
  { route: '/scan?type=card', name: 'Scan', component: 'Scan/index.tsx', figma: '49:1780', priority: 'P1' },
  { route: '/scan?type=activity', name: 'Scan', component: 'Scan/index.tsx', figma: '49:1800', priority: 'P2' },
  { route: '/scan?type=meetup', name: 'Scan', component: 'Scan/index.tsx', figma: '49:1820', priority: 'P0' },
  { route: '/scan?type=invalid', name: 'Scan', component: 'Scan/index.tsx', figma: '49:1840', priority: 'P2' },
  { route: '/scan?type=expired', name: 'Scan', component: 'Scan/index.tsx', figma: '49:1860', priority: 'P2' },
  { route: '/profile/edit', name: 'ProfileEdit', component: 'ProfileEdit/index.tsx', figma: '51:588', priority: 'P1' },
  { route: '/enterprise', name: 'Enterprise', component: 'Enterprise/index.tsx', figma: '49:1714', priority: 'P1' },
  { route: '/organizer', name: 'Organizer', component: 'Organizer/index.tsx', figma: '51:1751', priority: 'P2' },
]

function detectExt(buf) {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50) return '.png'
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) return '.jpg'
  const head = buf.slice(0, 200).toString('utf8')
  if (head.includes('<svg') || head.includes('<?xml')) return '.svg'
  return null
}

function extractAssetPaths(assetsTs) {
  const re = /['"](\/assets\/figma\/[^'"]+)['"]/g
  const paths = new Set()
  let m
  while ((m = re.exec(assetsTs)) !== null) paths.add(m[1])
  return [...paths].sort()
}

function scanPagesDir(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) results.push(...scanPagesDir(full))
    else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) {
      results.push(full)
    }
  }
  return results
}

const assetsTs = fs.readFileSync(path.join(ROOT, 'src/constants/assets.ts'), 'utf8')
const assetPaths = extractAssetPaths(assetsTs)
const missing = []
const wrongExt = []

for (const p of assetPaths) {
  const disk = path.join(PUBLIC, p.replace(/^\//, ''))
  if (!fs.existsSync(disk)) {
    missing.push(p)
    continue
  }
  const buf = fs.readFileSync(disk)
  const actual = detectExt(buf)
  const declared = path.extname(disk).toLowerCase()
  if (actual && actual !== declared && !(declared === '.jpeg' && actual === '.jpg')) {
    wrongExt.push({ path: p, declared, actual })
  }
}

const pageFiles = scanPagesDir(path.join(ROOT, 'src/pages'))
const pageStats = new Map()

for (const file of pageFiles) {
  const rel = path.relative(path.join(ROOT, 'src/pages'), file).replace(/\\/g, '/')
  const content = fs.readFileSync(file, 'utf8')
  pageStats.set(rel, {
    figmaIcon: (content.match(/FigmaIcon/g) || []).length,
    rawImg: (content.match(/<img/g) || []).length,
    assetsRef: (content.match(/assets\./g) || []).length,
    placeholder: /PagePlaceholder|即将开放|TODO|placeholder/i.test(content),
  })
}

fs.mkdirSync(OUT, { recursive: true })

const avatarPaths = assetPaths.filter((p) => /avatars|crm\/|enterprise\/avatar|scan\/state-[ac]-avatar|profile-photo|heroPhoto/.test(p))
const avatarMissing = avatarPaths.filter((p) => missing.includes(p))

let pageMd = `# 页面完整性审计表 (Phase 2.6)\n\n生成时间: ${new Date().toISOString()}\n\n`
pageMd += `| 路由 | 页面 | Figma | 真实实现 | 占位 | FigmaIcon | raw img | 头像缺失 | 需修复 | 优先级 |\n`
pageMd += `|------|------|-------|---------|------|-----------|---------|---------|--------|--------|\n`

for (const p of PAGES) {
  const stats = pageStats.get(p.component) ?? { figmaIcon: 0, rawImg: 0, assetsRef: 0, placeholder: false }
  const implemented = fs.existsSync(path.join(ROOT, 'src/pages', p.component)) ? 'Y' : 'N'
  const placeholder = stats.placeholder ? 'Y' : 'N'
  const avatarMiss = ['Crm', 'Followups', 'Profile', 'ProfileEdit', 'Enterprise', 'Scan', 'CardDetail', 'QuotaLimit'].includes(p.name) && avatarMissing.length > 0 ? 'Y' : 'N'
  const needsFix = p.priority === 'P0' || avatarMiss === 'Y' ? 'Y' : 'N'
  pageMd += `| ${p.route} | ${p.name} | ${p.figma} | ${implemented} | ${placeholder} | ${stats.figmaIcon} | ${stats.rawImg} | ${avatarMiss} | ${needsFix} | ${p.priority} |\n`
}

pageMd += `\n## 摘要\n\n- 路由总数: ${PAGES.length}\n- 缺失资源: ${missing.length}\n- 扩展名不匹配: ${wrongExt.length}\n- 头像相关缺失: ${avatarMissing.length}\n`

let iconMd = `# 图标资源审计表 (Phase 2.6)\n\n生成时间: ${new Date().toISOString()}\n\n`
iconMd += `## assets.ts 路径统计\n\n- 总引用: ${assetPaths.length}\n- 磁盘缺失: ${missing.length}\n- 扩展名错误: ${wrongExt.length}\n\n`

if (missing.length) {
  iconMd += `## 缺失文件\n\n`
  for (const p of missing) iconMd += `- ${p}\n`
  iconMd += `\n`
}

if (wrongExt.length) {
  iconMd += `## 扩展名与内容不匹配\n\n`
  for (const w of wrongExt) iconMd += `- ${w.path} (声明 ${w.declared}, 实际 ${w.actual})\n`
  iconMd += `\n`
}

const iconsDir = path.join(PUBLIC, 'assets/figma/icons')
const iconCount = fs.existsSync(iconsDir) ? fs.readdirSync(iconsDir).filter((f) => f.endsWith('.svg')).length : 0
iconMd += `## icons/ 目录\n\n- SVG 数量: ${iconCount}\n\n`

iconMd += `## 组件 FigmaIcon 采用情况\n\n`
iconMd += `| 页面文件 | FigmaIcon | raw img | assets 引用 |\n|----------|-----------|---------|-------------|\n`
for (const [rel, stats] of [...pageStats.entries()].sort()) {
  iconMd += `| ${rel} | ${stats.figmaIcon} | ${stats.rawImg} | ${stats.assetsRef} |\n`
}

function walkSrc(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walkSrc(full))
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(full)
  }
  return out
}

const srcFiles = walkSrc(path.join(ROOT, 'src'))
const emptyCount = srcFiles.filter((f) => fs.readFileSync(f, 'utf8').includes('emptyStates')).length
iconMd += `\n## emptyStates 引用文件数: ${emptyCount}\n`

fs.writeFileSync(path.join(OUT, 'page-audit.md'), pageMd)
fs.writeFileSync(path.join(OUT, 'icon-audit.md'), iconMd)

console.log(`Wrote ${OUT}`)
console.log(`Missing assets: ${missing.length}, wrong ext: ${wrongExt.length}`)
