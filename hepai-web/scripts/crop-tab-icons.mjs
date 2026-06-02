/**
 * Crop tab-*.svg to tight viewBoxes so 24px render matches Figma reference weight.
 * Re-run after assets:download, then: node scripts/sync-tab-active-icons.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ICONS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'figma', 'icons')

/** Tight crop rects derived from Figma path bounds (Margin frame stripped) */
const CROPS = {
  'tab-home': '0 0 16 22',
  'tab-match': '20 8 20 20',
  'tab-meetup': '20 8 18 20',
  'tab-crm': '20 8 22 16',
  'tab-profile': '20 8 16 16',
}

const INACTIVE_FILL = '#5A3F4A'
const ACTIVE_FILL = '#B20073'

function extractPath(svgText) {
  return svgText.match(/<path[^>]*\sd="([^"]+)"/)?.[1]
}

function writeTab(name, viewBox, pathD, fill) {
  const svg = `<svg preserveAspectRatio="xMidYMid meet" width="100%" height="100%" overflow="hidden" style="display: block;" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="${pathD}" fill="${fill}"/>
</svg>
`
  fs.writeFileSync(path.join(ICONS, `${name}.svg`), svg)
}

for (const [name, viewBox] of Object.entries(CROPS)) {
  const raw = fs.readFileSync(path.join(ICONS, `${name}.svg`), 'utf8')
  const pathD = extractPath(raw)
  if (!pathD) {
    console.warn('skip', name, 'no path')
    continue
  }
  writeTab(name, viewBox, pathD, INACTIVE_FILL)
  console.log('cropped', name, viewBox)
}

// Active variants: same geometry, accent fill
for (const name of Object.keys(CROPS)) {
  const inactive = fs.readFileSync(path.join(ICONS, `${name}.svg`), 'utf8')
  const viewBox = inactive.match(/viewBox="([^"]+)"/)?.[1]
  const pathD = extractPath(inactive)
  if (!viewBox || !pathD) continue
  writeTab(`${name}-active`, viewBox, pathD, ACTIVE_FILL)
  console.log('active', `${name}-active`, viewBox)
}
