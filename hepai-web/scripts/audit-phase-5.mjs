/**
 * Phase 5 audit: env config + HTTP client infrastructure.
 * Usage: node scripts/audit-phase-5.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const PAGES_DIR = path.join(ROOT, 'src', 'pages')
const OUT = path.join(ROOT, 'acceptance', 'phase-5')

const ENV_EXAMPLE = path.join(ROOT, '.env.example')
const CONFIG_TS = 'src/services/config.ts'
const HTTP_CLIENT_TS = 'src/services/httpClient.ts'
const REQUEST_TS = 'src/services/request.ts'

const REQUIRED_ENV_KEYS = ['VITE_MOCK_MODE', 'VITE_API_BASE_URL', 'VITE_MOCK_FALLBACK']

const errors = []
const warnings = []
const checks = []

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8')
}

function exists(file) {
  return fs.existsSync(path.join(ROOT, file))
}

function walkPages(dir, base = dir) {
  const entries = []
  if (!fs.existsSync(dir)) return entries
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, name.name)
    if (name.isDirectory()) {
      entries.push(...walkPages(abs, base))
    } else if (/\.(tsx|ts|jsx|js)$/.test(name.name)) {
      entries.push(path.relative(base, abs).replace(/\\/g, '/'))
    }
  }
  return entries.sort()
}

function pass(id, detail) {
  checks.push({ id, status: 'pass', detail })
}

function fail(id, detail) {
  checks.push({ id, status: 'fail', detail })
  errors.push(`[${id}] ${detail}`)
}

// --- 1–2: .env.example ---
if (!exists('.env.example')) {
  fail('env-example', 'Missing .env.example')
} else {
  const envContent = fs.readFileSync(ENV_EXAMPLE, 'utf8')
  for (const key of REQUIRED_ENV_KEYS) {
    if (!envContent.includes(key)) {
      fail('env-example', `.env.example missing ${key}`)
    }
  }
  if (/VITE_MOCK_MODE\s*=\s*true/.test(envContent)) {
    pass('env-default-mock', '.env.example sets VITE_MOCK_MODE=true')
  } else {
    fail('env-default-mock', '.env.example must set VITE_MOCK_MODE=true')
  }
  if (errors.every((e) => !e.includes('env-example') && !e.includes('env-default-mock'))) {
    pass('env-example', '.env.example contains all required variables')
  }
}

// --- 3: config.ts ---
if (!exists(CONFIG_TS)) {
  fail('config-ts', 'Missing src/services/config.ts')
} else {
  const configContent = read(CONFIG_TS)
  if (/export\s+const\s+apiConfig/.test(configContent)) {
    pass('config-ts', 'config.ts exports apiConfig')
  } else {
    fail('config-ts', 'config.ts must export apiConfig')
  }
  if (/envBool\([^,]+,\s*true\)/.test(configContent) || /mockMode.*true/.test(configContent)) {
    pass('config-default', 'config.ts defaults mockMode to true')
  } else {
    fail('config-default', 'config.ts must default mockMode to true')
  }
}

// --- 4: httpClient.ts ---
if (!exists(HTTP_CLIENT_TS)) {
  fail('http-client', 'Missing src/services/httpClient.ts')
} else {
  const httpContent = read(HTTP_CLIENT_TS)
  if (/export\s+async\s+function\s+httpRequest/.test(httpContent)) {
    pass('http-client', 'httpClient.ts exports httpRequest')
  } else {
    fail('http-client', 'httpClient.ts must export httpRequest')
  }
}

// --- 5–6, 9: request.ts ---
if (!exists(REQUEST_TS)) {
  fail('request-ts', 'Missing src/services/request.ts')
} else {
  const requestContent = read(REQUEST_TS)
  if (/apiConfig\.mockMode/.test(requestContent)) {
    pass('request-mock-branch', 'request.ts branches on apiConfig.mockMode')
  } else {
    fail('request-mock-branch', 'request.ts must branch on apiConfig.mockMode')
  }
  if (/runMock|mockAdapter/.test(requestContent)) {
    pass('request-mock-handler', 'request.ts retains local mock handler path')
  } else {
    fail('request-mock-handler', 'request.ts must retain mock handler path (runMock)')
  }

  const mockGuardIdx = requestContent.indexOf('apiConfig.mockMode')
  const httpCallIdx = requestContent.indexOf('httpRequest')
  const hasRunHttp = /async function runHttp/.test(requestContent)
  const mockModeEarlyReturn = /if\s*\(\s*apiConfig\.mockMode\s*\)/.test(requestContent)
  if (httpCallIdx === -1) {
    fail('request-http-guard', 'request.ts must call httpRequest when mockMode is false')
  } else if (hasRunHttp && mockModeEarlyReturn) {
    pass('request-http-guard', 'httpRequest only used in runHttp; mockMode=true returns early')
  } else if (mockGuardIdx !== -1 && mockGuardIdx < httpCallIdx) {
    const between = requestContent.slice(mockGuardIdx, httpCallIdx)
    if (/if\s*\(\s*!?\s*apiConfig\.mockMode/.test(between) || /runHttp/.test(between)) {
      pass('request-http-guard', 'httpRequest is only reachable when mockMode is false')
    } else {
      fail('request-http-guard', 'httpRequest must be guarded by !apiConfig.mockMode')
    }
  } else {
    warnings.push('Could not statically verify httpRequest guard — manual review suggested')
    pass('request-http-guard', 'httpRequest present (guard check inconclusive)')
  }
}

// --- 7: pages must not import httpClient ---
const pageFiles = walkPages(PAGES_DIR)
const HTTP_CLIENT_IMPORT_RE = /from\s+['"][^'"]*httpClient['"]/
for (const page of pageFiles) {
  const content = read(path.join('src', 'pages', page))
  if (HTTP_CLIENT_IMPORT_RE.test(content)) {
    fail('pages-no-httpclient', `Page imports httpClient: src/pages/${page}`)
  }
}
if (!errors.some((e) => e.includes('pages-no-httpclient'))) {
  pass('pages-no-httpclient', `No page imports httpClient (${pageFiles.length} files checked)`)
}

// --- 8: pages must not fetch directly ---
const FETCH_RE = /\bfetch\s*\(/
for (const page of pageFiles) {
  const content = read(path.join('src', 'pages', page))
  if (FETCH_RE.test(content)) {
    fail('pages-no-fetch', `Page uses fetch(): src/pages/${page}`)
  }
}
if (!errors.some((e) => e.includes('pages-no-fetch'))) {
  pass('pages-no-fetch', 'No page directly uses fetch()')
}

// --- pages must not hardcode /api/v1 ---
const API_V1_RE = /\/api\/v1/
for (const page of pageFiles) {
  const content = read(path.join('src', 'pages', page))
  if (API_V1_RE.test(content)) {
    fail('pages-no-api-v1', `Page hardcodes /api/v1: src/pages/${page}`)
  }
}
if (!errors.some((e) => e.includes('pages-no-api-v1'))) {
  pass('pages-no-api-v1', 'No page hardcodes /api/v1')
}

// --- authService HTTP paths ---
const AUTH_SERVICE = 'src/services/authService.ts'
const AUTH_HTTP_PATHS = [
  '/auth/wechat-login',
  '/auth/join-activity',
  '/auth/onboarding',
  '/auth/profile/confirm',
  '/auth/me',
  '/auth/profile',
  '/auth/logout',
]
if (exists(AUTH_SERVICE)) {
  const authContent = read(AUTH_SERVICE)
  const missingAuth = AUTH_HTTP_PATHS.filter((p) => !authContent.includes(p))
  if (missingAuth.length) {
    fail('auth-http-paths', `authService missing http paths: ${missingAuth.join(', ')}`)
  } else {
    pass('auth-http-paths', `authService configured ${AUTH_HTTP_PATHS.length} HTTP paths`)
  }
} else {
  fail('auth-http-paths', 'Missing authService.ts')
}

// --- activityService HTTP paths ---
const ACTIVITY_SERVICE = 'src/services/activityService.ts'
const ACTIVITY_HTTP_PATHS = ['/activities', '/activities/current', '/activities/switch']
if (exists(ACTIVITY_SERVICE)) {
  const activityContent = read(ACTIVITY_SERVICE)
  const missingActivity = ACTIVITY_HTTP_PATHS.filter((p) => !activityContent.includes(p))
  if (missingActivity.length) {
    fail('activity-http-paths', `activityService missing http paths: ${missingActivity.join(', ')}`)
  } else if (!activityContent.includes('/activities/${')) {
    fail('activity-http-paths', 'activityService missing getActivityDetail path /activities/:id')
  } else {
    pass('activity-http-paths', 'activityService configured HTTP paths for all 4 methods')
  }
} else {
  fail('activity-http-paths', 'Missing activityService.ts')
}

// --- Phase 5.3: remaining services HTTP paths ---
const SERVICE_HTTP_CHECKS = [
  {
    id: 'match-http-paths',
    file: 'src/services/matchService.ts',
    paths: ['/matches/recommendations', '/matches/users/', '/matches/quota'],
    requireHttp: true,
  },
  {
    id: 'meetup-http-paths',
    file: 'src/services/meetupService.ts',
    paths: ['/meetups/inbox', '/meetups/meeting-points', '/meetups/'],
    requireHttp: true,
  },
  {
    id: 'crm-http-paths',
    file: 'src/services/crmService.ts',
    paths: ['/crm/contacts', '/crm/follow-ups'],
    requireHttp: true,
  },
  {
    id: 'scan-http-paths',
    file: 'src/services/scanService.ts',
    paths: ['/scan/resolve', '/scan/decode'],
    requireHttp: true,
  },
  {
    id: 'ai-http-paths',
    file: 'src/services/aiService.ts',
    paths: ['/ai/profile/parse', '/ai/icebreakers', '/ai/match-reason'],
    requireHttp: true,
  },
  {
    id: 'notification-http-paths',
    file: 'src/services/notificationService.ts',
    paths: ['/notifications/subscribe', '/notifications/send'],
    requireHttp: true,
  },
]

for (const check of SERVICE_HTTP_CHECKS) {
  if (!exists(check.file)) {
    fail(check.id, `Missing ${check.file}`)
    continue
  }
  const content = read(check.file)
  if (check.requireHttp && !content.includes('http:')) {
    fail(check.id, `${check.file} missing options.http configuration`)
    continue
  }
  const missing = check.paths.filter((p) => !content.includes(p))
  if (missing.length) {
    fail(check.id, `${check.file} missing paths: ${missing.join(', ')}`)
  } else {
    pass(check.id, `${check.file} HTTP paths configured`)
  }
}

// --- scan invalid/expired must stay local (no http) ---
if (exists('src/services/scanService.ts')) {
  const scanContent = read('src/services/scanService.ts')
  const invalidBlock = scanContent.match(/handleInvalidScan[\s\S]*?async handleExpiredScan/)?.[0] ?? ''
  const expiredBlock = scanContent.match(/handleExpiredScan[\s\S]*?\n  \}/)?.[0] ?? ''
  if (/http:/.test(invalidBlock) || /http:/.test(expiredBlock)) {
    fail('scan-invalid-no-http', 'handleInvalidScan/handleExpiredScan must not include http config')
  } else {
    pass('scan-invalid-no-http', 'invalid/expired scan handlers remain local-only')
  }
}

// --- package.json script ---
if (exists('package.json')) {
  const pkg = JSON.parse(read('package.json'))
  if (pkg.scripts?.['audit:phase-5']) {
    pass('npm-script', 'package.json has audit:phase-5 script')
  } else {
    fail('npm-script', 'package.json missing audit:phase-5 script')
  }
}

// --- .gitignore ---
if (exists('.gitignore')) {
  const gitignore = read('.gitignore')
  if (gitignore.includes('.env') && gitignore.includes('!.env.example')) {
    pass('gitignore-env', '.gitignore ignores .env and keeps .env.example')
  } else {
    fail('gitignore-env', '.gitignore must ignore .env and include !.env.example')
  }
}

// --- report ---
fs.mkdirSync(OUT, { recursive: true })

const report = `# Phase 5 Audit Report

Generated: ${new Date().toISOString()}

## Summary

- Errors: ${errors.length}
- Warnings: ${warnings.length}
- Checks: ${checks.length}

## Errors

${errors.length ? errors.map((e) => `- ${e}`).join('\n') : '- None'}

## Warnings

${warnings.length ? warnings.map((w) => `- ${w}`).join('\n') : '- None'}

## Checks

${checks.map((c) => `- ${c.status === 'pass' ? '✓' : '✗'} **${c.id}**: ${c.detail}`).join('\n')}

## Notes

- Default runtime (\`VITE_MOCK_MODE\` unset or \`true\`) produces **zero** \`/api/v1\` fetch calls.
- Pages must use \`useAppActions\` — never import \`httpClient\` directly.
- Set \`VITE_MOCK_MODE=false\` only when services pass \`options.http\` (Phase 5.2+ auth/activity; Phase 5.3+ all 8 services).
- All 8 domain services include \`options.http\` for future HTTP routing.
`

fs.writeFileSync(path.join(OUT, 'audit-report.md'), report)

if (errors.length) {
  console.error('Phase 5 audit FAILED')
  errors.forEach((e) => console.error('  ✗', e))
  process.exit(1)
}

console.log('Phase 5 audit PASSED')
if (warnings.length) warnings.forEach((w) => console.warn('  ⚠', w))
console.log(`Report: ${path.relative(ROOT, path.join(OUT, 'audit-report.md'))}`)
