const BASE = process.env.API_BASE ?? 'http://localhost:3000/api/v1'

async function request(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(`${method} ${path} failed: ${json.message ?? res.statusText}`)
  }
  return json.data
}

async function main() {
  console.log('smoke: GET /health')
  const health = await request('GET', '/health')
  if (health.status !== 'ok') throw new Error('health status not ok')

  console.log('smoke: POST /auth/wechat-login')
  const login = await request('POST', '/auth/wechat-login', { body: { code: 'smoke' } })
  const token = login.token
  if (!token) throw new Error('missing token')

  console.log('smoke: GET /auth/me')
  await request('GET', '/auth/me', { token })

  console.log('smoke: GET /activities')
  await request('GET', '/activities', { token })

  console.log('smoke: GET /matches/recommendations')
  const recs = await request('GET', '/matches/recommendations', { token })
  const peerUserId = recs[0]?.id ?? 'u6'

  console.log('smoke: POST /meetups')
  await request('POST', '/meetups', {
    token,
    body: {
      peerUserId,
      time: '2026-05-25 15:00',
      pointId: 'p1',
      point: 'A区 咖啡吧',
    },
  })

  console.log('smoke: GET /meetups/inbox')
  await request('GET', '/meetups/inbox', { token })

  console.log('smoke: POST /scan/decode')
  const scan = await request('POST', '/scan/decode', {
    token,
    body: { type: 'card' },
  })
  if (!scan.route) throw new Error('scan decode missing route')

  console.log('smoke: all passed')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
