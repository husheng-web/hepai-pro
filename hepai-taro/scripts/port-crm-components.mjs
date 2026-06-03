import fs from 'fs'
import path from 'path'

const root = path.resolve(import.meta.dirname, '../..')
const taro = path.join(root, 'hepai-taro/src')

function convert(css) {
  return css
    .replace(/var\(--([^)]+)\)/g, '$$$1')
    .replace(/:hover[^\{]*\{[^}]*\}/g, '')
    .replace(/cursor:\s*[^;]+;/g, '')
    .replace(/backdrop-filter:[^;]+;/g, '')
    .replace(/-webkit-backdrop-filter:[^;]+;/g, '')
}

const pairs = [
  [
    'hepai-web/src/components/business/CrmContactRow/CrmContactRow.module.css',
    'components/business/CrmContactRow/CrmContactRow.module.scss',
    "@import '../../../styles/tokens.scss';\n\n",
  ],
  [
    'hepai-web/src/components/business/CrmTaskCard/CrmTaskCard.module.css',
    'components/business/CrmTaskCard/CrmTaskCard.module.scss',
    "@import '../../../styles/tokens.scss';\n\n",
  ],
  [
    'hepai-web/src/components/ui/SearchBar/SearchBar.module.css',
    'components/ui/SearchBar/SearchBar.module.scss',
    "@import '../../../styles/tokens.scss';\n\n",
  ],
]

for (const [srcRel, dstRel, imp] of pairs) {
  const css = convert(fs.readFileSync(path.join(root, srcRel), 'utf8'))
  const dst = path.join(taro, dstRel)
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.writeFileSync(dst, imp + css)
  console.log('wrote', dstRel)
}
