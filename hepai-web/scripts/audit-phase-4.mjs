/**
 * Phase 4 audit: Service/API adapter layer + page migration.
 * Usage: node scripts/audit-phase-4.mjs
 */
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const WORKSPACE = path.join(ROOT, '..')
const PAGES_DIR = path.join(ROOT, 'src', 'pages')
const OUT = path.join(ROOT, 'acceptance', 'phase-4')
const MINIPROGRAM_MANIFEST = path.join(OUT, 'miniprogram-manifest.json')

const REQUIRED_SERVICE_FILES = [
  'src/services/types.ts',
  'src/services/request.ts',
  'src/services/mockAdapter.ts',
  'src/services/index.ts',
  'src/services/authService.ts',
  'src/services/matchService.ts',
  'src/services/meetupService.ts',
  'src/services/crmService.ts',
  'src/services/activityService.ts',
  'src/services/scanService.ts',
  'src/services/aiService.ts',
  'src/services/notificationService.ts',
]

const SERVICE_METHODS = {
  'src/services/authService.ts': [
    'login',
    'completeOnboarding',
    'confirmProfile',
    'getCurrentUser',
    'updateProfile',
    'logout',
    'resetMockSession',
  ],
  'src/services/matchService.ts': [
    'getRecommendations',
    'getUserDetail',
    'favoriteUser',
    'unfavoriteUser',
    'exchangeCard',
    'getIcebreakers',
    'getQuota',
  ],
  'src/services/meetupService.ts': [
    'createMeetupCard',
    'getMeetupInbox',
    'getMeetupDetail',
    'acceptMeetup',
    'rejectMeetup',
    'rescheduleMeetup',
    'startFinding',
    'confirmArrived',
    'confirmMet',
    'markMissed',
    'cancelMeetup',
    'getRecognitionCode',
    'getMeetingPoints',
  ],
  'src/services/crmService.ts': [
    'getContacts',
    'getContactDetail',
    'saveMemo',
    'getFollowUps',
    'updateFollowUp',
    'markFollowUpDone',
    'updateContactStatus',
    'markProgressing',
    'markDealClosed',
    'markNoNeed',
    'createFollowUp',
  ],
  'src/services/activityService.ts': [
    'getActivities',
    'getCurrentActivity',
    'switchActivity',
    'getActivityDetail',
  ],
  'src/services/scanService.ts': [
    'resolveScanResult',
    'handleCardScan',
    'handleActivityScan',
    'handleMeetupScan',
    'handleInvalidScan',
    'handleExpiredScan',
  ],
  'src/services/aiService.ts': ['getIcebreakers', 'mockParseProfile', 'enhanceMatchReason'],
  'src/services/notificationService.ts': [
    'mockSubscribe',
    'getSubscribeStatus',
    'mockSendNotification',
    'mockRejectSubscribe',
  ],
}

const MAIN_FLOW_PAGES = [
  'Home/index.tsx',
  'Match/index.tsx',
  'CardDetail/index.tsx',
  'MeetupSend/index.tsx',
  'Inbox/index.tsx',
  'MeetupDetail/index.tsx',
  'FindMode/index.tsx',
  'Memo/index.tsx',
  'MeetupFail/index.tsx',
  'Crm/index.tsx',
  'ContactDetail/index.tsx',
  'Followups/index.tsx',
  'ActivitySwitch/index.tsx',
  'Profile/index.tsx',
  'ProfileEdit/index.tsx',
  'QuotaLimit/index.tsx',
  'Scan/index.tsx',
  'Icebreaker/index.tsx',
]

const AUTH_PAGES = ['Login/index.tsx', 'Onboarding/index.tsx', 'ProfileConfirm/index.tsx']

const READ_ONLY_EXEMPT = new Set([
  'Home/index.tsx',
  'Match/index.tsx',
  'Profile/index.tsx',
  'Icebreaker/index.tsx',
])

const FORBIDDEN_IMPORT_RE = /from\s+['"][^'"]*data\/mock['"]/g

