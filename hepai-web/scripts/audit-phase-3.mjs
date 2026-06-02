/**
 * Phase 3 audit: mock store wiring + transition helpers.
 * Usage: node scripts/audit-phase-3.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const PAGES_DIR = path.join(ROOT, 'src', 'pages')
const OUT = path.join(ROOT, 'acceptance', 'phase-3')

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
]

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

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8')
}

function exists(file) {
  return fs.existsSync(path.join(ROOT, file))
}

const errors = []
const warnings = []

for (const file of REQUIRED_STORE_FILES) {
  if (!exists(file)) errors.push(`Missing store file: ${file}`)
}

const mainTsx = read('src/main.tsx')
if (!mainTsx.includes('AppStoreProvider')) {
  errors.push('AppStoreProvider not mounted in src/main.tsx')
}

const appStore = read('src/store/appStore.tsx')
if (!appStore.includes('resetMockData') && !appStore.includes('useResetMockData')) {
  errors.push('resetMockData not exported from appStore')
}

const statusTs = read('src/constants/status.ts')
for (const fn of REQUIRED_STATUS_FUNCS) {
  if (!statusTs.includes(fn)) errors.push(`status.ts missing: ${fn}`)
}

for (const page of MAIN_FLOW_PAGES) {
  const full = path.join(PAGES_DIR, page)
  if (!exists(path.join('src/pages', page))) {
    errors.push(`Missing page: ${page}`)
    continue
  }
  const src = fs.readFileSync(full, 'utf8')
  const getterImports = [...src.matchAll(FORBIDDEN_IMPORT_RE)]
  if (getterImports.length > 0) {
    const hasOnlyIcebreakers =
      page === 'MeetupDetail/index.tsx' && src.includes("from '../../data/mock'") && src.includes('ICEBREAKERS')
    const hasOnlyFigmaTemplate =
      page === 'ContactDetail/index.tsx' && src.includes('FIGMA_CONTACT_DETAIL')
    if (!hasOnlyIcebreakers && !hasOnlyFigmaTemplate) {
      errors.push(`${page} still imports from data/mock`)
    }
  }
  if (!src.includes('useAppStore') && !src.includes('useAppDispatch')) {
    warnings.push(`${page} has no useAppStore/useAppDispatch (may be intentional for static pages)`)
  }
}

if (!exists('src/components/ui/RouteFallback/RouteFallback.tsx')) {
  errors.push('RouteFallback component missing')
}

fs.mkdirSync(OUT, { recursive: true })

const report = `# Phase 3 Audit Report

Generated: ${new Date().toISOString()}

## Summary

- Errors: ${errors.length}
- Warnings: ${warnings.length}
- Main flow pages checked: ${MAIN_FLOW_PAGES.length}

## Errors

${errors.length ? errors.map((e) => `- ${e}`).join('\n') : '- None'}

## Warnings

${warnings.length ? warnings.map((w) => `- ${w}`).join('\n') : '- None'}

## Store files

${REQUIRED_STORE_FILES.map((f) => `- ${exists(f) ? '✓' : '✗'} ${f}`).join('\n')}

## Main flow pages (no direct mock getter imports)

${MAIN_FLOW_PAGES.map((p) => `- ${p}`).join('\n')}
`

fs.writeFileSync(path.join(OUT, 'audit-report.md'), report)

if (errors.length) {
  console.error('Phase 3 audit FAILED')
  errors.forEach((e) => console.error('  ✗', e))
  process.exit(1)
}

console.log('Phase 3 audit PASSED')
if (warnings.length) warnings.forEach((w) => console.warn('  ⚠', w))
console.log(`Report: ${path.relative(ROOT, path.join(OUT, 'audit-report.md'))}`)
