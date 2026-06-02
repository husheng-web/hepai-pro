/**
 * Sync tab-*-active.svg from tab-*.svg: same viewBox + path, fill #B20073, no pill overlay.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ICONS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'figma', 'icons')
const TABS = ['home', 'match', 'meetup', 'crm', 'profile']

for (const name of TABS) {
  const inactive = fs.readFileSync(path.join(ICONS, `tab-${name}.svg`), 'utf8')
  const viewBox = inactive.match(/viewBox="([^"]+)"/)?.[1]
  const pathD = inactive.match(/<path[^>]*\sd="([^"]+)"/)?.[1]
  if (!viewBox || !pathD) {
    console.warn('skip', name)
    continue
  }
  const svg = `<svg preserveAspectRatio="xMidYMid meet" width="100%" height="100%" overflow="hidden" style="display: block;" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="${pathD}" fill="#B20073"/>
</svg>
`
  fs.writeFileSync(path.join(ICONS, `tab-${name}-active.svg`), svg)
  console.log('synced tab-' + name + '-active.svg', viewBox)
}