const REQUIRED_STORE_FILES = [
  'src/store/appTypes.ts',
  'src/store/initialState.ts',
  'src/store/persistence.ts',
  'src/store/appReducer.ts',
  'src/store/selectors.ts',
  'src/store/crmViewModels.ts',
  'src/store/appStore.tsx',
]

const REQUIRED_STATUS_FUNCS = [
  'canTransitionMeetup',
  'canTransitionContact',
  'canTransitionFollowUp',
  'validateMeetupTransition',
  'validateContactTransition',
  'canSendMeetupCard',
  'FOLLOWUP_CLASS',
]

const FIGMA_ASSETS = [
  'public/assets/figma/icons/tab-home.svg',
  'public/assets/figma/icons/tab-match.svg',
  'public/assets/figma/icons/tab-crm.svg',
  'public/assets/figma/icons/tab-profile.svg',
]

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8')
}

function exists(file) {
  return fs.existsSync(path.join(ROOT, file))
}

function hashFile(absPath) {
  const buf = fs.readFileSync(absPath)
  return crypto.createHash('sha256').update(buf).digest('hex')
}

function walkDir(dir, base = dir) {
  const entries = []
  if (!fs.existsSync(dir)) return entries
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, name.name)
    if (name.isDirectory()) {
      entries.push(...walkDir(abs, base))
    } else {
      entries.push(path.relative(base, abs).replace(/\\/g, '/'))
    }
  }
  return entries.sort()
}

function buildMiniprogramManifest(miniprogramRoot) {
  const files = walkDir(miniprogramRoot)
  const manifest = {}
  for (const rel of files) {
    manifest[rel] = hashFile(path.join(miniprogramRoot, rel))
  }
  return manifest
}

const errors = []
const warnings = []

// --- Service infrastructure ---
for (const file of REQUIRED_SERVICE_FILES) {
  if (!exists(file)) errors.push(`Missing service file: ${file}`)
}

if (!exists('src/hooks/useAppActions.ts')) {
  errors.push('Missing src/hooks/useAppActions.ts')
} else {
  const hook = read('src/hooks/useAppActions.ts')
  if (!hook.includes('stateRef')) errors.push('useAppActions missing stateRef pattern')
  if (!hook.includes('createAuthService')) errors.push('useAppActions missing service composition')
}

const requestTs = exists('src/services/request.ts') ? read('src/services/request.ts') : ''
for (const token of ['ApiResponse', 'mockMode', 'baseURL', 'fallbackResponse', 'ApiError']) {
  if (!requestTs.includes(token)) errors.push(`request.ts missing: ${token}`)
}

const mockAdapterTs = exists('src/services/mockAdapter.ts') ? read('src/services/mockAdapter.ts') : ''
if (!mockAdapterTs.includes('Promise') && !mockAdapterTs.includes('async function mockAdapter')) {
  errors.push('mockAdapter.ts missing async/Promise wrapper')
}
if (!mockAdapterTs.includes('sleep') && !mockAdapterTs.includes('setTimeout')) {
  errors.push('mockAdapter.ts missing delay logic')
}

for (const [file, methods] of Object.entries(SERVICE_METHODS)) {
  if (!exists(file)) continue
  const src = read(file)
  if (!src.includes('create') || !src.includes('Service')) {
    errors.push(`${file} missing createXService factory`)
  }
  for (const method of methods) {
    const re = new RegExp(`\\b${method}\\b`)
    if (!re.test(src)) errors.push(`${file} missing method: ${method}`)
  }
}

// --- Phase 3 regression ---
for (const file of REQUIRED_STORE_FILES) {
  if (!exists(file)) errors.push(`Missing store file (Phase 3 regression): ${file}`)
}

const mainTsx = read('src/main.tsx')
if (!mainTsx.includes('AppStoreProvider')) {
  errors.push('AppStoreProvider not mounted in src/main.tsx')
}

const statusTs = read('src/constants/status.ts')
for (const fn of REQUIRED_STATUS_FUNCS) {
  if (!statusTs.includes(fn)) errors.push(`status.ts missing: ${fn}`)
}

