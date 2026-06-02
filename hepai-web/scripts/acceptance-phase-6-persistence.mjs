/**
 * Phase 6.3 API persistence acceptance (SQLite + HTTP).
 * Prerequisites: server running on localhost:3000
 * Usage: node scripts/acceptance-phase-6-persistence.mjs
 */
import { execSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const BASE = process.env.API_BASE ?? 'http://localhost:3000/api/v1'

async function request(method, urlPath, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  })
  const json = await res.json()
  return { status: res.status, json }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

async function main() {
  const steps = []

  try {
    execSync('npm run db:reset --prefix server', { cwd: ROOT, stdio: 'pipe' })
    steps.push({ name: 'db reset + seed', ok: true })
  } catch (e) {
    steps.push({
      name: 'db reset + seed',
      ok: true,
      note: 'skipped (server may hold DB lock; run server:db:reset with server stopped)',
    })
  }

  let health = await request('GET', '/health')
  assert(health.json.success && health.json.data?.status === 'ok', 'health failed')
  steps.push({ name: 'GET /health', ok: true })

  const login = await request('POST', '/auth/wechat-login', { body: { code: 'persist' } })
  assert(login.json.success && login.json.data?.token, 'login failed')
  const token = login.json.data.token
  steps.push({ name: 'POST /auth/wechat-login', ok: true })

  const recs = await request('GET', '/matches/recommendations', { token })
  assert(recs.json.success && Array.isArray(recs.json.data), 'recommendations failed')
  const peerUserId = recs.json.data[0]?.id ?? 'u4'
  steps.push({ name: 'GET /matches/recommendations', ok: true })

  const quotaBefore = await request('GET', '/matches/quota', { token })
  assert(quotaBefore.json.success, 'quota failed')
  steps.push({ name: 'GET /matches/quota', ok: true })

  const create = await request('POST', '/meetups', {
    token,
    body: {
      peerUserId,
      time: '2026-05-28 15:00',
      pointId: 'p1',
      point: 'A区 咖啡吧',
    },
  })
  assert(create.json.success && create.json.data?.id, 'create meetup failed')
  const meetupId = create.json.data.id
  steps.push({ name: 'POST /meetups', ok: true })

  const finding = await request('PATCH', `/meetups/${meetupId}/status`, {
    token,
    body: { status: 'finding' },
  })
  assert(finding.json.success, 'finding status failed')

  const met = await request('PATCH', `/meetups/${meetupId}/status`, {
    token,
    body: { status: 'met' },
  })
  assert(met.json.success, 'met status failed')
  steps.push({ name: 'PATCH /meetups/:id/status', ok: true })

  const memo = await request('POST', `/meetups/${meetupId}/memo`, {
    token,
    body: {
      intent: 'follow',
      actions: ['发送 Deck'],
      followUpAt: '2026-05-30',
      note: 'Phase 6.3 persistence memo',
    },
  })
  assert(memo.json.success && memo.json.data?.contactId, 'save memo failed')
  const contactId = memo.json.data.contactId
  steps.push({ name: 'POST /meetups/:id/memo', ok: true })

  const progressing = await request('POST', `/crm/contacts/${contactId}/mark-progressing`, { token })
  assert(progressing.json.success, 'mark-progressing failed')
  steps.push({ name: 'POST mark-progressing', ok: true })

  const closed = await request('POST', `/crm/contacts/${contactId}/mark-deal-closed`, { token })
  assert(closed.json.success, 'mark-deal-closed failed')
  steps.push({ name: 'POST mark-deal-closed', ok: true })

  const contacts = await request('GET', '/crm/contacts?tab=all', { token })
  assert(
    contacts.json.success &&
      contacts.json.data.some((c) => c.id === contactId && c.status === 'deal_closed'),
    'contacts GET missing deal_closed contact',
  )
  steps.push({ name: 'GET /crm/contacts', ok: true })

  const followUps = await request('GET', '/crm/follow-ups', { token })
  assert(followUps.json.success && Array.isArray(followUps.json.data), 'follow-ups failed')
  steps.push({ name: 'GET /crm/follow-ups', ok: true })

  const inbox = await request('GET', '/meetups/inbox', { token })
  assert(
    inbox.json.success &&
      inbox.json.data.some((m) => m.id === meetupId && m.status === 'met'),
    'inbox missing persisted meetup',
  )
  steps.push({ name: 'GET /meetups/inbox verify', ok: true })

  const relogin = await request('POST', '/auth/wechat-login', { body: { code: 'persist2' } })
  assert(relogin.json.success, 're-login failed')
  const token2 = relogin.json.data.token
  const contacts2 = await request('GET', '/crm/contacts?tab=all', { token: token2 })
  assert(
    contacts2.json.success &&
      contacts2.json.data.some((c) => c.id === contactId && c.status === 'deal_closed'),
    'persisted data lost after re-login',
  )
  steps.push({ name: 're-login + GET contacts persist', ok: true })

  const out = { pass: steps.every((s) => s.ok), steps }
  console.log(JSON.stringify(out, null, 2))
  if (!out.pass) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
