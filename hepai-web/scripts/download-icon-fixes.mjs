import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'figma')
const BASE = 'https://www.figma.com/api/mcp/asset/'

const ITEMS = [
  ['icons/icon-clock.svg', '61f45390-7fd8-43db-bea9-aaf378668554'],
  ['profile/stat-clock.svg', 'cc5d7ef1-58e4-458f-a2d9-5c7643eede73'],
  ['profile/stat-trend.svg', 'dbc33272-f81b-4497-8aa3-588997950846'],
  ['profile/stat-handshake.svg', '8ecbaf46-8e90-4e2d-9a2e-c520592af3d1'],
  ['profile/stat-message.svg', 'db32796a-91f7-4ac2-850a-60e872b47c83'],
  ['icons/icon-task-handshake.svg', 'fc54a1f9-c20c-47dd-a59b-75f9efc1e1ce'],
  ['icons/icon-task-document.svg', '3da4959f-3d1f-4c56-8b3b-fc11e336c422'],
]

for (const [rel, id] of ITEMS) {
  const dest = path.join(ROOT, rel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const res = await fetch(BASE + id)
  if (!res.ok) {
    console.log('FAIL', rel, res.status)
    continue
  }
  const buf = Buffer.from(await res.arrayBuffer())
  const head = buf.slice(0, 300).toString('utf8')
  const ext = head.includes('<svg') ? '.svg' : buf[0] === 0xff ? '.jpg' : '.png'
  const final = dest.replace(/\.[^.]+$/, ext)
  fs.writeFileSync(final, buf)
  const vb = head.match(/viewBox="[^"]+"/)
  console.log('OK', path.relative(ROOT, final), buf.length, vb ? vb[0] : '')
}
