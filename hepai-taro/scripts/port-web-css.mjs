import fs from 'fs'
import path from 'path'

const root = path.resolve(import.meta.dirname, '../..')
const web = path.join(root, 'hepai-web/src')
const taro = path.join(root, 'hepai-taro/src')

const pairs = [
  ['pages/Home/Home.module.css', 'pages/home/index.module.scss'],
  ['pages/Match/Match.module.css', 'pages/match/index.module.scss'],
  ['pages/Inbox/Inbox.module.css', 'pages/inbox/index.module.scss'],
  ['pages/Crm/Crm.module.css', 'pages/crm/index.module.scss'],
  ['pages/Login/Login.module.css', 'pages/login/index.module.scss'],
  ['pages/Onboarding/Onboarding.module.css', 'pages/onboarding/index.module.scss'],
  ['pages/ProfileConfirm/ProfileConfirm.module.css', 'pages/profile-confirm/index.module.scss'],
  ['pages/Profile/Profile.module.css', 'pages/profile/index.module.scss'],
  ['pages/CardDetail/CardDetail.module.css', 'packageCrm/pages/card-detail/index.module.scss'],
  ['pages/ContactDetail/ContactDetail.module.css', 'packageCrm/pages/contact-detail/index.module.scss'],
  ['pages/MeetupSend/MeetupSend.module.css', 'packageMeetup/pages/meetup-send/index.module.scss'],
  ['pages/MeetupDetail/MeetupDetail.module.css', 'packageMeetup/pages/meetup-detail/index.module.scss'],
  ['pages/FindMode/FindMode.module.css', 'packageMeetup/pages/find-mode/index.module.scss'],
  ['pages/Memo/Memo.module.css', 'packageMeetup/pages/memo/index.module.scss'],
  ['components/layout/BottomTabBar/BottomTabBar.module.css', 'components/layout/BottomTabBar/BottomTabBar.module.scss'],
  ['components/layout/AppHeader/AppHeader.module.css', 'components/layout/AppHeader/AppHeader.module.scss'],
  ['components/layout/PageShell/PageShell.module.css', 'components/layout/PageShell/PageShell.module.scss'],
  ['components/ui/Button/Button.module.css', 'components/ui/Button/Button.module.scss'],
  ['components/ui/StatusTag/StatusTag.module.css', 'components/ui/StatusTag/StatusTag.module.scss'],
  ['components/ui/Tag/Tag.module.css', 'components/ui/Tag/Tag.module.scss'],
  ['components/ui/Avatar/Avatar.module.css', 'components/ui/Avatar/Avatar.module.scss'],
  ['components/business/MatchCard/MatchCard.module.css', 'components/business/MatchCard/MatchCard.module.scss'],
  ['components/ui/StatCard/StatCard.module.css', 'components/ui/StatCard/StatCard.module.scss'],
  ['components/ui/EmptyState/EmptyState.module.css', 'components/ui/EmptyState/EmptyState.module.scss'],
]

function depthToTokens(importPath) {
  return `@import '${importPath}';\n\n`
}

function convertCss(css, depth) {
  let out = css
    .replace(/var\(--([^)]+)\)/g, '$$$1')
    .replace(/:hover[^\{]*\{[^}]*\}/g, '')
    .replace(/:active[^\{]*\{[^}]*\}/g, '')
    .replace(/:focus-visible[^\{]*\{[^}]*\}/g, '')
    .replace(/cursor:\s*[^;]+;/g, '')
    .replace(/backdrop-filter:[^;]+;/g, '')
    .replace(/-webkit-backdrop-filter:[^;]+;/g, '')
    .replace(/filter:\s*blur\([^)]+\);/g, '')
    .replace(/:not\(:has\([^)]+\)\)[^{]*\{[^}]*\}/g, '')
    .replace(/scrollbar-width:[^;]+;/g, '')
    .replace(/::-webkit-scrollbar[^\{]*\{[^}]*\}/g, '')
    .replace(/-webkit-overflow-scrolling:[^;]+;/g, '')
    .replace(/-webkit-line-clamp:[^;]+;/g, '')
    .replace(/-webkit-box-orient:[^;]+;/g, '')
    .replace(/display:\s*-webkit-box;/g, 'overflow: hidden;')
    .replace(/user-select:[^;]+;/g, '')
    .replace(/-webkit-user-select:[^;]+;/g, '')
    .replace(/touch-action:[^;]+;/g, '')
    .replace(/overscroll-behavior[^:]*:[^;]+;/g, '')
    .replace(/scroll-snap-type:[^;]+;/g, '')
    .replace(/scroll-behavior:[^;]+;/g, '')
    .replace(/isolation:\s*isolate;/g, '')
    .replace(/pointer-events:\s*none;/g, '')

  const tokenPath = `${'../'.repeat(depth)}styles/tokens.scss`
  return depthToTokens(tokenPath) + out
}

for (const [from, to] of pairs) {
  const src = path.join(web, from)
  const dest = path.join(taro, to)
  if (!fs.existsSync(src)) {
    console.warn('skip missing', from)
    continue
  }
  const depth = to.split('/').length - 1
  const css = fs.readFileSync(src, 'utf8')
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, convertCss(css, depth))
  console.log('ported', to)
}
