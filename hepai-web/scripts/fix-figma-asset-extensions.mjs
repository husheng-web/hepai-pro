/**
 * Figma MCP assets are often SVG/JPEG bytes saved with .png extension.
 * Rename to correct extensions and update assets.ts + download manifest.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', 'public', 'assets', 'figma')
const ASSETS_TS = path.join(__dirname, '..', 'src', 'constants', 'assets.ts')
const DOWNLOAD_SCRIPT = path.join(__dirname, '..', 'scripts', 'download-figma-assets.mjs')

function detectExt(buf) {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png'
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) return '.jpg'
  if (buf.length >= 4 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return '.gif'
  if (buf.length >= 4 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) return '.webp'
  const head = buf.slice(0, 200).toString('utf8')
  if (head.includes('<svg') || head.includes('<?xml')) return '.svg'
  return null
}

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

const renames = []
for (const file of walk(ROOT)) {
  const buf = fs.readFileSync(file)
  const ext = detectExt(buf)
  if (!ext) continue
  const currentExt = path.extname(file).toLowerCase()
  if (currentExt === ext) continue
  const next = file.slice(0, -currentExt.length) + ext
  if (fs.existsSync(next) && next !== file) {
    fs.unlinkSync(file)
    renames.push({ from: path.relative(ROOT, file).replace(/\\/g, '/'), to: path.relative(ROOT, next).replace(/\\/g, '/') + ' (existing)' })
    continue
  }
  fs.renameSync(file, next)
  renames.push({
    from: path.relative(ROOT, file).replace(/\\/g, '/'),
    to: path.relative(ROOT, next).replace(/\\/g, '/'),
  })
}

let assetsContent = fs.readFileSync(ASSETS_TS, 'utf8')
let downloadContent = fs.readFileSync(DOWNLOAD_SCRIPT, 'utf8')

for (const { from, to } of renames) {
  if (to.includes('(existing)')) continue
  const fromPath = `/assets/figma/${from}`
  const toPath = `/assets/figma/${to}`
  assetsContent = assetsContent.split(fromPath).join(toPath)
  downloadContent = downloadContent.split(`['${from}'`).join(`['${to}'`)
  downloadContent = downloadContent.split(`"${from}"`).join(`"${to}"`)
}

fs.writeFileSync(ASSETS_TS, assetsContent)
fs.writeFileSync(DOWNLOAD_SCRIPT, downloadContent)

console.log(JSON.stringify({ renamed: renames.length, samples: renames.slice(0, 8) }, null, 2))
