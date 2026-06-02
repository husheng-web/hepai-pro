import { DevPreviewNav } from '../components/dev/DevPreviewNav'
import { PageShell } from '../components/layout/PageShell'
import styles from './PagePlaceholder.module.css'

export interface PagePlaceholderProps {
  title: string
  route: string
  description?: string
  showTabBar?: boolean
  showHeader?: boolean
  headerTitle?: string
  variant?: 'default' | 'back' | 'dark'
}

export function PagePlaceholder({
  title,
  route,
  description = '阶段 1 占位页 — 阶段 2 将按 Figma 高保真还原',
  showTabBar = false,
  showHeader = true,
  headerTitle,
  variant = 'default',
}: PagePlaceholderProps) {
  return (
    <PageShell
      showHeader={showHeader}
      showTabBar={showTabBar}
      headerProps={{
        title: headerTitle ?? title,
        variant,
        showBack: variant === 'back',
        showScan: variant === 'default',
        showBell: variant !== 'dark',
      }}
    >
      <div className={styles.wrap}>
        <p className={styles.phase}>Phase 1 Placeholder</p>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.route}>{route}</p>
        <p className={styles.desc}>{description}</p>
        <DevPreviewNav />
      </div>
    </PageShell>
  )
}
