import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.join(__dirname, '..')
const dbPath = path.join(serverRoot, 'prisma', 'dev.db')
const journalPath = `${dbPath}-journal`

for (const p of [dbPath, journalPath]) {
  if (fs.existsSync(p)) fs.unlinkSync(p)
}

execSync('npx prisma db push', { cwd: serverRoot, stdio: 'inherit' })
execSync('npx prisma db seed', { cwd: serverRoot, stdio: 'inherit' })
console.log('db reset complete')
