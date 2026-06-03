import { View } from '@tarojs/components'
import { AppHeader, type AppHeaderProps } from '../AppHeader/AppHeader'
import { BottomTabBar } from '../BottomTabBar/BottomTabBar'
import styles from './PageShell.module.scss'

export interface PageShellProps {
  children: React.ReactNode
  showHeader?: boolean
  showTabBar?: boolean
  tabKey?: string
  headerProps?: AppHeaderProps
  className?: string
  contentClassName?: string
  bare?: boolean
  theme?: 'default' | 'dark'
}

export function PageShell({
  children,
  showHeader = true,
  showTabBar = false,
  tabKey,
  headerProps,
  className,
  contentClassName,
  bare = false,
  theme = 'default',
}: PageShellProps) {
  const isDark = theme === 'dark'

  return (
    <View
      className={[
        styles.page,
        bare ? styles.pageBare : '',
        isDark ? styles.pageDark : '',
        showTabBar ? styles.pageWithTab : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showHeader && <AppHeader {...headerProps} variant={isDark ? 'dark' : headerProps?.variant} />}
      <View
        className={[
          styles.content,
          showHeader ? styles.contentBelowHeader : '',
          contentClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </View>
      {showTabBar && <BottomTabBar activeKey={tabKey} />}
    </View>
  )
}
