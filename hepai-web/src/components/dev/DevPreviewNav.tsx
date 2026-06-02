import { Link } from 'react-router-dom'
import styles from './DevPreviewNav.module.css'

const PREVIEW_LINKS = [
  { label: '首页', path: '/home' },
  { label: '匹配', path: '/match' },
  { label: '约见', path: '/inbox' },
  { label: '人脉 CRM', path: '/crm' },
  { label: '我的', path: '/profile' },
  { label: '入驻', path: '/onboarding' },
  { label: '名片详情', path: '/card/u1' },
  { label: '约见详情', path: '/meetup/m1' },
  { label: '找人模式', path: '/meetup/m1/find' },
  { label: '扫码', path: '/scan' },
  { label: '企业看板', path: '/enterprise' },
  { label: '主办方', path: '/organizer' },
] as const

export function DevPreviewNav() {
  if (!import.meta.env.DEV) return null

  return (
    <nav className={styles.nav} aria-label="开发预览导航">
      <p className={styles.hint}>演示模式 · 点击下方页面预览基础设施（Header / TabBar / 路由）</p>
      <ul className={styles.list}>
        {PREVIEW_LINKS.map((item) => (
          <li key={item.path}>
            <Link to={item.path} className={styles.link}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
