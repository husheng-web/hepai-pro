/**
 * Normalize Figma SVG assets: consistent aspect ratio, no stretch.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'figma')

function walk(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p))
    else if (e.name.endsWith('.svg')) out.push(p)
  }
  return out
}

/** Tab active assets: strip pill overlay rect, keep icon path only */
const TAB_ACTIVE_PATCHES = {
  'icons/tab-home-active.svg': {
    viewBox: '20 8 16 18',
    removeOverlay: true,
  },
  'icons/tab-crm-active.svg': {
    viewBox: '4 4 24 12',
    removeOverlay: true,
  },
}

let count = 0
for (const file of walk(ROOT)) {
  let text = fs.readFileSync(file, 'utf8')
  const rel = path.relative(ROOT, file).replace(/\\/g, '/')
  const patch = TAB_ACTIVE_PATCHES[rel]

  if (patch?.removeOverlay) {
    text = text.replace(/<rect[^>]*\/>/g, '')
    text = text.replace(/<rect[^>]*>[\s\S]*?<\/rect>/g, '')
  }
  if (patch?.viewBox) {
    text = text.replace(/viewBox="[^"]+"/, `viewBox="${patch.viewBox}"`)
  }

  text = text.replace(/preserveAspectRatio="none"/g, 'preserveAspectRatio="xMidYMid meet"')
  text = text.replace(/overflow="visible"/g, 'overflow="hidden"')

  fs.writeFileSync(file, text)
  count++
}

console.log(`Normalized ${count} SVG files`)
