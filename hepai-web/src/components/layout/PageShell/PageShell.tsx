import type { ReactNode } from 'react'
import { AppHeader, type AppHeaderProps } from '../AppHeader/AppHeader'
import { BottomTabBar } from '../BottomTabBar/BottomTabBar'
import styles from './PageShell.module.css'

export interface PageShellProps {
  children: ReactNode
  showHeader?: boolean
  showTabBar?: boolean
  headerProps?: AppHeaderProps
  className?: string
  contentClassName?: string
  /** Full-bleed page (login) — no default page bg */
  bare?: boolean
  /** Dark immersive theme (find mode) */
  theme?: 'default' | 'dark'
}

export function PageShell({
  children,
  showHeader = true,
  showTabBar = false,
  headerProps,
  className,
  contentClassName,
  bare = false,
  theme = 'default',
}: PageShellProps) {
  const isDark = theme === 'dark'

  return (
    <div className={styles.viewport}>
      <div
        className={[
          styles.phone,
          bare ? styles.phoneBare : '',
          isDark ? styles.phoneDark : '',
          showTabBar ? styles.phoneWithTab : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {showHeader && <AppHeader {...headerProps} variant={isDark ? 'dark' : headerProps?.variant} />}
        <main className={[styles.content, contentClassName].filter(Boolean).join(' ')}>
          {children}
        </main>
        {showTabBar && <BottomTabBar />}
      </div>
    </div>
  )
}