if (!exists('src/components/ui/RouteFallback/RouteFallback.tsx')) {
  errors.push('RouteFallback component missing')
}

// --- Page mock import ban ---
const allPages = [...MAIN_FLOW_PAGES, ...AUTH_PAGES]
for (const page of allPages) {
  const rel = path.join('src/pages', page)
  if (!exists(rel)) {
    errors.push(`Missing page: ${page}`)
    continue
  }
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8')
  const mockImports = [...src.matchAll(FORBIDDEN_IMPORT_RE)]
  if (mockImports.length > 0) {
    const allowCrmFigma =
      page === 'ContactDetail/index.tsx' && src.includes('crmFigmaMock')
    if (!allowCrmFigma) {
      errors.push(`${page} still imports from data/mock`)
    }
  }

  const usesActions = src.includes('useAppActions')
  const usesDispatch = src.includes('useAppDispatch') || /dispatch\s*\(\s*\{/.test(src)
  if (usesDispatch) {
    errors.push(`${page} still uses direct dispatch — migrate to useAppActions`)
  }
  if (!usesActions && !READ_ONLY_EXEMPT.has(page)) {
    warnings.push(`${page} does not import useAppActions (write pages should use hook)`)
  }
}

// --- Figma assets ---
for (const asset of FIGMA_ASSETS) {
  if (!exists(asset)) errors.push(`Missing figma asset: ${asset}`)
}

// --- miniprogram unchanged ---
const miniprogramRoot = path.join(WORKSPACE, 'miniprogram')
if (!fs.existsSync(miniprogramRoot)) {
  warnings.push('miniprogram/ not found in workspace — skipped hash check')
} else {
  const current = buildMiniprogramManifest(miniprogramRoot)
  if (fs.existsSync(MINIPROGRAM_MANIFEST)) {
    const baseline = JSON.parse(fs.readFileSync(MINIPROGRAM_MANIFEST, 'utf8'))
    const baselineKeys = Object.keys(baseline).sort()
    const currentKeys = Object.keys(current).sort()
    if (baselineKeys.join('\0') !== currentKeys.join('\0')) {
      errors.push('miniprogram/ file list changed since Phase 4 baseline')
    } else {
      for (const key of baselineKeys) {
        if (baseline[key] !== current[key]) {
          errors.push(`miniprogram/ file changed: ${key}`)
        }
      }
    }
  } else {
    fs.mkdirSync(OUT, { recursive: true })
    fs.writeFileSync(MINIPROGRAM_MANIFEST, JSON.stringify(current, null, 2))
    warnings.push('Created miniprogram baseline manifest (first audit run)')
  }
}

fs.mkdirSync(OUT, { recursive: true })

const report = `# Phase 4 Audit Report

Generated: ${new Date().toISOString()}

## Summary

- Errors: ${errors.length}
- Warnings: ${warnings.length}
- Service files checked: ${REQUIRED_SERVICE_FILES.length}
- Main flow + auth pages: ${allPages.length}

## Errors

${errors.length ? errors.map((e) => `- ${e}`).join('\n') : '- None'}

## Warnings

${warnings.length ? warnings.map((w) => `- ${w}`).join('\n') : '- None'}

## Service layer files

${REQUIRED_SERVICE_FILES.map((f) => `- ${exists(f) ? '✓' : '✗'} ${f}`).join('\n')}

## Hook

- ${exists('src/hooks/useAppActions.ts') ? '✓' : '✗'} src/hooks/useAppActions.ts

## Pages (no data/mock imports, no direct dispatch)

${allPages.map((p) => `- ${p}`).join('\n')}
`

fs.writeFileSync(path.join(OUT, 'audit-report.md'), report)

if (errors.length) {
  console.error('Phase 4 audit FAILED')
  errors.forEach((e) => console.error('  ✗', e))
  process.exit(1)
}

console.log('Phase 4 audit PASSED')
if (warnings.length) warnings.forEach((w) => console.warn('  ⚠', w))
console.log(`Report: ${path.relative(ROOT, path.join(OUT, 'audit-report.md'))}`)
